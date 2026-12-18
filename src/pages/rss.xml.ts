import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getAllArticles } from "@/lib/server/articles";

export const prerender = false;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const GET: APIRoute = async () => {
  const articles = await getAllArticles(env?.FORM_DB);
  const site = "https://synergehealth.com";

  const items = articles
    .map((article) => {
      const link = `${site}/insights/${encodeURIComponent(article.slug)}`;
      const parsedDate = new Date(`${article.date} UTC`);
      const pubDate = Number.isNaN(parsedDate.getTime())
        ? new Date().toUTCString()
        : parsedDate.toUTCString();
      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(article.category)}</category>
      <description>${escapeXml(article.snippet)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Synerge Pulse — Synerge Health</title>
    <link>${site}/insights</link>
    <atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml"/>
    <description>Insights on healthcare, clinical AI, pharmacy systems, and venture building from Synerge Health.</description>
    <language>en</language>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
};
