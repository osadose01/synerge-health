import { defineMiddleware } from "astro:middleware";
import { withSecurityHeaders } from "./lib/securityHeaders";

export const onRequest = defineMiddleware(async (context, next) => {
  const url = new URL(context.request.url);
  let redirected = false;

  if (url.hostname === "www.synergehealth.com") {
    url.hostname = "synergehealth.com";
    redirected = true;
  }

  if (url.pathname === "/services" || url.pathname === "/services/") {
    url.pathname = "/founders";
    redirected = true;
  } else if (url.pathname === "/careers" || url.pathname === "/careers/") {
    url.pathname = "/about";
    url.hash = "#careers";
    redirected = true;
  } else if (url.pathname === "/events" || url.pathname === "/events/") {
    url.pathname = "/contact";
    redirected = true;
  } else if (url.pathname === "/insights" || url.pathname === "/insights/") {
    url.pathname = "/pulse";
    redirected = true;
  } else if (url.pathname.startsWith("/insights/")) {
    url.pathname = url.pathname.replace(/^\/insights\//, "/pulse/");
    redirected = true;
  }

  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.slice(0, -1);
    redirected = true;
  }

  if (redirected) {
    return Response.redirect(url.toString(), 301);
  }

  return withSecurityHeaders(await next());
});
