import type { Auth } from "firebase/auth";
import { ServiceError } from "../types";

let loading: Promise<{
  auth: Auth;
  sdk: typeof import("firebase/auth");
}> | null = null;

/** Loads Firebase the first time it is needed and waits for the session. */
export function firebase() {
  loading ??= (async () => {
    const [{ initializeApp }, sdk] = await Promise.all([
      import("firebase/app"),
      import("firebase/auth"),
    ]);
    const auth = sdk.getAuth(
      initializeApp({
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      }),
    );
    const emulator = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL;
    if (emulator) {
      sdk.connectAuthEmulator(auth, emulator, { disableWarnings: true });
    }
    await auth.authStateReady();
    return { auth, sdk };
  })();
  loading.catch(() => {
    loading = null;
  });
  return loading;
}

/** The current ID token, or null when signed out. */
export async function idToken(fresh = false) {
  const { auth } = await firebase();
  if (!auth.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken(fresh);
  } catch (error) {
    throw toServiceError(error);
  }
}

const WRONG_PASSWORD = "That email and password don't match an account.";

const MESSAGES: Record<string, [string, ServiceError["code"]]> = {
  "auth/invalid-credential": [WRONG_PASSWORD, "unauthenticated"],
  "auth/invalid-login-credentials": [WRONG_PASSWORD, "unauthenticated"],
  "auth/wrong-password": [WRONG_PASSWORD, "unauthenticated"],
  "auth/user-not-found": [WRONG_PASSWORD, "unauthenticated"],
  "auth/user-disabled": ["This account has been turned off.", "forbidden"],
  "auth/user-token-expired": ["Please log in again.", "unauthenticated"],
  "auth/email-already-in-use": [
    "An account with this email already exists. Log in instead.",
    "conflict",
  ],
  "auth/weak-password": ["Choose a stronger password.", "invalid"],
  "auth/password-does-not-meet-requirements": [
    "Choose a stronger password.",
    "invalid",
  ],
  "auth/invalid-email": ["Enter a valid email address.", "invalid"],
  "auth/too-many-requests": [
    "Too many tries. Wait a few minutes, then try again.",
    "unavailable",
  ],
  "auth/popup-closed-by-user": ["Google sign-in was closed.", "invalid"],
  "auth/cancelled-popup-request": ["Google sign-in was closed.", "invalid"],
  "auth/popup-blocked": [
    "Your browser blocked the Google window. Allow pop-ups and try again.",
    "unavailable",
  ],
  "auth/network-request-failed": [
    "We can't reach the sign-in service. Check your connection and try again.",
    "unavailable",
  ],
};

export const firebaseCode = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : "";

export function toServiceError(error: unknown) {
  if (error instanceof ServiceError) return error;
  const known = MESSAGES[firebaseCode(error)];
  if (known) return new ServiceError(...known);
  console.error(error);
  return new ServiceError("We couldn't sign you in. Try again.", "unavailable");
}
