import type { Context } from "hono";

export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  PUBLIC_LIMIT: RateLimit;
  STRICT_LIMIT: RateLimit;
  FIREBASE_PROJECT_ID: string;
  ALLOWED_ORIGINS: string;
  /** "true" only in local development. See `auth.ts`. */
  AUTH_EMULATOR?: string;
}

/** Who the verified token says is calling. */
export interface Caller {
  id: string;
  email: string;
  emailVerified: boolean;
  provider: "password" | "google";
  name: string | null;
  avatarUrl: string | null;
  /** When they last typed a password or picked a Google account (ms). */
  signedInAt: number;
}

export type AppEnv = { Bindings: Env; Variables: { caller: Caller } };
export type AppContext = Context<AppEnv>;
