import { describe, expect, it } from "vitest";
import type {
  FormRecord,
  FormSettings,
  FormSummary,
  PublicForm,
} from "@/lib/services/types";
import { hit, json, PAGES, publishedForm } from "./helpers";

describe("forms", () => {
  it("creates, saves, lists, copies and deletes", async () => {
    const created = await json<FormRecord>("POST", "/forms", {
      as: "ada",
      body: { title: "  Lunch " },
    });
    expect(created.status).toBe(201);
    expect(created.data).toMatchObject({ title: "Lunch", status: "draft" });
    const path = `/forms/${created.data.id}`;

    const saved = await json<FormRecord>("PATCH", path, {
      as: "ada",
      body: {
        pages: PAGES,
        comments: { name: [{ id: "c", text: "Hi", createdAt: 1 }] },
      },
    });
    expect(saved.data.pages[0].elements).toHaveLength(7);
    expect(saved.data.comments.name[0].text).toBe("Hi");

    await hit("POST", `${path}/duplicate`, { as: "ada" });
    const list = await json<FormSummary[]>("GET", "/forms", { as: "ada" });
    expect(list.data.map((form) => form.title)).toEqual([
      "Lunch (copy)",
      "Lunch",
    ]);
    expect(list.data[0]).toMatchObject({ pageCount: 1, fieldCount: 7 });

    expect((await hit("DELETE", path, { as: "ada" })).status).toBe(204);
    expect((await hit("GET", path, { as: "ada" })).status).toBe(404);
  });

  it("starts from the sample template", async () => {
    const { data } = await json<FormRecord>("POST", "/forms", {
      as: "ada",
      body: { template: "sample" },
    });
    expect(data.pages.length).toBeGreaterThan(0);
  });

  it("hides a form from everyone but its owner", async () => {
    const id = await publishedForm("ada");
    for (const [method, path] of [
      ["GET", ""],
      ["PATCH", ""],
      ["DELETE", ""],
      ["POST", "/publish"],
      ["POST", "/unpublish"],
      ["POST", "/duplicate"],
      ["GET", "/settings"],
      ["PATCH", "/settings"],
      ["GET", "/responses"],
      ["DELETE", "/responses"],
      ["DELETE", "/responses/x"],
      ["POST", "/responses/sample"],
      ["GET", "/files/x"],
    ]) {
      const body = method === "GET" ? undefined : {};
      const url = `/forms/${id}${path}`;
      expect(
        (await hit(method, url, { as: "eve", body })).status,
        `${method} ${path}`,
      ).toBe(404);
      expect((await hit(method, url, { body })).status).toBe(401);
    }
    const { data } = await json<FormRecord>("GET", `/forms/${id}`, {
      as: "ada",
    });
    expect(data).toMatchObject({ title: "Shirts", status: "published" });
  });

  it("refuses broken and oversized forms", async () => {
    const id = await publishedForm("ada");
    const patch = (pages: unknown) =>
      hit("PATCH", `/forms/${id}`, { as: "ada", body: { pages } });
    expect((await patch("nope")).status).toBe(400);
    expect((await patch([1])).status).toBe(400);
    const huge = [{ ...PAGES[0], description: "x".repeat(1_100_000) }];
    expect((await patch(huge)).status).toBe(413);
  });
});

describe("publishing", () => {
  it("shows the published copy until the next publish", async () => {
    const id = await publishedForm("ada");
    const changed = [{ ...PAGES[0], alias: "New name" }];
    await hit("PATCH", `/forms/${id}`, { as: "ada", body: { pages: changed } });

    const open = (query = "", as?: string) =>
      json<PublicForm>("GET", `/public/forms/${id}${query}`, { as });
    expect((await open()).data).toMatchObject({
      version: 1,
      isPreview: false,
      pages: [{ alias: "About you" }],
    });
    const list = await json<FormSummary[]>("GET", "/forms", { as: "ada" });
    expect(list.data.find((f) => f.id === id)?.hasUnpublishedChanges).toBe(
      true,
    );

    // Only the owner can preview the draft.
    expect((await open("?preview=1", "ada")).data).toMatchObject({
      isPreview: true,
      pages: [{ alias: "New name" }],
    });
    expect((await open("?preview=1", "eve")).data.isPreview).toBe(false);
    expect((await open("?preview=1")).data.isPreview).toBe(false);

    await hit("POST", `/forms/${id}/publish`, { as: "ada" });
    expect((await open()).data).toMatchObject({
      version: 2,
      pages: [{ alias: "New name" }],
    });

    await hit("POST", `/forms/${id}/unpublish`, { as: "ada" });
    expect((await open()).error.code).toBe("unavailable");
  });
});

describe("settings", () => {
  const save = (id: string, body: Partial<FormSettings>) =>
    json<FormSettings>("PATCH", `/forms/${id}/settings`, { as: "ada", body });

  it("saves some settings without touching the rest", async () => {
    const id = await publishedForm("ada");
    await save(id, {
      webhookUrl: "https://hooks.example/a ",
      webhookSecret: "s3cret",
    });
    const { data } = await save(id, { formStyle: "one-at-a-time" });
    expect(data).toMatchObject({
      formStyle: "one-at-a-time",
      webhookUrl: "https://hooks.example/a",
      webhookSecret: "s3cret",
      visibility: "everyone",
      responseRetentionDays: 90,
    });
  });

  it("explains what is wrong", async () => {
    const id = await publishedForm("ada");
    const bad = await save(id, { webhookUrl: "ftp://x" });
    expect(bad.status).toBe(400);
    expect(bad.error.message).toContain("https://");
  });

  it("never sends the owner's settings to respondents", async () => {
    const id = await publishedForm("ada");
    await save(id, {
      webhookUrl: "https://hooks.example/a",
      webhookSecret: "s3cret",
      notificationEmail: "ada@private.example",
    });
    const response = await hit("GET", `/public/forms/${id}`);
    const body = await response.text();
    expect(body).not.toMatch(/s3cret|hooks\.example|private\.example/);
  });

  it("applies who can open the form", async () => {
    const id = await publishedForm("ada");
    const status = async (as?: string) =>
      (await hit("GET", `/public/forms/${id}`, { as })).status;
    const answer = async (as?: string) =>
      (
        await hit("POST", `/public/forms/${id}/responses`, {
          as,
          body: { answers: { name: "x" } },
        })
      ).status;
    for (const visibility of ["only-me", "contacts"] as const) {
      await save(id, { visibility });
      expect(await status()).toBe(403);
      expect(await status("eve")).toBe(403);
      expect(await answer("eve")).toBe(403);
      expect(await status("ada")).toBe(200);
    }
    await save(id, { visibility: "everyone" });
    expect(await status()).toBe(200);
  });

  it("closes the form and stops sending its questions", async () => {
    const id = await publishedForm("ada");
    await save(id, { acceptingResponses: false });
    const { data } = await json<PublicForm>("GET", `/public/forms/${id}`);
    expect(data).toMatchObject({ acceptingResponses: false, pages: [] });
    const sent = await json("POST", `/public/forms/${id}/responses`, {
      body: { answers: { name: "x" } },
    });
    expect(sent.error.code).toBe("unavailable");
  });
});
