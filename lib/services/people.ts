import { localAuthService } from "./auth";
import { delay, makeId, readJson, writeJson } from "./storage";
import { type Person, type PersonRole, ServiceError } from "./types";

/**
 * Workspace people: collaborators (editors, viewers) and contacts, who can
 * open forms whose visibility is "Contacts". The Cloudflare version stores
 * these in D1 and emails invites; locally invites stay "invited".
 */
export interface PeopleService {
  list(): Promise<Person[]>;
  invite(input: {
    email: string;
    name?: string;
    role: Exclude<PersonRole, "owner">;
  }): Promise<Person>;
  /** Adds many contacts at once (from a pasted list or CSV). */
  importContacts(
    rows: Array<{ email: string; name?: string }>,
  ): Promise<{ added: number; skipped: number }>;
  updateRole(id: string, role: Exclude<PersonRole, "owner">): Promise<Person>;
  resendInvite(id: string): Promise<void>;
  remove(id: string): Promise<void>;
}

type StoredPerson = Omit<Person, "isYou"> & { ownerId: string };

const KEY = "people";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const readAll = () => readJson<Record<string, StoredPerson>>(KEY, {});

async function requireUser() {
  const user = await localAuthService.getCurrentUser();
  if (!user) throw new ServiceError("Please log in again.", "unauthenticated");
  return user;
}

const strip = ({ ownerId: _owner, ...person }: StoredPerson): Person => ({
  ...person,
  isYou: false,
});

const nameFromEmail = (email: string) =>
  email
    .split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

async function requireOwned(id: string) {
  const user = await requireUser();
  const person = readAll()[id];
  if (!person || person.ownerId !== user.id) {
    throw new ServiceError("This person was removed.", "not_found");
  }
  return person;
}

export const localPeopleService: PeopleService = {
  async list() {
    const user = await requireUser();
    await delay();
    const others = Object.values(readAll())
      .filter((person) => person.ownerId === user.id)
      .sort((a, b) => b.addedAt - a.addedAt)
      .map(strip);
    const you: Person = {
      id: `you_${user.id}`,
      name: user.name,
      email: user.email,
      role: "owner",
      status: "active",
      isYou: true,
      addedAt: user.createdAt,
    };
    return [you, ...others];
  },

  async invite({ email, name, role }) {
    const user = await requireUser();
    const normalized = email.trim().toLowerCase();
    if (!EMAIL_RE.test(normalized)) {
      throw new ServiceError("Enter a valid email address.", "invalid");
    }
    if (normalized === user.email.toLowerCase()) {
      throw new ServiceError(
        "That's you. You already own this workspace.",
        "conflict",
      );
    }
    const all = readAll();
    if (
      Object.values(all).some(
        (p) => p.ownerId === user.id && p.email === normalized,
      )
    ) {
      throw new ServiceError(
        `${normalized} is already in your workspace.`,
        "conflict",
      );
    }
    const person: StoredPerson = {
      id: makeId("ppl"),
      ownerId: user.id,
      name: name?.trim() || nameFromEmail(normalized),
      email: normalized,
      role,
      // Contacts don't sign in, so they don't need to accept anything.
      status: role === "contact" ? "active" : "invited",
      addedAt: Date.now(),
    };
    all[person.id] = person;
    writeJson(KEY, all);
    await delay(250);
    return strip(person);
  },

  async importContacts(rows) {
    const user = await requireUser();
    const all = readAll();
    const existing = new Set(
      Object.values(all)
        .filter((p) => p.ownerId === user.id)
        .map((p) => p.email),
    );
    existing.add(user.email.toLowerCase());
    let added = 0;
    let skipped = 0;
    const now = Date.now();
    for (const row of rows) {
      const email = row.email.trim().toLowerCase();
      if (!EMAIL_RE.test(email) || existing.has(email)) {
        skipped += 1;
        continue;
      }
      existing.add(email);
      const person: StoredPerson = {
        id: makeId("ppl"),
        ownerId: user.id,
        name: row.name?.trim() || nameFromEmail(email),
        email,
        role: "contact",
        status: "active",
        addedAt: now + added,
      };
      all[person.id] = person;
      added += 1;
    }
    writeJson(KEY, all);
    await delay(300);
    return { added, skipped };
  },

  async updateRole(id, role) {
    const person = await requireOwned(id);
    const all = readAll();
    const status =
      role === "contact"
        ? "active"
        : person.role === "contact"
          ? "invited"
          : person.status;
    all[id] = { ...person, role, status };
    writeJson(KEY, all);
    await delay();
    return strip(all[id]);
  },

  async resendInvite(id) {
    const person = await requireOwned(id);
    if (person.status !== "invited") {
      throw new ServiceError("This person already joined.", "invalid");
    }
    await delay(300);
  },

  async remove(id) {
    await requireOwned(id);
    const all = readAll();
    delete all[id];
    writeJson(KEY, all);
    await delay();
  },
};

/** Parses "name <email>", "email, name", CSV rows or one email per line. */
export function parseContactList(text: string) {
  const rows: Array<{ email: string; name?: string }> = [];
  for (const raw of text.split(/[\n;]+/)) {
    const line = raw.trim();
    if (!line) continue;
    const angle = line.match(/^(.*)<([^>]+)>$/);
    if (angle) {
      rows.push({
        email: angle[2],
        name: angle[1].replace(/["']/g, "").trim(),
      });
      continue;
    }
    const cells = line
      .split(/[,\t]/)
      .map((c) => c.trim().replace(/^"|"$/g, ""));
    const emailCell = cells.find((c) => c.includes("@"));
    if (!emailCell) {
      // Header rows ("name,email") and junk lines are skipped silently.
      if (!/email/i.test(line)) rows.push({ email: line });
      continue;
    }
    const name = cells.filter((c) => c !== emailCell && c).join(" ");
    rows.push({ email: emailCell, name: name || undefined });
  }
  return rows;
}
