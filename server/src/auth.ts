import type { MiddlewareHandler } from "hono";
import {
  createRemoteJWKSet,
  errors,
  type JWTPayload,
  type JWTVerifyGetKey,
  jwtVerify,
  UnsecuredJWT,
} from "jose";
import { ServiceError } from "@/lib/services/types";
import type { AppContext, AppEnv, Caller, Env } from "./env";
import { HttpError } from "./http";

const GOOGLE_KEYS = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

/**
 * The Firebase emulator signs nothing, so its tokens prove nothing. They are
 * only accepted when AUTH_EMULATOR is on and the project id starts with
 * "demo-", a prefix Firebase keeps for emulators.
 */
const usesEmulator = (env: Env) =>
  env.AUTH_EMULATOR === "true" && env.FIREBASE_PROJECT_ID.startsWith("demo-");

const text = (value: unknown) => (typeof value === "string" ? value : null);

function toCaller(payload: JWTPayload): Caller {
  const email = text(payload.email)?.toLowerCase();
  if (!payload.sub || !email) {
    throw new ServiceError("This account has no email address.", "forbidden");
  }
  const firebase = payload.firebase as
    | { sign_in_provider?: string }
    | undefined;
  return {
    id: payload.sub,
    email,
    emailVerified: payload.email_verified === true,
    provider:
      firebase?.sign_in_provider === "google.com" ? "google" : "password",
    name: text(payload.name),
    avatarUrl: text(payload.picture),
    signedInAt: Number(payload.auth_time ?? 0) * 1000,
  };
}

/** Checks a Firebase ID token's signature, project and expiry. */
export async function verifyIdToken(
  token: string,
  env: Env,
  keys: JWTVerifyGetKey = GOOGLE_KEYS,
): Promise<Caller> {
  const expected = {
    issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
    audience: env.FIREBASE_PROJECT_ID,
  };
  try {
    const { payload } = usesEmulator(env)
      ? UnsecuredJWT.decode(token, expected)
      : await jwtVerify(token, keys, {
          ...expected,
          algorithms: ["RS256"],
          requiredClaims: ["sub", "exp", "iat", "auth_time"],
        });
    return toCaller(payload);
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    if (
      error instanceof errors.JOSEError &&
      !(error instanceof errors.JWKSTimeout) &&
      error.code !== "ERR_JOSE_GENERIC"
    ) {
      throw new ServiceError("Please log in again.", "unauthenticated");
    }
    // Google's keys couldn't be fetched. That isn't the person's fault.
    console.error("Could not check a sign-in token", error);
    throw new HttpError(
      "We can't check your sign-in right now. Try again in a minute.",
      "unavailable",
      503,
    );
  }
}

/** Creates the user on their first request and keeps their details current. */
async function rememberUser(env: Env, caller: Caller) {
  const known = await env.DB.prepare(
    "SELECT email, email_verified, has_password, provider FROM users WHERE id = ?",
  )
    .bind(caller.id)
    .first<{
      email: string;
      email_verified: number;
      has_password: number;
      provider: string;
    }>();
  const withPassword = caller.provider === "password";
  // Firebase drops an unverified password when the same email uses Google.
  const hasPassword =
    withPassword || Boolean(known?.has_password && known.email_verified);
  if (
    known &&
    known.email === caller.email &&
    known.email_verified === Number(caller.emailVerified) &&
    known.has_password === Number(hasPassword) &&
    known.provider === caller.provider
  ) {
    return;
  }
  await env.DB.prepare(
    `INSERT INTO users
       (id, email, email_verified, has_password, provider, name, avatar_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       email = excluded.email,
       email_verified = excluded.email_verified,
       has_password = excluded.has_password,
       provider = excluded.provider,
       avatar_url = COALESCE(excluded.avatar_url, avatar_url)`,
  )
    .bind(
      caller.id,
      caller.email,
      Number(caller.emailVerified),
      Number(hasPassword),
      caller.provider,
      caller.name?.trim() || caller.email.split("@")[0],
      caller.avatarUrl,
      Date.now(),
    )
    .run();
}

/** The signed-in caller, or null when the request carries no token. */
export async function optionalCaller(c: AppContext): Promise<Caller | null> {
  const header = c.req.header("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  return verifyIdToken(header.slice(7), c.env);
}

export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  const caller = await optionalCaller(c);
  if (!caller) {
    throw new ServiceError("Please log in again.", "unauthenticated");
  }
  await rememberUser(c.env, caller);
  c.set("caller", caller);
  await next();
};
