import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { basicAuth } from "hono/basic-auth";
import { serveStatic } from "@hono/node-server/serve-static";
import { getDb, ChannelRepository, MethodRepository, SettingsRepository } from "@slackbot/db";
import { METHOD_IDS, METHOD_LABELS } from "@slackbot/shared";
import * as v from "valibot";
import { config } from "./config.js";

const db = getDb(config.dbPath);
const channelRepo = new ChannelRepository(db);
const methodRepo = new MethodRepository(db);
const settingsRepo = new SettingsRepository(db);
methodRepo.seed();

const app = new Hono();

app.use("*", basicAuth({ username: config.adminUsername, password: config.adminPassword }));

// Channels
app.get("/api/channels", (c) => {
  return c.json(channelRepo.list());
});

const upsertChannelSchema = v.object({
  channel_id: v.string(),
  channel_name: v.string(),
  enabled: v.boolean(),
});

app.post("/api/channels", async (c) => {
  const body = await c.req.json();
  const parsed = v.parse(upsertChannelSchema, body);
  const row = channelRepo.upsert(parsed.channel_id, parsed.channel_name, parsed.enabled);
  return c.json(row, 201);
});

const setChannelEnabledSchema = v.object({
  enabled: v.boolean(),
});

app.put("/api/channels/:channel_id/enabled", async (c) => {
  const channelId = c.req.param("channel_id");
  const body = await c.req.json();
  const parsed = v.parse(setChannelEnabledSchema, body);
  const row = channelRepo.setEnabled(channelId, parsed.enabled);
  if (!row) return c.json({ error: "not found" }, 404);
  return c.json(row);
});

app.delete("/api/channels/:channel_id", (c) => {
  const channelId = c.req.param("channel_id");
  channelRepo.delete(channelId);
  return c.body(null, 204);
});

// Methods
app.get("/api/methods", (c) => {
  const rows = methodRepo.list();
  const byId = new Map(rows.map((r) => [r.method_id, r.enabled]));
  return c.json(
    METHOD_IDS.map((id) => ({
      method_id: id,
      label: METHOD_LABELS[id],
      enabled: byId.get(id) ?? true,
    }))
  );
});

const setMethodEnabledSchema = v.object({
  enabled: v.boolean(),
});

app.put("/api/methods/:method_id/enabled", async (c) => {
  const methodId = c.req.param("method_id") as (typeof METHOD_IDS)[number];
  if (!METHOD_IDS.includes(methodId)) {
    return c.json({ error: "unknown method" }, 400);
  }
  const body = await c.req.json();
  const parsed = v.parse(setMethodEnabledSchema, body);
  const row = methodRepo.setEnabled(methodId, parsed.enabled);
  return c.json(row);
});

// Settings
app.get("/api/settings", (c) => {
  return c.json(settingsRepo.list());
});

const setSettingSchema = v.object({
  key: v.string(),
  value: v.string(),
});

app.put("/api/settings", async (c) => {
  const body = await c.req.json();
  const parsed = v.parse(setSettingSchema, body);
  const row = settingsRepo.set(parsed.key, parsed.value);
  return c.json(row);
});

// Serve static SPA in production
if (process.env.NODE_ENV === "production") {
  app.use("/*", serveStatic({ root: "./client/dist" }));
}

const port = config.port;
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Admin server listening on http://127.0.0.1:${info.port}`);
});
