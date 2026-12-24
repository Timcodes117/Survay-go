import { localAuthService } from "./auth";
import { delay, makeId, readJson, writeJson } from "./storage";
import {
  type Person,
  type PersonRole,
  ServiceError,
  type User,
  type WorkspaceInvite,
} from "./types";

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
  /** What the link in an invite email (`/auth/invite?token=…`) is for. */
  getInvite(token: string): Promise<WorkspaceInvite>;
  /** Creates the invited person's account, joins them and signs them in. */
  acceptInvite(
    token: string,
    input: { name: string; password: string },
  ): Promise<User>;
  remove(id: string): Promise<void>;
}

type StoredPerson = Omit<Person, "isYou"> & { ownerId: string };

const KEY = "people";
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  // Locally the person's id stands in for the emailed token, so an invite can
  // only be opened in the browser that sent it.
  async getInvite(token) {
    await delay();
    const person = readAll()[token];
    const inviter = person && (await localAuthService.findUser(person.ownerId));
    if (!inviter || person.status !== "invited" || person.role === "contact") {
      throw new ServiceError("This invite has expired.", "not_found");
    }
    return {
      inviterName: inviter.name,
      name: person.name,
      email: person.email,
      role: person.role,
    };
  },

  async acceptInvite(token, { name, password }) {
    const { email } = await localPeopleService.getInvite(token);
    const user = await localAuthService.signUpWithEmail({
      name,
      email,
      password,
    });
    const all = readAll();
    all[token] = { ...all[token], name: user.name, status: "active" };
    writeJson(KEY, all);
    return user;
  },

  async remove(id) {
    await requireOwned(id);
    const all = readAll();
    delete all[id];
    writeJson(KEY, all);
    await delay();
  },
};

export interface ContactRow {
  email: string;
  name?: string;
  /** Line in the pasted text, from 1. */
  line: number;
}

/** Parses "name <email>", "email, name", CSV rows or one email per line. */
export function parseContactList(text: string): ContactRow[] {
  const rows: ContactRow[] = [];
  for (const [index, raw] of text.split("\n").entries()) {
    const line = index + 1;
    for (const part of raw.split(";")) {
      const entry = part.trim();
      if (!entry) continue;
      const angle = entry.match(/^(.*)<([^>]+)>$/);
      if (angle) {
        const name = angle[1].replace(/["']/g, "").trim();
        rows.push({ email: angle[2], name: name || undefined, line });
        continue;
      }
      const cells = entry
        .split(/[,\t]/)
        .map((cell) => cell.trim().replace(/^"|"$/g, ""));
      const email = cells.find((cell) => cell.includes("@"));
      if (!email) {
        // A header row such as "name,email" is not a mistake.
        if (!/email/i.test(entry)) rows.push({ email: entry, line });
        continue;
      }
      const name = cells.filter((cell) => cell !== email && cell).join(" ");
      rows.push({ email, name: name || undefined, line });
    }
  }
  return rows;
}
