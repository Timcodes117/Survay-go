import type { UserCredential } from "firebase/auth";
import type { AuthService } from "../auth";
import { ServiceError, type User } from "../types";
import { call } from "./client";
import { firebase, firebaseCode, idToken, toServiceError } from "./firebase";

const listeners = new Set<(user: User | null) => void>();
let current: User | null = null;
/** True while a sign-in here is running, so it alone reports the result. */
let signingIn = false;

function emit(user: User | null) {
  current = user;
  for (const listener of listeners) listener(user);
}

/** The signed-in person as the server knows them. */
async function loadUser(): Promise<User | null> {
  const { auth } = await firebase();
  const account = auth.currentUser;
  if (!account) return null;
  try {
    return await call<User>("/me");
  } catch (error) {
    if (!(error instanceof ServiceError) || error.code !== "unavailable") {
      throw error;
    }
    // The server is down. Keep them signed in with what Firebase knows.
    return {
      id: account.uid,
      name: account.displayName ?? account.email?.split("@")[0] ?? "",
      email: account.email ?? "",
      ...(account.photoURL ? { avatarUrl: account.photoURL } : {}),
      provider: account.providerData.some((p) => p.providerId === "password")
        ? "password"
        : "google",
      createdAt: Date.parse(account.metadata.creationTime ?? "") || Date.now(),
    };
  }
}

async function signInWith(start: () => Promise<UserCredential>) {
  signingIn = true;
  try {
    await start();
    const user = await loadUser();
    if (!user) throw new ServiceError("Please try again.", "unavailable");
    emit(user);
    return user;
  } catch (error) {
    throw toServiceError(error);
  } finally {
    signingIn = false;
  }
}

/** Follows sign-ins and sign-outs that happen in other tabs. */
let watching = false;
async function watchOtherTabs() {
  if (watching) return;
  watching = true;
  try {
    const { auth, sdk } = await firebase();
    sdk.onAuthStateChanged(auth, async (account) => {
      if (signingIn || (account?.uid ?? null) === (current?.id ?? null)) return;
      try {
        emit(account ? await loadUser() : null);
      } catch {
        emit(null);
      }
    });
  } catch {
    watching = false;
  }
}

/** Real accounts: Firebase signs people in, the server keeps their profile. */
export const httpAuthService: AuthService = {
  async getCurrentUser() {
    current ??= await loadUser();
    void watchOtherTabs();
    return current;
  },

  lookupEmail: (email) =>
    call("/auth/lookup", { method: "POST", body: { email }, auth: "none" }),

  async signInWithEmail(email, password) {
    const { auth, sdk } = await firebase();
    return signInWith(() =>
      sdk.signInWithEmailAndPassword(auth, email.trim(), password),
    );
  },

  async signUpWithEmail({ name, email, password }) {
    const { auth, sdk } = await firebase();
    return signInWith(async () => {
      try {
        const created = await sdk.createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        await sdk.updateProfile(created.user, { displayName: name.trim() });
        // The token carries the name, so get one issued after it was set.
        await created.user.getIdToken(true);
        return created;
      } catch (error) {
        if (firebaseCode(error) !== "auth/email-already-in-use") throw error;
        // An earlier sign-up may have stopped halfway. The same password
        // finishes it, and any other password gets the original message.
        return sdk
          .signInWithEmailAndPassword(auth, email.trim(), password)
          .catch(() => {
            throw error;
          });
      }
    });
  },

  async signInWithGoogle() {
    const { auth, sdk } = await firebase();
    return signInWith(() =>
      sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider()),
    );
  },

  async signOut() {
    const { auth, sdk } = await firebase();
    await sdk.signOut(auth);
    emit(null);
  },

  async updateProfile(patch) {
    const user = await call<User>("/me", { method: "PATCH", body: patch });
    emit(user);
    return user;
  },

  getIdToken: () => idToken(),

  onChange(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
