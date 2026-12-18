import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getAllArticles } from "@/lib/server/articles";

export const prerender = false;

export const GET: APIRoute = async () => {
  const articles = await getAllArticles(env?.FORM_DB);
  const site = "https://synergehealth.com";

  const urls = articles
    .map((article) => {
      const loc = `${site}/insights/${encodeURIComponent(article.slug)}`;
      const parsed = new Date(`${article.date} UTC`);
      const lastmod = Number.isNaN(parsed.getTime())
        ? new Date().toISOString().slice(0, 10)
        : parsed.toISOString().slice(0, 10);
      return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
};
