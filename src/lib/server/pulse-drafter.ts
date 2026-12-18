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
    label: "Africa Pharma, Supply Chain & Manufacturing",
    category: "Venture Building",
    url: "https://news.google.com/rss/search?q=(pharmacy+OR+pharmaceutical+OR+%22supply+chain%22+OR+%22local+manufacturing%22)+(Nigeria+OR+Africa)&hl=en-US&gl=US&ceid=US:en",
  },
  {
    label: "Nigeria Pharma, NAFDAC & Drug Safety",
    category: "Policy",
    url: "https://news.google.com/rss/search?q=NAFDAC+OR+PCN+OR+%22Nigerian+pharmacy%22+OR+%22drug+recall%22+Nigeria&hl=en-US&gl=US&ceid=US:en",
  },
  {
    label: "Africa Diagnostics, Labs & Hospital Ops",
    category: "Clinical Ops",
    url: "https://news.google.com/rss/search?q=(%22diagnostic+lab%22+OR+%22cold+chain%22+OR+%22hospital+operations%22+OR+%22laboratory%22)+(Nigeria+OR+Africa)&hl=en-US&gl=US&ceid=US:en",
  },
  {
    label: "Emerging Market HealthTech & Pharmacy Tech",
    category: "Product",
    url: "https://news.google.com/rss/search?q=(%22digital+health%22+OR+%22pharmacy+automation%22+OR+%22e-prescribing%22)+(Nigeria+OR+Kenya+OR+Ghana+OR+Rwanda+OR+India)&hl=en-US&gl=US&ceid=US:en",
  },
  {
    label: "Applicable Clinical AI & Healthcare Ops",
    category: "Product",
    url: "https://news.google.com/rss/search?q=%22clinical+AI%22+OR+%22point-of-care+diagnostics%22+OR+%22inventory+forecasting%22+healthcare&hl=en-US&gl=US&ceid=US:en",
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

interface RssSignal {
  label: string;
  category: string;
  title: string;
  link: string;
  summary: string;
}

function extractRssItems(xml: string, maxItems = 3): Array<{ title: string; link: string; summary: string }> {
  const items: Array<{ title: string; link: string; summary: string }> = [];
  const itemMatches = xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi);
  for (const match of itemMatches) {
    if (items.length >= maxItems) break;
    const item = match[1];
    const titleMatch = item.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = item.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const descMatch = item.match(/<description[^>]*>([\s\S]*?)<\/description>/i);

    const title = decodeXmlEntities(titleMatch?.[1] ?? "");
    const link = decodeXmlEntities(linkMatch?.[1] ?? "");
    const summary = decodeXmlEntities(descMatch?.[1] ?? "").slice(0, 500);

    if (!title || !/^https?:\/\//i.test(link)) continue;
    items.push({ title, link, summary });
  }
  return items;
}

interface GeneratedArticleDraft {
  title: string;
  category: "Venture Building" | "Clinical Ops" | "Product" | "Policy";
  snippet: string;
  quote: string;
  usedIndices?: number[];
  sections: Array<{
    heading: string;
    paragraphs: string[];
    checklist?: string[];
  }>;
  takeaways: string[];
}

async function draftWithWorkersAi(
  ai: Ai,
  signals: RssSignal[],
): Promise<GeneratedArticleDraft | null> {
  const signalList = signals
    .map((s, i) => `[${i}] (${s.label}) ${s.title}\nSummary: ${s.summary}\nURL: ${s.link}`)
    .join("\n\n");

  const prompt = `You are the editorial strategist for Synerge Health, writing for "Synerge Pulse".
Audience: Strictly B2B Nigerian and African healthcare operators—community pharmacy owners, wholesale pharma suppliers, manufacturers, diagnostic lab directors, hospital/clinic administrators, and healthtech builders (NOT consumer/patient lifestyle tips).
House Style (David Ogilvy Editorial Selling Standard):
- Specificity beats adjectives: never use hype words ("revolutionary", "seamless", "cutting-edge", "game-changer"). Name the exact operational constraint, margin leak, or failure mode.
- Respect the reader's intelligence: write like one seasoned operator briefing another—direct, concrete, zero throat-clearing in paragraph 1.
- Strong, benefit- or risk-led headline (max 80 chars) and scannable subheads that carry the insight on their own.
- Short paragraphs (2-4 sentences), crisp 3-point Monday-morning checklist, and honest about where software alone fails without workflow discipline.
- Avoid LLM writing tics: never use "not X, but Y" contrasts, excessive em-dashes, or clichés like "built from the ground up". Write direct, blunt sentences.

Task (Weekly Multi-Signal Synthesis):
Review the ${signals.length} recent news signals below.
1. Ignore any signals strictly about US Medicare/insurance billing, UK NHS GP politics, Western hospital bureaucracy, or consumer wellness fluff.
2. Pick the 2 to 4 strongest Nigeria/Africa-applicable signals that point to a shared pattern or operational shift this week.
3. Synthesize them into ONE cohesive, original Synerge Pulse article (do not write a shallow "roundup" list; connect the dots into one sharp argument).
4. If fewer than 2 signals are relevant to African/Nigerian B2B healthcare, return ONLY: {"skip": true}

Signals:
${signalList}

Return ONLY valid JSON (no markdown fences, no commentary) matching this exact schema:
{
  "title": "Crisp, authoritative B2B insight title (max 80 chars)",
  "category": "Venture Building" | "Clinical Ops" | "Product" | "Policy",
  "snippet": "1-2 sentence summary highlighting the hidden business/ops stake (max 180 chars)",
  "quote": "One punchy pull-quote insight on unit economics or execution (max 160 chars)",
  "usedIndices": [0, 2],
  "sections": [
    {
      "heading": "What This Week's Signals Reveal",
      "paragraphs": ["Connect the chosen signals into one concrete operational or margin shift.", "Ground it in real Nigerian/African mechanics."]
    },
    {
      "heading": "How Process & Technology Change the Math",
      "paragraphs": ["Explain concretely how workflows and modern tools fix it, plus what fails if foundational habits are ignored."],
      "checklist": ["Monday-morning action 1", "Monday-morning action 2", "Monday-morning action 3"]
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
  sources: Array<{ label: string; title: string; link: string }>,
): Promise<string | null> {
  const sourceLabels = [...new Set(sources.map((s) => s.label))].join(", ");
  const children: any[] = [
    {
      object: "block",
      type: "callout",
      callout: {
        rich_text: [
          {
            type: "text",
            text: {
              content: `AI-synthesized from ${sources.length} weekly signals (${sourceLabels}). Review facts, add your Synerge perspective, delete this callout, and flip Status to Published.`,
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
  for (const s of sources) {
    children.push({
      object: "block",
      type: "bulleted_list_item",
      bulleted_list_item: {
        rich_text: [{ type: "text", text: { content: `${s.label}: ${s.title}`, link: { url: s.link } } }],
      },
    });
  }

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

  const candidates: RssSignal[] = [];
  for (const feed of CURATED_FEEDS) {
    if (candidates.length >= 12) break;
    try {
      const feedRes = await fetch(feed.url, {
        headers: { "User-Agent": "SynergePulseBot/1.0 (+https://synergehealth.com)" },
      });
      if (!feedRes.ok) continue;

      const xml = await feedRes.text();
      const items = extractRssItems(xml, 3);
      for (const item of items) {
        if (candidates.length >= 12) break;
        const exists = await env.FORM_DB.prepare(
          `SELECT 1 FROM pulse_draft_sources WHERE url = ?`,
        )
          .bind(item.link)
          .first();
        if (exists) continue;

        candidates.push({
          label: feed.label,
          category: feed.category,
          ...item,
        });
      }
    } catch (err) {
      console.error("Pulse drafter feed error", {
        feed: feed.label,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  if (candidates.length < 2) return { drafted: false };

  const draft = await draftWithWorkersAi(ai, candidates);
  if (!draft) return { drafted: false };

  const validIndices = Array.isArray(draft.usedIndices)
    ? draft.usedIndices.filter((i) => Number.isInteger(i) && i >= 0 && i < candidates.length)
    : [];
  const usedSignals = validIndices.length > 0
    ? [...new Set(validIndices)].map((i) => candidates[i])
    : candidates.slice(0, 3);

  const notionPageId = await createNotionDraftPage(notionKey, databaseId, draft, usedSignals);
  if (!notionPageId) return { drafted: false };

  for (const s of usedSignals) {
    await env.FORM_DB.prepare(
      `INSERT OR IGNORE INTO pulse_draft_sources (url, notion_page_id, created_at) VALUES (?, ?, ?)`,
    )
      .bind(s.link, notionPageId, now)
      .run();
  }

  return { drafted: true };
}
