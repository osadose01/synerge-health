import { ARTICLES, type Article } from "@/data/articles";

interface DispatchArticleRow {
  slug: string;
  title: string;
  published_date: string;
  author: string;
  role: string;
  category: string;
  read_time: string;
  snippet: string;
  quote: string;
  sections_json: string;
  takeaways_json: string;
  references_json: string;
  cover_image_key: string | null;
  cover_image_alt: string | null;
  author_bio: string | null;
  author_url: string | null;
  reviewed_by: string | null;
  updated_date: string | null;
}

function rowToArticle(row: DispatchArticleRow): Article {
  return {
    slug: row.slug,
    title: row.title,
    date: row.published_date,
    author: row.author,
    role: row.role,
    category: row.category,
    readTime: row.read_time,
    snippet: row.snippet,
    quote: row.quote,
    sections: JSON.parse(row.sections_json),
    takeaways: JSON.parse(row.takeaways_json),
    references: JSON.parse(row.references_json),
    coverImageKey: row.cover_image_key ?? undefined,
    coverImageAlt: row.cover_image_alt ?? undefined,
    authorBio: row.author_bio ?? undefined,
    authorUrl: row.author_url ?? undefined,
    reviewedBy: row.reviewed_by ?? undefined,
    updatedDate: row.updated_date ?? undefined,
  };
}

export async function getAllArticles(db?: D1Database): Promise<Article[]> {
  if (!db) return ARTICLES;
  try {
    const result = await db
      .prepare(
        `SELECT slug, title, published_date, author, role, category, read_time, snippet, quote, sections_json, takeaways_json, references_json,
                cover_image_key, cover_image_alt, author_bio, author_url, reviewed_by, updated_date
         FROM dispatch_articles
         ORDER BY updated_at DESC`,
      )
      .all<DispatchArticleRow>();

    const dynamicArticles = (result.results ?? []).map(rowToArticle);
    const seen = new Set(dynamicArticles.map((a) => a.slug));
    return [...dynamicArticles, ...ARTICLES.filter((a) => !seen.has(a.slug))];
  } catch {
    return ARTICLES;
  }
}

export async function getArticleBySlug(db: D1Database | undefined, slug: string): Promise<Article | undefined> {
  if (db) {
    try {
      const row = await db
        .prepare(
          `SELECT slug, title, published_date, author, role, category, read_time, snippet, quote, sections_json, takeaways_json, references_json,
                  cover_image_key, cover_image_alt, author_bio, author_url, reviewed_by, updated_date
           FROM dispatch_articles
           WHERE slug = ?`,
        )
        .bind(slug)
        .first<DispatchArticleRow>();
      if (row) return rowToArticle(row);
    } catch {
      // Fall back to static articles if migration is not yet applied
    }
  }
  return ARTICLES.find((a) => a.slug === slug);
}
