import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

export const prerender = false;

const DEDUPE_WINDOW_SECONDS = 6 * 60 * 60; // 1 triage per issue every 6h
const GLOBAL_HOURLY_CAP = 3; // Max 3 triages per hour

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacHex(secret: string, body: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function scrubPhi(input: string): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]")
    .replace(/\+?\d[\d\s\-()]{7,}\d/g, "[REDACTED_PHONE]")
    .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, "[REDACTED_JWT]")
    .slice(0, 1500);
}

export const POST: APIRoute = async ({ request }) => {
  const rawBody = await request.text();
  if (!rawBody || rawBody.length > 65_536) {
    return new Response(JSON.stringify({ error: "Invalid payload" }), { status: 400 });
  }

  const sentrySig = request.headers.get("Sentry-Hook-Signature");
  const bsSig = request.headers.get("X-BetterStack-Signature");
  const bearer = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";

  let source: "sentry" | "betterstack" | null = null;
  if (sentrySig && env.SENTRY_WEBHOOK_SECRET) {
    const expected = await hmacHex(env.SENTRY_WEBHOOK_SECRET, rawBody);
    if (constantTimeEqual(sentrySig.toLowerCase(), expected.toLowerCase())) {
      source = "sentry";
    }
  } else if (env.BETTERSTACK_WEBHOOK_SECRET) {
    const expected = await hmacHex(env.BETTERSTACK_WEBHOOK_SECRET, rawBody);
    if (
      (bsSig && constantTimeEqual(bsSig.toLowerCase(), expected.toLowerCase())) ||
      (bearer && constantTimeEqual(bearer, env.BETTERSTACK_WEBHOOK_SECRET))
    ) {
      source = "betterstack";
    }
  }

  if (!source) {
    return new Response(JSON.stringify({ error: "Unauthorized webhook" }), { status: 401 });
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400 });
  }

  const issueId = String(
    payload?.data?.issue?.shortId ??
      payload?.data?.issue?.id ??
      payload?.data?.id ??
      payload?.incident_id ??
      "unknown",
  ).slice(0, 120);
  const title = scrubPhi(
    String(
      payload?.data?.issue?.title ??
        payload?.data?.attributes?.name ??
        payload?.title ??
        "Operational Alert",
    ),
  );
  const culprit = scrubPhi(
    String(
      payload?.data?.issue?.culprit ??
        payload?.data?.attributes?.cause ??
        payload?.cause ??
        "",
    ),
  );
  const issueUrl = String(
    payload?.data?.issue?.web_url ??
      payload?.data?.issue?.url ??
      payload?.url ??
      "",
  );

  const now = Math.floor(Date.now() / 1_000);
  const dedupeKey = `${source}:${issueId}`;

  // Global hourly rate cap + per-issue cooldown
  const recentCountRow = await env.FORM_DB.prepare(
    `SELECT COUNT(*) AS cnt FROM ops_alert_log WHERE created_at >= ?`,
  )
    .bind(now - 3600)
    .first<{ cnt: number }>();
  if ((recentCountRow?.cnt ?? 0) >= GLOBAL_HOURLY_CAP) {
    return new Response(JSON.stringify({ ok: true, skipped: "rate_limited" }), { status: 202 });
  }

  const existing = await env.FORM_DB.prepare(
    `SELECT created_at FROM ops_alert_log WHERE dedupe_key = ?`,
  )
    .bind(dedupeKey)
    .first<{ created_at: number }>();
  if (existing && now - existing.created_at < DEDUPE_WINDOW_SECONDS) {
    return new Response(JSON.stringify({ ok: true, skipped: "deduped" }), { status: 202 });
  }

  await env.FORM_DB.prepare(
    `INSERT INTO ops_alert_log (dedupe_key, source, issue_id, created_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(dedupe_key) DO UPDATE SET created_at = excluded.created_at`,
  )
    .bind(dedupeKey, source, issueId, now)
    .run();

  let diagnosis = "Automated triage queued.";
  if (env.AI) {
    try {
      const aiRes = (await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast" as any, {
        messages: [
          {
            role: "system",
            content:
              "You are a senior SRE for Synerge Health (FastAPI, Postgres, Redis, Celery, React, Cloudflare Workers). Give a concise 3-bullet root-cause & safe next-step diagnosis. Never suggest destructive DB commands.",
          },
          {
            role: "user",
            content: `Source: ${source}\nIssue: ${issueId}\nTitle: ${title}\nDetail: ${culprit}`,
          },
        ],
        max_tokens: 350,
        temperature: 0.2,
      })) as { response?: unknown };
      if (aiRes?.response) {
        diagnosis = String(aiRes.response).trim().slice(0, 1800);
      }
    } catch {
      diagnosis = "Workers AI diagnosis unavailable; inspect logs directly.";
    }
  }

  // Trigger GitHub Actions repository_dispatch for Sentry code alerts if configured
  if (source === "sentry" && env.GITHUB_DISPATCH_TOKEN?.trim()) {
    try {
      await fetch("https://api.github.com/repos/osadose01/pos/dispatches", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.GITHUB_DISPATCH_TOKEN.trim()}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "SynergeOpsRouter/1.0",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          event_type: "sentry-alert",
          client_payload: {
            issue_id: issueId,
            title,
            culprit,
            url: issueUrl,
            diagnosis,
          },
        }),
      });
    } catch (err) {
      console.error("GitHub dispatch failed", {
        error: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  // Queue concise triage email to dedicated ops inbox
  await env.FORM_DB.prepare(
    `INSERT INTO form_email_outbox (id, recipient, subject, body_text, created_at, next_attempt_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      crypto.randomUUID(),
      env.OPS_TRIAGE_TO?.trim() || "ops@synergehealth.com",
      `[Ops Triage][${source.toUpperCase()}] ${issueId}: ${title.slice(0, 80)}`,
      `Issue: ${issueId}\nTitle: ${title}\nDetail: ${culprit}\nLink: ${issueUrl}\n\nAI Triage:\n${diagnosis}`,
      now,
      now,
    )
    .run();

  return new Response(JSON.stringify({ ok: true, issue_id: issueId }), { status: 200 });
};
