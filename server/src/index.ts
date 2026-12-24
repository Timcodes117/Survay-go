import { Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { ServiceError } from "@/lib/services/types";
import { cleanUp } from "./cleanup";
import type { AppEnv, Env } from "./env";
import { HttpError, STATUS } from "./http";
import { account } from "./routes/account";
import { assets } from "./routes/assets";
import { forms } from "./routes/forms";
import { people } from "./routes/people";
import { publicForms } from "./routes/public";
import { deliver } from "./webhooks";

const NIGHTLY = "17 3 * * *";

const app = new Hono<AppEnv>();

app.use(
  cors({
    origin: (origin, c) =>
      (c.env as Env).ALLOWED_ORIGINS.split(",").includes(origin)
        ? origin
        : null,
    allowMethods: ["GET", "POST", "PATCH", "DELETE"],
    allowHeaders: ["authorization", "content-type"],
    maxAge: 86_400,
  }),
);

app.get("/", (c) => c.json({ ok: true }));
app.route("/", account);
app.route("/", publicForms);
app.route("/", assets);
app.route("/", forms);
app.route("/", people);

app.notFound((c) =>
  c.json({ error: { code: "not_found", message: "Nothing here." } }, 404),
);

app.onError((error, c) => {
  if (error instanceof ServiceError) {
    const status =
      error instanceof HttpError ? error.status : STATUS[error.code];
    return c.json(
      { error: { code: error.code, message: error.message } },
      status,
    );
  }
  if (error instanceof HTTPException) return error.getResponse();
  console.error(error);
  return c.json(
    {
      error: {
        code: "unavailable",
        message: "Something went wrong on our side. Please try again.",
      },
    },
    500,
  );
});

export default {
  fetch: app.fetch,
  async scheduled(controller, env) {
    await (controller.cron === NIGHTLY ? cleanUp(env) : deliver(env));
  },
} satisfies ExportedHandler<Env>;
