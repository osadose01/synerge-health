import type { APIRoute } from "astro";

export const prerender = false;

const SECURITY_TXT = `Contact: mailto:ops@synergehealth.com
Expires: 2027-12-31T23:59:59Z
Preferred-Languages: en
Canonical: https://synergehealth.com/.well-known/security.txt
Policy: https://synergehealth.com/privacy
`;

export const GET: APIRoute = () =>
  new Response(SECURITY_TXT, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
