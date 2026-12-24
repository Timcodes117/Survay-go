import { Hono } from "hono";
import { kindFromMime, kindFromUrl, MAX_ASSET_BYTES } from "@/lib/assets";
import { isHttpUrl } from "@/lib/form/settings-rules";
import { type Asset, ServiceError } from "@/lib/services/types";
import { requireUser } from "../auth";
import type { AppContext, AppEnv } from "../env";
import { serveFile } from "../files";
import { limit, newId, readBody, readObject, text } from "../http";

const NAME_MAX = 120;

interface AssetRow {
  id: string;
  owner_id: string;
  name: string;
  kind: Asset["kind"];
  mime_type: string;
  size: number;
  url: string;
  uploaded: number;
  created_at: number;
}

const toAsset = (row: AssetRow): Asset => ({
  id: row.id,
  ownerId: row.owner_id,
  name: row.name,
  kind: row.kind,
  mimeType: row.mime_type,
  size: row.size,
  url: row.url,
  createdAt: row.created_at,
});

async function insertAsset(
  c: AppContext,
  asset: Omit<AssetRow, "owner_id" | "created_at">,
) {
  const row = await c.env.DB.prepare(
    `INSERT INTO assets
       (id, owner_id, name, kind, mime_type, size, url, uploaded, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
  )
    .bind(
      asset.id,
      c.var.caller.id,
      asset.name,
      asset.kind,
      asset.mime_type,
      asset.size,
      asset.url,
      asset.uploaded,
      Date.now(),
    )
    .first<AssetRow>();
  if (!row) throw new Error("The asset row was not returned.");
  return toAsset(row);
}

async function readAsset(c: AppContext, id: string) {
  const row = await c.env.DB.prepare(
    "SELECT * FROM assets WHERE id = ? AND owner_id = ?",
  )
    .bind(id, c.var.caller.id)
    .first<AssetRow>();
  if (!row) throw new ServiceError("This asset was deleted.", "not_found");
  return row;
}

export const assets = new Hono<AppEnv>();

/** Assets appear in public forms, so anyone with the address can load one. */
assets.get("/files/:id", async (c) => {
  const id = c.req.param("id");
  const row = await c.env.DB.prepare(
    "SELECT name, mime_type FROM assets WHERE id = ? AND uploaded = 1",
  )
    .bind(id)
    .first<{ name: string; mime_type: string }>();
  if (!row) throw new ServiceError("This file was deleted.", "not_found");
  return serveFile(c, `assets/${id}`, {
    name: row.name,
    type: row.mime_type,
    cache: "public, max-age=3600",
  });
});

assets.use("/assets", requireUser);
assets.use("/assets/*", requireUser);

assets.get("/assets", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM assets WHERE owner_id = ? ORDER BY created_at DESC",
  )
    .bind(c.var.caller.id)
    .all<AssetRow>();
  return c.json(results.map(toAsset));
});

/** The file is the request body, its name is in the query. */
assets.post("/assets", async (c) => {
  await limit(c.env.PUBLIC_LIMIT, `asset:${c.var.caller.id}`);
  const name = text(c.req.query("name"), NAME_MAX) || "Untitled file";
  const type =
    text(c.req.header("content-type"), 100) || "application/octet-stream";
  const bytes = await readBody(
    c,
    MAX_ASSET_BYTES,
    `${name} is larger than 10 MB.`,
  );
  if (bytes.byteLength === 0) {
    throw new ServiceError(`${name} is empty.`, "invalid");
  }
  const id = newId("ast");
  await c.env.FILES.put(`assets/${id}`, bytes, {
    httpMetadata: { contentType: type },
  });
  return c.json(
    await insertAsset(c, {
      id,
      name,
      kind: kindFromMime(type),
      mime_type: type,
      size: bytes.byteLength,
      url: `${new URL(c.req.url).origin}/files/${id}`,
      uploaded: 1,
    }),
    201,
  );
});

assets.post("/assets/link", async (c) => {
  const body = await readObject(c);
  const url = text(body.url, 2000);
  if (!isHttpUrl(url)) {
    throw new ServiceError(
      "Enter a full URL starting with https://",
      "invalid",
    );
  }
  const { pathname, hostname, href } = new URL(url);
  let fileName = pathname.split("/").pop() ?? "";
  try {
    fileName = decodeURIComponent(fileName);
  } catch {
    // Keep the raw name when it isn't valid encoding.
  }
  return c.json(
    await insertAsset(c, {
      id: newId("ast"),
      name: (text(body.name, NAME_MAX) || fileName || hostname).slice(
        0,
        NAME_MAX,
      ),
      kind: kindFromUrl(href),
      mime_type: "",
      size: 0,
      url: href,
      uploaded: 0,
    }),
    201,
  );
});

assets.patch("/assets/:id", async (c) => {
  const row = await readAsset(c, c.req.param("id"));
  const name = text((await readObject(c)).name, NAME_MAX);
  if (!name) throw new ServiceError("Give the asset a name.", "invalid");
  await c.env.DB.prepare("UPDATE assets SET name = ? WHERE id = ?")
    .bind(name, row.id)
    .run();
  return c.json(toAsset({ ...row, name }));
});

assets.delete("/assets/:id", async (c) => {
  const row = await readAsset(c, c.req.param("id"));
  if (row.uploaded) await c.env.FILES.delete(`assets/${row.id}`);
  await c.env.DB.prepare("DELETE FROM assets WHERE id = ?").bind(row.id).run();
  return c.body(null, 204);
});
