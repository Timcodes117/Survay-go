import { describe, expect, it } from "vitest";
import type { Asset, Person } from "@/lib/services/types";
import { hit, json } from "./helpers";

describe("people", () => {
  it("adds, changes and removes people", async () => {
    const add = (body: object) =>
      json<Person>("POST", "/people", { as: "ada", body });
    const kofi = await add({
      email: "Kofi.Mensah@example.com",
      role: "editor",
    });
    expect(kofi.data).toMatchObject({
      name: "Kofi Mensah",
      email: "kofi.mensah@example.com",
      status: "invited",
    });
    expect(
      (await add({ email: "kofi.mensah@example.com", role: "viewer" })).status,
    ).toBe(409);
    expect(
      (await add({ email: "ada@example.com", role: "viewer" })).status,
    ).toBe(409);
    expect((await add({ email: "nope", role: "viewer" })).status).toBe(400);
    expect((await add({ email: "a@b.co", role: "owner" })).status).toBe(400);

    const path = `/people/${kofi.data.id}`;
    const contact = await json<Person>("PATCH", path, {
      as: "ada",
      body: { role: "contact" },
    });
    expect(contact.data).toMatchObject({ role: "contact", status: "active" });
    expect((await hit("DELETE", path, { as: "eve" })).status).toBe(404);
    await hit("DELETE", path, { as: "ada" });
    const { data } = await json<Person[]>("GET", "/people", { as: "ada" });
    expect(data.map((person) => person.role)).toEqual(["owner"]);
  });

  it("imports a contact list and counts what it skipped", async () => {
    const { data } = await json("POST", "/people/import", {
      as: "ann",
      body: {
        rows: [
          { email: "one@example.com", name: "One" },
          { email: "ONE@example.com" },
          { email: "bad" },
          { email: "ann@example.com" },
          { email: "two@example.com" },
        ],
      },
    });
    expect(data).toEqual({ added: 2, skipped: 3 });
  });
});

describe("assets", () => {
  const svg = new TextEncoder().encode("<svg><script>1</script></svg>");

  it("stores a file and serves it safely", async () => {
    const { data } = await json<Asset>("POST", "/assets?name=logo.svg", {
      as: "ada",
      body: svg,
      headers: { "content-type": "image/svg+xml" },
    });
    expect(data).toMatchObject({ name: "logo.svg", kind: "image" });
    const path = new URL(data.url ?? "").pathname;

    const file = await hit("GET", path);
    expect(file.headers.get("content-type")).toBe("image/svg+xml");
    expect(file.headers.get("content-security-policy")).toContain("sandbox");
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(svg);

    const part = await hit("GET", path, { headers: { range: "bytes=1-3" } });
    expect(part.status).toBe(206);
    expect(part.headers.get("content-range")).toBe(`bytes 1-3/${svg.length}`);
    expect(await part.text()).toBe("svg");
    const cached = await hit("GET", path, {
      headers: { "if-none-match": file.headers.get("etag") ?? "" },
    });
    expect(cached.status).toBe(304);

    expect(
      (await hit("DELETE", `/assets/${data.id}`, { as: "eve" })).status,
    ).toBe(404);
    await hit("DELETE", `/assets/${data.id}`, { as: "ada" });
    expect((await hit("GET", path)).status).toBe(404);
  });

  it("adds links and renames", async () => {
    const link = await json<Asset>("POST", "/assets/link", {
      as: "ada",
      body: { url: "https://cdn.example/a%20b.mp4" },
    });
    expect(link.data).toMatchObject({ name: "a b.mp4", kind: "video" });
    const renamed = await json<Asset>("PATCH", `/assets/${link.data.id}`, {
      as: "ada",
      body: { name: "Intro" },
    });
    expect(renamed.data.name).toBe("Intro");
    const bad = await hit("POST", "/assets/link", {
      as: "ada",
      body: { url: "javascript:alert(1)" },
    });
    expect(bad.status).toBe(400);
  });

  it("refuses files over 10 MB", async () => {
    const big = await hit("POST", "/assets?name=big", {
      as: "ada",
      body: new Uint8Array(10 * 1024 * 1024 + 1),
    });
    expect(big.status).toBe(413);
  });
});
