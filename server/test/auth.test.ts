import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import type { User } from "@/lib/services/types";
import { verifyIdToken } from "../src/auth";
import { env, hit, json, publishedForm, tokenFor } from "./helpers";

describe("sign-in tokens", async () => {
  const real = {
    ...env,
    AUTH_EMULATOR: undefined,
    FIREBASE_PROJECT_ID: "real",
  };
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const keys = createLocalJWKSet({
    keys: [{ ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256" }],
  });
  const signed = (project = "real", key = privateKey, expires = "1h") =>
    new SignJWT({ email: "Ada@Example.com", auth_time: 1 })
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setSubject("ada")
      .setIssuer(`https://securetoken.google.com/${project}`)
      .setAudience(project)
      .setIssuedAt()
      .setExpirationTime(expires)
      .sign(key);

  it("accepts a token Google signed for this project", async () => {
    const caller = await verifyIdToken(await signed(), real, keys);
    expect(caller).toMatchObject({ id: "ada", email: "ada@example.com" });
  });

  it("refuses other projects, other keys, old tokens and junk", async () => {
    const other = await generateKeyPair("RS256");
    for (const token of [
      await signed("someone-else"),
      await signed("real", other.privateKey),
      await signed("real", privateKey, "-1h"),
      "junk",
    ]) {
      await expect(verifyIdToken(token, real, keys)).rejects.toMatchObject({
        code: "unauthenticated",
      });
    }
  });

  it("never accepts unsigned tokens for a real project", async () => {
    const token = tokenFor("eve", { iss: "", aud: "" });
    for (const emulator of [undefined, "true"]) {
      await expect(
        verifyIdToken(token, { ...real, AUTH_EMULATOR: emulator }, keys),
      ).rejects.toMatchObject({ code: "unauthenticated" });
    }
  });
});

describe("accounts", () => {
  it("creates the person on first request and lets them rename", async () => {
    const first = await json<User>("GET", "/me", { as: "ada" });
    expect(first.data).toMatchObject({ name: "ada", provider: "password" });
    await json("PATCH", "/me", { as: "ada", body: { name: "Ada L" } });
    const again = await json<User>("GET", "/me", { as: "ada" });
    expect(again.data.name).toBe("Ada L");
  });

  it("asks for sign-in when the token is missing or old", async () => {
    expect((await hit("GET", "/me")).status).toBe(401);
    const token = tokenFor("ada", {}, { expired: true });
    expect((await hit("GET", "/me", { token })).status).toBe(401);
  });

  it("knows which emails have accounts and passwords", async () => {
    await hit("GET", "/me", { as: "pat" });
    await hit("GET", "/me", {
      token: tokenFor("gus", {
        email_verified: true,
        firebase: { sign_in_provider: "google.com" },
      }),
    });
    const lookup = async (email: string) =>
      (await json("POST", "/auth/lookup", { body: { email } })).data;
    expect(await lookup(" PAT@example.com")).toEqual({
      exists: true,
      hasPassword: true,
    });
    expect(await lookup("gus@example.com")).toEqual({
      exists: true,
      hasPassword: false,
    });
    expect(await lookup("no@example.com")).toEqual({
      exists: false,
      hasPassword: false,
    });
  });

  it("deletes everything, but only after a recent sign-in", async () => {
    const formId = await publishedForm("del");
    const old = tokenFor("del", { auth_time: 1000 });
    expect((await hit("DELETE", "/me", { token: old })).status).toBe(403);
    expect((await hit("DELETE", "/me", { as: "del" })).status).toBe(204);
    expect((await hit("GET", `/public/forms/${formId}`)).status).toBe(404);
  });

  it("only lets the app's own address call it from a browser", async () => {
    const allow = async (origin: string) =>
      (await hit("GET", "/", { headers: { origin } })).headers.get(
        "access-control-allow-origin",
      );
    expect(await allow("http://localhost:3000")).toBe("http://localhost:3000");
    expect(await allow("https://evil.example")).toBeNull();
  });
});
