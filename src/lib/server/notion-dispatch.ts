import type { Article, ArticleSection } from "@/data/articles";

type NotionSyncEnv = Pick<CloudflareEnv, "FORM_DB" | "NOTION_API_KEY" | "NOTION_DATABASE_ID">;

interface NotionRichText {
  plain_text?: string;
  href?: string | null;
}

interface NotionBlock {
  id: string;
  type: string;
  heading_2?: { rich_text?: NotionRichText[] };
  heading_3?: { rich_text?: NotionRichText[] };
  paragraph?: { rich_text?: NotionRichText[] };
  bulleted_list_item?: { rich_text?: NotionRichText[] };
  numbered_list_item?: { rich_text?: NotionRichText[] };
}

interface NotionPage {
  id: string;
  created_time: string;
  properties: Record<string, any>;
}

function richTextToPlain(items: NotionRichText[] = []): string {
  return items.map((item) => item.plain_text ?? "").join("").trim();
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

function formatDisplayDate(isoOrDate: string): string {
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function extractPropText(prop: any): string {
  if (!prop) return "";
  if (prop.type === "title") return richTextToPlain(prop.title);
  if (prop.type === "rich_text") return richTextToPlain(prop.rich_text);
  if (prop.type === "select") return prop.select?.name?.trim() ?? "";
  if (prop.type === "date") return prop.date?.start?.trim() ?? "";
  return "";
}

function extractLinkFromRichText(items: NotionRichText[] = []): { label: string; url: string } | null {
  const label = richTextToPlain(items);
  const linked = items.find((item) => item.href)?.href ?? null;
  if (label && linked && /^https?:\/\//i.test(linked)) {
    return { label, url: linked };
  }
  const mdMatch = label.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
  if (mdMatch) {
    return { label: mdMatch[1].trim(), url: mdMatch[2].trim() };
  }
  return null;
}

function estimateReadTime(sections: ArticleSection[], takeaways: string[]): string {
  const words = [
    ...sections.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.checklist ?? [])]),
    ...takeaways,
  ]
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const mins = Math.max(1, Math.round(words / 200));
  return `${mins} min read`;
}

async function fetchPageBlocks(pageId: string, apiKey: string): Promise<NotionBlock[]> {
  const blocks: NotionBlock[] = [];
  let cursor: string | undefined;

  do {
    const url = new URL(`https://api.notion.com/v1/blocks/${pageId}/children`);
    url.searchParams.set("page_size", "100");
    if (cursor) url.searchParams.set("start_cursor", cursor);

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Notion-Version": "2022-06-28",
      },
    });
    if (!res.ok) {
      throw new Error(`Notion blocks fetch failed (${res.status})`);
    }
    const data = (await res.json()) as {
      results?: NotionBlock[];
      has_more?: boolean;
      next_cursor?: string | null;
    };
    if (data.results) blocks.push(...data.results);
    cursor = data.has_more && data.next_cursor ? data.next_cursor : undefined;
  } while (cursor);

  return blocks;
}

function parseNotionBlocks(blocks: NotionBlock[]): Pick<Article, "sections" | "takeaways" | "references"> {
  const sections: ArticleSection[] = [];
  const takeaways: string[] = [];
  const references: { label: string; url: string }[] = [];

  let mode: "section" | "takeaways" | "references" = "section";
  let current: ArticleSection | null = null;

  const flushSection = () => {
    if (current && (current.paragraphs.length > 0 || (current.checklist && current.checklist.length > 0))) {
      sections.push(current);
    }
    current = null;
  };

  for (const block of blocks) {
    if (block.type === "heading_2" || block.type === "heading_3") {
      const headingText = richTextToPlain(
        block.type === "heading_2" ? block.heading_2?.rich_text : block.heading_3?.rich_text,
      );
      if (!headingText) continue;
      const lower = headingText.toLowerCase();
      if (lower.includes("takeaway")) {
        flushSection();
        mode = "takeaways";
        continue;
      }
      if (lower.includes("reference")) {
        flushSection();
        mode = "references";
        continue;
      }
      flushSection();
      mode = "section";
      current = { heading: headingText, paragraphs: [] };
      continue;
    }

    if (block.type === "paragraph") {
      const text = richTextToPlain(block.paragraph?.rich_text);
      if (!text) continue;
      if (mode === "section") {
        if (!current) current = { heading: "Overview", paragraphs: [] };
        current.paragraphs.push(text);
      }
      continue;
    }

    if (block.type === "bulleted_list_item" || block.type === "numbered_list_item") {
      const rt =
        block.type === "bulleted_list_item"
          ? block.bulleted_list_item?.rich_text
          : block.numbered_list_item?.rich_text;
      const text = richTextToPlain(rt);
      if (!text) continue;

      if (mode === "takeaways") {
        takeaways.push(text);
      } else if (mode === "references") {
        const ref = extractLinkFromRichText(rt);
        if (ref) references.push(ref);
      } else {
        if (!current) current = { heading: "Overview", paragraphs: [] };
        current.checklist = [...(current.checklist ?? []), text];
      }
    }
  }

  flushSection();
  return { sections, takeaways, references };
}

export async function syncNotionDispatchArticles(env: NotionSyncEnv): Promise<{ synced: number }> {
  const apiKey = env.NOTION_API_KEY?.trim();
  const databaseId = env.NOTION_DATABASE_ID?.trim();
  if (!apiKey || !databaseId) return { synced: 0 };

  const queryRes = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Notion-Version": "2022-06-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      filter: {
        property: "Status",
        select: { equals: "Published" },
      },
      sorts: [{ timestamp: "last_edited_time", direction: "descending" }],
    }),
  });

  if (!queryRes.ok) {
    console.error("Notion database query failed", { status: queryRes.status });
    return { synced: 0 };
  }

  const data = (await queryRes.json()) as { results?: NotionPage[] };
  const pages = data.results ?? [];
  const now = Math.floor(Date.now() / 1_000);
  const publishedIds: string[] = [];

  for (const page of pages) {
    const props = page.properties ?? {};
    const title = extractPropText(props.Title ?? props.Name);
    if (!title) continue;

    const slug = slugify(extractPropText(props.Slug) || title);
    if (!slug) continue;

    const category = extractPropText(props.Category) || "Venture Building";
    const author = extractPropText(props.Author) || "Editorial Team";
    const role = extractPropText(props.Role) || "Editorial Team";
    const snippet = extractPropText(props.Snippet) || title;
    const quote = extractPropText(props["Pull Quote"] ?? props.Quote) || snippet;
    const rawDate = extractPropText(props["Published Date"] ?? props.Date) || page.created_time;
    const publishedDate = formatDisplayDate(rawDate);

    const blocks = await fetchPageBlocks(page.id, apiKey);
    const { sections, takeaways, references } = parseNotionBlocks(blocks);
    const readTime = estimateReadTime(sections, takeaways);

    await env.FORM_DB.prepare(
      `INSERT INTO dispatch_articles
        (slug, notion_page_id, title, published_date, author, role, category, read_time, snippet, quote, sections_json, takeaways_json, references_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(slug) DO UPDATE SET
         notion_page_id = excluded.notion_page_id,
         title = excluded.title,
         published_date = excluded.published_date,
         author = excluded.author,
         role = excluded.role,
         category = excluded.category,
         read_time = excluded.read_time,
         snippet = excluded.snippet,
         quote = excluded.quote,
         sections_json = excluded.sections_json,
         takeaways_json = excluded.takeaways_json,
         references_json = excluded.references_json,
         updated_at = excluded.updated_at`,
    )
      .bind(
        slug,
        page.id,
        title,
        publishedDate,
        author,
        role,
        category,
        readTime,
        snippet,
        quote,
        JSON.stringify(sections),
        JSON.stringify(takeaways),
        JSON.stringify(references ?? []),
        now,
      )
      .run();

    publishedIds.push(page.id);
  }

  // Remove Notion-synced articles that were moved back to Draft or archived
  if (publishedIds.length > 0) {
    const placeholders = publishedIds.map(() => "?").join(", ");
    await env.FORM_DB.prepare(
      `DELETE FROM dispatch_articles WHERE notion_page_id IS NOT NULL AND notion_page_id NOT IN (${placeholders})`,
    )
      .bind(...publishedIds)
      .run();
  } else {
    await env.FORM_DB.prepare(
      `DELETE FROM dispatch_articles WHERE notion_page_id IS NOT NULL`,
    ).run();
  }

  return { synced: publishedIds.length };
}
