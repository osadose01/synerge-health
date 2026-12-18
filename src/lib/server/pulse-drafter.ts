type PulseDrafterEnv = Pick<
  CloudflareEnv,
  "FORM_DB" | "NOTION_API_KEY" | "NOTION_DATABASE_ID" | "AI"
>;

interface FeedSource {
  label: string;
  category: "Venture Building" | "Clinical Ops" | "Product" | "Policy";
  url: string;
}

const CURATED_FEEDS: FeedSource[] = [
  {
    label: "Nigeria Health Watch",
    category: "Venture Building",
    url: "https://articles.nigeriahealthwatch.com/feed/",
  },
  {
    label: "Africa HealthTech & Digital Health",
    category: "Venture Building",
    url: "https://news.google.com/rss/search?q=Africa+healthtech+OR+%22Nigeria+healthcare%22+OR+%22Africa+digital+health%22&hl=en-US&gl=US&ceid=US:en",
  },
  {
    label: "Nigeria Pharma, NAFDAC & Drug Safety",
    category: "Policy",
    url: "https://news.google.com/rss/search?q=NAFDAC+OR+%22Nigerian+pharmacy%22+OR+%22Nigeria+pharmaceutical%22+OR+%22drug+recall%22&hl=en-US&gl=US&ceid=US:en",
  },
  {
    label: "Africa Cold Chain & Diagnostics",
    category: "Clinical Ops",
    url: "https://news.google.com/rss/search?q=%22cold+chain%22+Africa+OR+%22diagnostics%22+Africa+OR+%22medical+logistics%22+Nigeria&hl=en-US&gl=US&ceid=US:en",
  },
  {
    label: "Emerging Market Digital Health",
    category: "Product",
    url: "https://news.google.com/rss/search?q=%22digital+health%22+(Nigeria+OR+Kenya+OR+Ghana+OR+Rwanda+OR+India)&hl=en-US&gl=US&ceid=US:en",
  },
  {
    label: "Applicable Clinical AI & Pharmacy Tech",
    category: "Product",
    url: "https://news.google.com/rss/search?q=%22clinical+AI%22+OR+%22pharmacy+automation%22+OR+%22e-prescribing%22+OR+%22point-of-care+diagnostics%22&hl=en-US&gl=US&ceid=US:en",
  },
];

const DRAFT_COOLDOWN_SECONDS = 3 * 24 * 60 * 60; // Max ~2 drafts per week

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractFirstRssItem(xml: string): { title: string; link: string; summary: string } | null {
  const itemMatch = xml.match(/<item\b[^>]*>([\s\S]*?)<\/item>/i);
  if (!itemMatch) return null;
  const item = itemMatch[1];
  const titleMatch = item.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const linkMatch = item.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
  const descMatch = item.match(/<description[^>]*>([\s\S]*?)<\/description>/i);

  const title = decodeXmlEntities(titleMatch?.[1] ?? "");
  const link = decodeXmlEntities(linkMatch?.[1] ?? "");
  const summary = decodeXmlEntities(descMatch?.[1] ?? "").slice(0, 1200);

  if (!title || !/^https?:\/\//i.test(link)) return null;
  return { title, link, summary };
}

interface GeneratedArticleDraft {
  title: string;
  category: "Venture Building" | "Clinical Ops" | "Product" | "Policy";
  snippet: string;
  quote: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
    checklist?: string[];
  }>;
  takeaways: string[];
}

async function draftWithWorkersAi(
  ai: Ai,
  source: { label: string; category: string; title: string; link: string; summary: string },
): Promise<GeneratedArticleDraft | null> {
  const prompt = `You are the editorial strategist for Synerge Health, writing for "Synerge Pulse".
Audience: Nigerian and African community pharmacy owners, wholesale pharma suppliers, clinicians, healthtech builders, and investors.
Based on this news signal, draft a sharp, practical, original briefing focused on what is directly applicable in Nigeria and African healthcare settings (never copy-paste).

Relevance rule:
- If the article is strictly about US Medicare/insurance billing, UK NHS GP politics, or Western hospital bureaucracy with NO practical lesson for African/Nigerian pharmacies, supply chains, diagnostics, or clinics, return ONLY: {"skip": true}
- Otherwise, connect the insight concretely to African/Nigerian pharmacy, supply-chain, regulatory (NAFDAC/PCN), or clinical operations.

Source publication: ${source.label}
Headline: ${source.title}
Summary: ${source.summary}
URL: ${source.link}

Return ONLY valid JSON (no markdown fences, no commentary) matching this exact schema:
{
  "title": "Crisp, authoritative article title (max 90 chars)",
  "category": "Venture Building" | "Clinical Ops" | "Product" | "Policy",
  "snippet": "1-2 sentence summary for article cards and SEO (max 180 chars)",
  "quote": "One punchy pull-quote insight (max 160 chars)",
  "sections": [
    {
      "heading": "Section 1 heading",
      "paragraphs": ["Paragraph 1", "Paragraph 2"],
      "checklist": ["Optional concise bullet 1", "Optional concise bullet 2"]
    },
    {
      "heading": "Section 2 heading (Nigeria / Africa Application)",
      "paragraphs": ["Paragraph 1"]
    }
  ],
  "takeaways": ["Key takeaway 1", "Key takeaway 2", "Key takeaway 3"]
}`;

  const result = (await ai.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast" as any, {
    messages: [
      { role: "system", content: "You output strictly valid JSON with no markdown code fences." },
      { role: "user", content: prompt },
    ],
    max_tokens: 1400,
    temperature: 0.4,
  })) as { response?: string };

  const rawVal = result?.response as unknown;
  if (!rawVal) return null;

  let parsed: GeneratedArticleDraft;
  if (typeof rawVal === "object") {
    parsed = rawVal as GeneratedArticleDraft;
  } else {
    const rawText = String(rawVal).trim();
    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const jsonStart = cleaned.indexOf("{");
    const jsonEnd = cleaned.lastIndexOf("}");
    if (jsonStart === -1 || jsonEnd === -1) return null;
    try {
      parsed = JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1)) as GeneratedArticleDraft;
    } catch {
      return null;
    }
  }

  if ((parsed as any)?.skip === true || !parsed.title || !Array.isArray(parsed.sections) || parsed.sections.length === 0) {
    return null;
  }
  return parsed;
}

async function createNotionDraftPage(
  notionKey: string,
  databaseId: string,
  draft: GeneratedArticleDraft,
  source: { label: string; link: string },
): Promise<string | null> {
  const children: any[] = [
    {
      object: "block",
      type: "callout",
      callout: {
        rich_text: [
          {
            type: "text",
            text: {
              content: `AI-drafted from ${source.label}. Review facts, add your Synerge perspective, delete this callout, and flip Status to Published.`,
            },
          },
        ],
        icon: { emoji: "🤖" },
      },
    },
  ];

  for (const section of draft.sections) {
    children.push({
      object: "block",
      type: "heading_2",
      heading_2: { rich_text: [{ type: "text", text: { content: section.heading } }] },
    });
    for (const p of section.paragraphs ?? []) {
      children.push({
        object: "block",
        type: "paragraph",
        paragraph: { rich_text: [{ type: "text", text: { content: p } }] },
      });
    }
    for (const item of section.checklist ?? []) {
      children.push({
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: { rich_text: [{ type: "text", text: { content: item } }] },
      });
    }
  }

  children.push({
    object: "block",
    type: "heading_2",
    heading_2: { rich_text: [{ type: "text", text: { content: "Key Takeaways" } }] },
  });
  for (const takeaway of draft.takeaways ?? []) {
    children.push({
      object: "block",
      type: "bulleted_list_item",
      bulleted_list_item: { rich_text: [{ type: "text", text: { content: takeaway } }] },
    });
  }

  children.push({
    object: "block",
    type: "heading_2",
    heading_2: { rich_text: [{ type: "text", text: { content: "References" } }] },
  });
  children.push({
    object: "block",
    type: "bulleted_list_item",
    bulleted_list_item: {
      rich_text: [{ type: "text", text: { content: source.label, link: { url: source.link } } }],
    },
  });

  const allowedCategories = new Set(["Venture Building", "Clinical Ops", "Product", "Policy"]);
  const category = allowedCategories.has(draft.category) ? draft.category : "Venture Building";
  const todayIso = new Date().toISOString().slice(0, 10);

  const res = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${notionKey}`,
      "Notion-Version": "2022-06-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      parent: { database_id: databaseId },
      properties: {
        Title: { title: [{ text: { content: draft.title } }] },
        Status: { select: { name: "Draft" } },
        Category: { select: { name: category } },
        Author: { rich_text: [{ text: { content: "Editorial Team" } }] },
        Role: { rich_text: [{ text: { content: "Editorial Team" } }] },
        Snippet: { rich_text: [{ text: { content: draft.snippet ?? "" } }] },
        "Pull Quote": { rich_text: [{ text: { content: draft.quote ?? "" } }] },
        "Published Date": { date: { start: todayIso } },
      },
      children: children.slice(0, 95),
    }),
  });

  if (!res.ok) {
    console.error("Notion draft creation failed", { status: res.status });
    return null;
  }
  const page = (await res.json()) as { id?: string };
  return page.id ?? null;
}

export async function runScheduledPulseDrafting(env: PulseDrafterEnv, force = false): Promise<{ drafted: boolean }> {
  const ai = env.AI;
  const notionKey = env.NOTION_API_KEY?.trim();
  const databaseId = env.NOTION_DATABASE_ID?.trim();
  if (!ai || !notionKey || !databaseId) return { drafted: false };

  const now = Math.floor(Date.now() / 1_000);
  if (!force) {
    const latest = await env.FORM_DB.prepare(
      `SELECT created_at FROM pulse_draft_sources ORDER BY created_at DESC LIMIT 1`,
    ).first<{ created_at: number }>();
    if (latest && now - latest.created_at < DRAFT_COOLDOWN_SECONDS) {
      return { drafted: false };
    }
  }

  const startIndex = Math.floor(now / 86_400) % CURATED_FEEDS.length;
  for (let offset = 0; offset < CURATED_FEEDS.length; offset++) {
    const feed = CURATED_FEEDS[(startIndex + offset) % CURATED_FEEDS.length];
    try {
      const feedRes = await fetch(feed.url, {
        headers: { "User-Agent": "SynergePulseBot/1.0 (+https://synergehealth.com)" },
      });
      if (!feedRes.ok) continue;

      const xml = await feedRes.text();
      const item = extractFirstRssItem(xml);
      if (!item) continue;

      const exists = await env.FORM_DB.prepare(
        `SELECT 1 FROM pulse_draft_sources WHERE url = ?`,
      )
        .bind(item.link)
        .first();
      if (exists) continue;

      const draft = await draftWithWorkersAi(ai, {
        label: feed.label,
        category: feed.category,
        ...item,
      });
      if (!draft) continue;

      const notionPageId = await createNotionDraftPage(notionKey, databaseId, draft, {
        label: feed.label,
        link: item.link,
      });
      if (!notionPageId) continue;

      await env.FORM_DB.prepare(
        `INSERT OR IGNORE INTO pulse_draft_sources (url, notion_page_id, created_at) VALUES (?, ?, ?)`,
      )
        .bind(item.link, notionPageId, now)
        .run();

      return { drafted: true };
    } catch (err) {
      console.error("Pulse drafter feed error", {
        feed: feed.label,
        error: err instanceof Error ? err.message : String(err),
      });
      continue;
    }
  }

  return { drafted: false };
}
