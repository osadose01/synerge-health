import { runScheduledFormMaintenance } from "./lib/server/form-submissions";
import { syncNotionDispatchArticles } from "./lib/server/notion-dispatch";
import { runScheduledPulseDrafting } from "./lib/server/pulse-drafter";

type Environment = Pick<
  CloudflareEnv,
  | "FORM_DB"
  | "MEDIA"
  | "RESEND_API_KEY"
  | "FORM_FROM_EMAIL"
  | "NOTION_API_KEY"
  | "NOTION_DATABASE_ID"
  | "AI"
>;

export default {
  scheduled(
    _controller: ScheduledController,
    env: Environment,
    context: ExecutionContext,
  ) {
    context.waitUntil(
      Promise.all([
        runScheduledFormMaintenance(env),
        syncNotionDispatchArticles(env),
        runScheduledPulseDrafting(env),
      ]),
    );
  },
};
