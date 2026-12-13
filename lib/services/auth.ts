import { delay, makeId, readJson, removeKey, writeJson } from "./storage";
import { ServiceError, type User } from "./types";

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
  updateProfile(patch: { name?: string }): Promise<User>;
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

function startSession(user: User) {
  writeJson(SESSION_KEY, { userId: user.id, email: user.email });
  emit(user);
  return user;
}

/** Local mock: accounts live in localStorage. Not secure; dev only. */
export const localAuthService: AuthService = {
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
    };
    accounts[current.email] = { ...account, user };
    writeJson(ACCOUNTS_KEY, accounts);
    emit(user);
    return user;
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
