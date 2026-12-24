import { afterEach, describe, expect, it, vi } from "vitest";
import type { FileAnswer, FormResponse } from "@/lib/services/types";
import { cleanUp } from "../src/cleanup";
import { deliver, sign } from "../src/webhooks";
import { env, hit, json, PAGES, publishedForm } from "./helpers";

afterEach(() => vi.restoreAllMocks());

const send = (id: string, answers: object, extra = {}) =>
  json<FormResponse>("POST", `/public/forms/${id}/responses`, {
    body: { answers, ...extra },
  });
const list = async (id: string, cursor = "") =>
  (
    await json<{ responses: FormResponse[]; cursor: string | null }>(
      "GET",
      `/forms/${id}/responses?cursor=${cursor}`,
      { as: "ada" },
    )
  ).data;
const upload = (id: string, name = "cv.pdf", size = 3, field = "cv") =>
  json<FileAnswer>(
    "POST",
    `/public/forms/${id}/uploads?field=${field}&name=${name}`,
    {
      body: new Uint8Array(size).fill(7),
      headers: { "content-type": "application/pdf" },
    },
  );

describe("answering", () => {
  it("saves the answers and shows them to the owner", async () => {
    const id = await publishedForm("ada");
    const sent = await send(
      id,
      {
        name: " Kemi ",
        size: "M",
        days: ["Mon", "Mon"],
        age: 30,
        secret: "x",
        extra: "y",
      },
      { durationSec: 12.4 },
    );
    expect(sent.status).toBe(201);
    const { responses } = await list(id);
    expect(responses).toHaveLength(1);
    expect(responses[0]).toMatchObject({ formId: id, durationSec: 12 });
    // Hidden and unknown questions are dropped.
    expect(responses[0].answers).toEqual({
      name: "Kemi",
      email: null,
      size: "M",
      days: ["Mon"],
      age: 30,
      cv: null,
    });
  });

  it("refuses answers the form would not accept", async () => {
    const id = await publishedForm("ada");
    for (const answers of [
      {},
      { name: "" },
      { name: 5 },
      { name: "x", email: "nope" },
      { name: "x", size: "XXL" },
      { name: "x", days: ["Sun"] },
      { name: "x", age: 3 },
      { name: "x", age: "30" },
      { name: "x", cv: { kind: "file", name: "a.pdf" } },
      { name: "x", cv: { kind: "file", id: "fil_made_up" } },
    ]) {
      const result = await send(id, answers);
      expect(result.status, JSON.stringify(answers)).toBe(400);
    }
    expect((await list(id)).responses).toHaveLength(0);
  });

  it("saves a retried submission once", async () => {
    const id = await publishedForm("ada");
    const again = () => send(id, { name: "x" }, { submitKey: "k" });
    const results = await Promise.all([again(), again(), again()]);
    expect(new Set(results.map((r) => r.data.id)).size).toBe(1);
    expect((await list(id)).responses).toHaveLength(1);
  });

  it("checks answers against the version the person opened", async () => {
    const id = await publishedForm("ada");
    const [page] = PAGES;
    const added = { ...page.elements[0], id: "new" };
    await hit("PATCH", `/forms/${id}`, {
      as: "ada",
      body: { pages: [{ ...page, elements: [...page.elements, added] }] },
    });
    await hit("POST", `/forms/${id}/publish`, { as: "ada" });
    expect((await send(id, { name: "x" }, { version: 1 })).status).toBe(201);
    expect((await send(id, { name: "x" }, { version: 2 })).status).toBe(400);
  });

  it("pages through long lists in order", async () => {
    const id = await publishedForm("ada");
    const insert = env.DB.prepare(
      "INSERT INTO responses (id, form_id, version, submitted_at, answers) VALUES (?, ?, 1, ?, '{}')",
    );
    const now = Date.now();
    await env.DB.batch(
      // Pairs share a time, so pages must also split on the id.
      Array.from({ length: 501 }, (_, i) =>
        insert.bind(`${id}-${i}`, id, now - Math.floor(i / 2)),
      ),
    );
    const first = await list(id);
    const second = await list(id, first.cursor ?? "");
    expect([first.responses.length, second.responses.length]).toEqual([500, 1]);
    const ids = [...first.responses, ...second.responses].map((r) => r.id);
    expect(new Set(ids).size).toBe(501);
    expect(second.cursor).toBeNull();
  });

  it("deletes one, deletes all, and makes samples", async () => {
    const id = await publishedForm("ada");
    const samples = await json<FormResponse[]>(
      "POST",
      `/forms/${id}/responses/sample`,
      { as: "ada", body: { count: 5 } },
    );
    expect(samples.data).toHaveLength(5);
    await hit("DELETE", `/forms/${id}/responses/${samples.data[0].id}`, {
      as: "ada",
    });
    expect((await list(id)).responses).toHaveLength(4);
    await hit("DELETE", `/forms/${id}/responses`, { as: "ada" });
    expect((await list(id)).responses).toHaveLength(0);
  });
});

describe("files in answers", () => {
  it("keeps the file for the owner only, and deletes it with the answer", async () => {
    const id = await publishedForm("ada");
    const file = await upload(id);
    expect(file.data).toMatchObject({ kind: "file", name: "cv.pdf", size: 3 });
    const path = `/forms/${id}/files/${file.data.id}`;

    const sent = await send(id, {
      name: "x",
      cv: { ...file.data, name: "renamed.exe" },
    });
    expect(sent.data.answers.cv).toEqual(file.data);

    const download = await hit("GET", path, { as: "ada" });
    expect(new Uint8Array(await download.arrayBuffer())).toEqual(
      new Uint8Array([7, 7, 7]),
    );
    expect((await hit("GET", path, { as: "eve" })).status).toBe(404);
    expect((await hit("GET", path)).status).toBe(401);
    // One upload can't be claimed by a second response.
    expect((await send(id, { name: "y", cv: file.data })).status).toBe(400);

    await hit("DELETE", `/forms/${id}/responses/${sent.data.id}`, {
      as: "ada",
    });
    expect(await env.FILES.head(`answers/${file.data.id}`)).toBeNull();
  });

  it("refuses the wrong type, size or question", async () => {
    const id = await publishedForm("ada");
    expect((await upload(id, "cv.exe")).status).toBe(400);
    expect((await upload(id, "cv.pdf", 1_100_000)).status).toBe(413);
    expect((await upload(id, "cv.pdf", 0)).status).toBe(400);
    expect((await upload(id, "cv.pdf", 3, "name")).status).toBe(400);
  });

  it("removes files when the form is deleted", async () => {
    const id = await publishedForm("ada");
    const { data } = await upload(id);
    await send(id, { name: "x", cv: data });
    await hit("DELETE", `/forms/${id}`, { as: "ada" });
    expect(await env.FILES.head(`answers/${data.id}`)).toBeNull();
  });
});

describe("nightly clean-up", () => {
  it("applies retention and clears abandoned uploads and old versions", async () => {
    const id = await publishedForm("ada");
    await hit("POST", `/forms/${id}/publish`, { as: "ada" });
    await send(id, { name: "old" });
    await send(id, { name: "new" });
    const { data: abandoned } = await upload(id);
    const { data: recent } = await upload(id);
    const old = Date.now() - 91 * 86_400_000;
    await env.DB.batch([
      env.DB.prepare(
        "UPDATE responses SET submitted_at = ? WHERE form_id = ? AND answers LIKE '%old%'",
      ).bind(old, id),
      env.DB.prepare(
        "UPDATE response_files SET created_at = ? WHERE id = ?",
      ).bind(old, abandoned.id),
      env.DB.prepare(
        "UPDATE form_versions SET published_at = ? WHERE form_id = ?",
      ).bind(old, id),
    ]);
    // Past-retention answers disappear at once, even before the clean-up.
    expect((await list(id)).responses).toHaveLength(1);

    await cleanUp(env);
    const count = async (table: string) =>
      (
        await env.DB.prepare(
          `SELECT COUNT(*) AS n FROM ${table} WHERE form_id = ?`,
        )
          .bind(id)
          .first<{ n: number }>()
      )?.n;
    expect(await count("responses")).toBe(1);
    expect(await count("form_versions")).toBe(1);
    expect(await env.FILES.head(`answers/${abandoned.id}`)).toBeNull();
    expect(await env.FILES.head(`answers/${recent.id}`)).not.toBeNull();
  });
});

describe("webhooks", () => {
  const withWebhook = async () => {
    const id = await publishedForm("ada");
    await hit("PATCH", `/forms/${id}/settings`, {
      as: "ada",
      body: {
        webhookUrl: "https://hooks.example/in",
        webhookSecret: "s3cret",
        webhookHeaders: '{"x-team":"blue"}',
      },
    });
    return id;
  };
  const delivery = (responseId: string) =>
    env.DB.prepare("SELECT * FROM webhook_deliveries WHERE response_id = ?")
      .bind(responseId)
      .first<{
        attempts: number;
        next_attempt_at: number | null;
        delivered_at: number | null;
        last_result: string;
      }>();

  it("sends a signed event for each response", async () => {
    const fetched = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("ok"));
    const id = await withWebhook();
    const sent = await send(id, { name: "Kemi" });
    expect(fetched).toHaveBeenCalledTimes(1);
    const [url, init] = fetched.mock.calls[0];
    expect(url).toBe("https://hooks.example/in");
    const headers = new Headers(init?.headers);
    expect(headers.get("x-team")).toBe("blue");
    const body = String(init?.body);
    const signature = headers.get("x-survay-signature") ?? "";
    const time = Number(signature.match(/t=(\d+)/)?.[1]);
    expect(signature).toBe(await sign("s3cret", time, body));
    expect(JSON.parse(body)).toMatchObject({
      type: "response.created",
      form: { id, title: "Shirts" },
      response: { id: sent.data.id },
    });
    expect(JSON.parse(body).response.answers[0]).toEqual({
      questionId: "name",
      question: "Question name",
      type: "text",
      value: "Kemi",
    });
    expect((await delivery(sent.data.id))?.delivered_at).toBeGreaterThan(0);
  });

  it("keeps the response and tries again when the endpoint is down", async () => {
    const fetched = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("", { status: 500 }));
    const id = await withWebhook();
    const sent = await send(id, { name: "x" });
    expect(sent.status).toBe(201);
    const row = await delivery(sent.data.id);
    expect(row).toMatchObject({ attempts: 1, delivered_at: null });
    expect(row?.next_attempt_at).toBeGreaterThan(Date.now() + 4 * 60_000);

    const makeDue = () =>
      env.DB.prepare(
        "UPDATE webhook_deliveries SET next_attempt_at = 1 WHERE next_attempt_at IS NOT NULL",
      ).run();
    await makeDue();
    // Two runs at once must not both send it.
    await Promise.all([deliver(env), deliver(env)]);
    expect(fetched).toHaveBeenCalledTimes(2);
    for (let i = 0; i < 8; i += 1) {
      await makeDue();
      await deliver(env);
    }
    // One first try and six retries, then it stops.
    expect(fetched).toHaveBeenCalledTimes(7);
    expect((await delivery(sent.data.id))?.next_attempt_at).toBeNull();
  });

  it("reports a test delivery", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => new Response("", { status: 404, statusText: "Not Found" }),
    );
    const test = (body: object) =>
      json<{ ok: boolean; message: string }>("POST", "/webhooks/test", {
        as: "ada",
        body,
      });
    const { data } = await test({
      webhookUrl: "https://hooks.example/in",
      webhookSecret: "s",
    });
    expect(data.ok).toBe(false);
    expect(data.message).toContain("404");
    expect((await test({ webhookUrl: "nope" })).data.ok).toBe(false);
  });
});
