import { delay, makeId, readJson, removeKey, writeJson } from "./storage";
import { type AuthSession, ServiceError, type User } from "./types";

/**
 * Auth contract. The real implementation will use Firebase Auth on the
 * client and send the ID token to the Worker, which verifies it with jose.
 */
export interface AuthService {
  getCurrentUser(): Promise<User | null>;
  /**
   * Which step the single sign-in screen shows after the email step:
   * a password for an existing email account, or name + password for a new one.
   */
  lookupEmail(
    email: string,
  ): Promise<{ exists: boolean; hasPassword: boolean }>;
  signInWithEmail(email: string, password: string): Promise<User>;
  signUpWithEmail(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<User>;
  signInWithGoogle(): Promise<User>;
  signOut(): Promise<void>;
  /** `avatarUrl: null` removes the photo. */
  updateProfile(patch: {
    name?: string;
    avatarUrl?: string | null;
  }): Promise<User>;
  /**
   * Emails a link to `/auth/reset?token=…`. Always resolves, whether or not
   * the account exists. `demoLink` is only set by the local version, which
   * has no way to send email.
   */
  requestPasswordReset(email: string): Promise<{ demoLink?: string }>;
  /** Fails with `not_found` when the link was used or has expired. */
  resetPassword(token: string, password: string): Promise<User>;
  changePassword(current: string, next: string): Promise<void>;
  /** Deletes the account with every form and response. */
  deleteAccount(): Promise<void>;
  listSessions(): Promise<AuthSession[]>;
  signOutSession(id: string): Promise<void>;
  signOutOtherSessions(): Promise<void>;
  /** Token to send as `Authorization: Bearer` to the API. */
  getIdToken(): Promise<string | null>;
  onChange(listener: (user: User | null) => void): () => void;
}

interface StoredAccount {
  user: User;
  passwordHash: string | null;
}

const ACCOUNTS_KEY = "auth:accounts";
const SESSION_KEY = "auth:session";

const RESETS_KEY = "auth:resets";
const RESET_TTL_MS = 60 * 60 * 1000;

const listeners = new Set<(user: User | null) => void>();
const emit = (user: User | null) => {
  for (const listener of listeners) listener(user);
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();

async function hashPassword(password: string) {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const bytes = new TextEncoder().encode(`survay-go:${password}`);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return `plain:${password}`;
}

const readAccounts = () =>
  readJson<Record<string, StoredAccount>>(ACCOUNTS_KEY, {});

const readResets = () =>
  readJson<Record<string, { email: string; expiresAt: number }>>(
    RESETS_KEY,
    {},
  );

/** Best-effort "Chrome on Mac" from the user agent. */
function describeClient() {
  const agent = typeof navigator === "undefined" ? "" : navigator.userAgent;
  const browser =
    /Edg\//.exec(agent) !== null
      ? "Edge"
      : /Firefox\//.test(agent)
        ? "Firefox"
        : /Chrome\//.test(agent)
          ? "Chrome"
          : /Safari\//.test(agent)
            ? "Safari"
            : "Browser";
  const phone = /iPhone|Android/.test(agent);
  const system = /iPhone|iPad/.test(agent)
    ? "iPhone"
    : /Android/.test(agent)
      ? "Android"
      : /Mac/.test(agent)
        ? "Mac"
        : /Windows/.test(agent)
          ? "Windows"
          : "Linux";
  return {
    device: phone ? "This phone" : "This computer",
    client: `${browser} on ${system}`,
  };
}

function startSession(user: User) {
  writeJson(SESSION_KEY, { userId: user.id, email: user.email });
  emit(user);
  return user;
}

/** Local mock: accounts live in localStorage. Not secure; dev only. */
export const localAuthService: AuthService & {
  /** Only for the other local services; the server looks this up itself. */
  findUser(id: string): Promise<User | undefined>;
} = {
  async findUser(id) {
    return Object.values(readAccounts()).find(({ user }) => user.id === id)
      ?.user;
  },

  async getCurrentUser() {
    const session = readJson<{ email: string } | null>(SESSION_KEY, null);
    if (!session) return null;
    return readAccounts()[session.email]?.user ?? null;
  },

  async lookupEmail(email) {
    await delay(200);
    const account = readAccounts()[normalizeEmail(email)];
    return {
      exists: Boolean(account),
      hasPassword: Boolean(account?.passwordHash),
    };
  },

  async signInWithEmail(email, password) {
    await delay(300);
    const key = normalizeEmail(email);
    const account = readAccounts()[key];
    if (!account || account.passwordHash !== (await hashPassword(password))) {
      throw new ServiceError(
        "That email and password don't match an account.",
        "unauthenticated",
      );
    }
    return startSession(account.user);
  },

  async signUpWithEmail({ name, email, password }) {
    await delay(300);
    const key = normalizeEmail(email);
    const accounts = readAccounts();
    if (accounts[key]) {
      throw new ServiceError(
        "An account with this email already exists. Log in instead.",
        "conflict",
      );
    }
    const user: User = {
      id: makeId("usr"),
      name: name.trim(),
      email: key,
      provider: "password",
      createdAt: Date.now(),
    };
    accounts[key] = { user, passwordHash: await hashPassword(password) };
    writeJson(ACCOUNTS_KEY, accounts);
    return startSession(user);
  },

  async signInWithGoogle() {
    await delay(300);
    // Stand-in for Firebase `signInWithPopup(GoogleAuthProvider)`.
    const key = "demo.user@gmail.com";
    const accounts = readAccounts();
    if (!accounts[key]) {
      accounts[key] = {
        user: {
          id: makeId("usr"),
          name: "Demo User",
          email: key,
          provider: "google",
          createdAt: Date.now(),
        },
        passwordHash: null,
      };
      writeJson(ACCOUNTS_KEY, accounts);
    }
    return startSession(accounts[key].user);
  },

  async signOut() {
    removeKey(SESSION_KEY);
    emit(null);
  },

  async updateProfile(patch) {
    const current = await localAuthService.getCurrentUser();
    if (!current) throw new ServiceError("Not signed in", "unauthenticated");
    const accounts = readAccounts();
    const account = accounts[current.email];
    const user = {
      ...account.user,
      ...(patch.name?.trim() ? { name: patch.name.trim() } : {}),
      ...(patch.avatarUrl !== undefined
        ? { avatarUrl: patch.avatarUrl ?? undefined }
        : {}),
    };
    accounts[current.email] = { ...account, user };
    writeJson(ACCOUNTS_KEY, accounts);
    emit(user);
    return user;
  },

  async requestPasswordReset(email) {
    await delay(400);
    const key = normalizeEmail(email);
    if (!readAccounts()[key]) return {};
    const token = makeId("rst");
    writeJson(RESETS_KEY, {
      ...readResets(),
      [token]: { email: key, expiresAt: Date.now() + RESET_TTL_MS },
    });
    return { demoLink: `/auth/reset?token=${token}` };
  },

  async resetPassword(token, password) {
    await delay(300);
    const { [token]: reset, ...rest } = readResets();
    const accounts = readAccounts();
    const account = reset ? accounts[reset.email] : undefined;
    if (!reset || !account || reset.expiresAt < Date.now()) {
      throw new ServiceError("This link has expired.", "not_found");
    }
    accounts[reset.email] = {
      ...account,
      passwordHash: await hashPassword(password),
    };
    writeJson(ACCOUNTS_KEY, accounts);
    writeJson(RESETS_KEY, rest);
    return startSession(account.user);
  },

  async changePassword(current, next) {
    await delay(300);
    const user = await localAuthService.getCurrentUser();
    if (!user) throw new ServiceError("Not signed in", "unauthenticated");
    const accounts = readAccounts();
    const account = accounts[user.email];
    if (
      account.passwordHash &&
      account.passwordHash !== (await hashPassword(current))
    ) {
      throw new ServiceError("That isn't your current password.", "forbidden");
    }
    accounts[user.email] = {
      ...account,
      passwordHash: await hashPassword(next),
    };
    writeJson(ACCOUNTS_KEY, accounts);
  },

  async deleteAccount() {
    await delay(400);
    const user = await localAuthService.getCurrentUser();
    if (!user) throw new ServiceError("Not signed in", "unauthenticated");
    // Forms, assets and people are keyed by owner in one map each.
    for (const store of ["forms", "assets", "people"]) {
      const rows = readJson<Record<string, { id: string; ownerId: string }>>(
        store,
        {},
      );
      for (const row of Object.values(rows)) {
        if (row.ownerId !== user.id) continue;
        delete rows[row.id];
        if (store === "forms") {
          for (const prefix of ["responses", "settings", "starts", "chat"]) {
            removeKey(`${prefix}:${row.id}`);
          }
        }
      }
      writeJson(store, rows);
    }
    const accounts = readAccounts();
    delete accounts[user.email];
    writeJson(ACCOUNTS_KEY, accounts);
    removeKey(SESSION_KEY);
    emit(null);
  },

  async listSessions() {
    // Local accounts only exist in this browser.
    return [
      {
        id: "this",
        ...describeClient(),
        lastActiveAt: Date.now(),
        current: true,
      },
    ];
  },

  async signOutSession() {
    await delay();
  },

  async signOutOtherSessions() {
    await delay();
  },

  async getIdToken() {
    const user = await localAuthService.getCurrentUser();
    return user ? `mock-token.${user.id}` : null;
  },

  onChange(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
