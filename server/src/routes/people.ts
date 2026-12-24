import { Hono } from "hono";
import { type Person, ServiceError } from "@/lib/services/types";
import { requireUser } from "../auth";
import type { AppContext, AppEnv } from "../env";
import { isObject, newId, readObject, text } from "../http";
import { readUser } from "./account";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_IMPORT = 5000;

type Role = Exclude<Person["role"], "owner">;

interface PersonRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: Person["status"];
  added_at: number;
}

const toPerson = (row: PersonRow): Person => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  status: row.status,
  isYou: false,
  addedAt: row.added_at,
});

const nameFromEmail = (email: string) =>
  email
    .split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

function roleOf(value: unknown): Role {
  if (value === "editor" || value === "viewer" || value === "contact") {
    return value;
  }
  throw new ServiceError("Pick a role for this person.", "invalid");
}

/** Contacts don't sign in, so they have nothing to accept. */
const statusFor = (role: Role): Person["status"] =>
  role === "contact" ? "active" : "invited";

async function readPerson(c: AppContext, id: string) {
  const row = await c.env.DB.prepare(
    "SELECT * FROM people WHERE id = ? AND owner_id = ?",
  )
    .bind(id, c.var.caller.id)
    .first<PersonRow>();
  if (!row) throw new ServiceError("This person was removed.", "not_found");
  return row;
}

export const people = new Hono<AppEnv>();
people.use("/people", requireUser);
people.use("/people/*", requireUser);

people.get("/people", async (c) => {
  const user = await readUser(c);
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM people WHERE owner_id = ? ORDER BY added_at DESC, id",
  )
    .bind(user.id)
    .all<PersonRow>();
  const you: Person = {
    id: `you_${user.id}`,
    name: user.name,
    email: user.email,
    role: "owner",
    status: "active",
    isYou: true,
    addedAt: user.createdAt,
  };
  return c.json([you, ...results.map(toPerson)]);
});

people.post("/people", async (c) => {
  const body = await readObject(c);
  const email = text(body.email, 320).toLowerCase();
  const role = roleOf(body.role);
  if (!EMAIL_RE.test(email)) {
    throw new ServiceError("Enter a valid email address.", "invalid");
  }
  if (email === c.var.caller.email) {
    throw new ServiceError(
      "That's you. You already own this workspace.",
      "conflict",
    );
  }
  const row = await c.env.DB.prepare(
    `INSERT INTO people (id, owner_id, name, email, role, status, added_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (owner_id, email) DO NOTHING RETURNING *`,
  )
    .bind(
      newId("ppl"),
      c.var.caller.id,
      text(body.name) || nameFromEmail(email),
      email,
      role,
      statusFor(role),
      Date.now(),
    )
    .first<PersonRow>();
  if (!row) {
    throw new ServiceError(
      `${email} is already in your workspace.`,
      "conflict",
    );
  }
  return c.json(toPerson(row), 201);
});

people.post("/people/import", async (c) => {
  const { rows } = await readObject(c, 1_000_000);
  if (!Array.isArray(rows) || rows.length > MAX_IMPORT) {
    throw new ServiceError(
      `Add up to ${MAX_IMPORT} contacts at a time.`,
      "invalid",
    );
  }
  const seen = new Set([c.var.caller.email]);
  const now = Date.now();
  const contacts = [];
  for (const row of rows) {
    const email = isObject(row) ? text(row.email, 320).toLowerCase() : "";
    if (!EMAIL_RE.test(email) || seen.has(email)) continue;
    seen.add(email);
    contacts.push({
      id: newId("ppl"),
      name: text((row as { name?: unknown }).name) || nameFromEmail(email),
      email,
      at: now + contacts.length,
    });
  }
  const { meta } = await c.env.DB.prepare(
    `INSERT INTO people (id, owner_id, name, email, role, status, added_at)
     SELECT value ->> 'id', ?1, value ->> 'name', value ->> 'email',
       'contact', 'active', value ->> 'at'
     FROM json_each(?2) WHERE true
     ON CONFLICT (owner_id, email) DO NOTHING`,
  )
    .bind(c.var.caller.id, JSON.stringify(contacts))
    .run();
  const added = meta.changes;
  return c.json({ added, skipped: rows.length - added });
});

people.patch("/people/:id", async (c) => {
  const person = await readPerson(c, c.req.param("id"));
  const role = roleOf((await readObject(c)).role);
  const status =
    role === "contact" || person.role === "contact"
      ? statusFor(role)
      : person.status;
  await c.env.DB.prepare("UPDATE people SET role = ?, status = ? WHERE id = ?")
    .bind(role, status, person.id)
    .run();
  return c.json(toPerson({ ...person, role, status }));
});

people.post("/people/:id/invite", async (c) => {
  const person = await readPerson(c, c.req.param("id"));
  if (person.status !== "invited") {
    throw new ServiceError("This person already joined.", "invalid");
  }
  throw new ServiceError(
    "Invite emails aren't set up yet, so nothing was sent.",
    "unavailable",
  );
});

people.delete("/people/:id", async (c) => {
  const person = await readPerson(c, c.req.param("id"));
  await c.env.DB.prepare("DELETE FROM people WHERE id = ?")
    .bind(person.id)
    .run();
  return c.body(null, 204);
});
