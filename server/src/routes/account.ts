import { Hono } from "hono";
import { ServiceError, type User } from "@/lib/services/types";
import { requireUser } from "../auth";
import type { AppContext, AppEnv } from "../env";
import { sweepFiles } from "../files";
import { clientAddress, limit, readObject, text } from "../http";

/** Deleting an account needs a sign-in at least this recent. */
const RECENT_SIGN_IN_MS = 4 * 60_000;

interface UserRow {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  provider: User["provider"];
  created_at: number;
}

export async function readUser(c: AppContext): Promise<User> {
  const row = await c.env.DB.prepare("SELECT * FROM users WHERE id = ?")
    .bind(c.var.caller.id)
    .first<UserRow>();
  if (!row) throw new ServiceError("Please log in again.", "unauthenticated");
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    ...(row.avatar_url ? { avatarUrl: row.avatar_url } : {}),
    provider: row.provider,
    createdAt: row.created_at,
  };
}

export const account = new Hono<AppEnv>();

/** Tells the sign-in screen whether to ask for a password or a new account. */
account.post("/auth/lookup", async (c) => {
  await limit(c.env.STRICT_LIMIT, `lookup:${clientAddress(c)}`);
  const email = text((await readObject(c)).email, 320).toLowerCase();
  const row = await c.env.DB.prepare(
    "SELECT COUNT(*) AS found, MAX(has_password) AS has_password FROM users WHERE email = ?",
  )
    .bind(email)
    .first<{ found: number; has_password: number | null }>();
  return c.json({
    exists: Boolean(row?.found),
    hasPassword: Boolean(row?.has_password),
  });
});

account.use("/me", requireUser);

account.get("/me", async (c) => c.json(await readUser(c)));

account.patch("/me", async (c) => {
  const name = text((await readObject(c)).name, 100);
  if (name) {
    await c.env.DB.prepare("UPDATE users SET name = ? WHERE id = ?")
      .bind(name, c.var.caller.id)
      .run();
  }
  return c.json(await readUser(c));
});

/** Removes the account's forms, responses, people and files for good. */
account.delete("/me", async (c) => {
  const { id, signedInAt } = c.var.caller;
  if (Date.now() - signedInAt > RECENT_SIGN_IN_MS) {
    throw new ServiceError(
      "To delete your account, sign out, sign back in, then try again within a few minutes.",
      "forbidden",
    );
  }
  const { results } = await c.env.DB.prepare(
    "SELECT id FROM assets WHERE owner_id = ? AND uploaded = 1",
  )
    .bind(id)
    .all<{ id: string }>();
  await c.env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id).run();
  for (let i = 0; i < results.length; i += 1000) {
    await c.env.FILES.delete(
      results.slice(i, i + 1000).map((asset) => `assets/${asset.id}`),
    );
  }
  c.executionCtx.waitUntil(sweepFiles(c.env));
  return c.body(null, 204);
});
