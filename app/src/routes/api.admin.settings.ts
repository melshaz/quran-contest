import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { adminGuard, json, originAllowed } from "../lib/contest-api.server";

export const Route = createFileRoute("/api/admin/settings")({
  server: { handlers: {
    GET: async ({ request }) => {
      const denied = await adminGuard(request); if (denied) return denied;
      const { DB } = bindings(); if (!DB) return json({ error: "قاعدة البيانات غير مفعلة" }, 503);
      const rows = await DB.prepare("SELECT setting_key, setting_value FROM site_settings").all<{setting_key:string;setting_value:string}>();
      const values = Object.fromEntries((rows.results ?? []).map((row) => [row.setting_key, row.setting_value]));
      return json({ transfer_enabled: values.transfer_enabled === "true", transfer_instructions: values.transfer_instructions ?? "" });
    },
    POST: async ({ request }) => {
      if (!originAllowed(request)) return json({ error: "طلب غير مسموح" }, 403);
      const denied = await adminGuard(request); if (denied) return denied;
      const { DB } = bindings(); if (!DB) return json({ error: "قاعدة البيانات غير مفعلة" }, 503);
      let body: Record<string, unknown>; try { body = await request.json() as Record<string, unknown>; } catch { return json({ error: "بيانات غير صحيحة" }, 400); }
      const instructions = typeof body.transfer_instructions === "string" ? body.transfer_instructions.trim().slice(0, 1200) : "";
      const enabled = body.transfer_enabled === true;
      if (enabled && instructions.length < 10) return json({ error: "أدخل بيانات التحويل المعتمدة قبل تفعيل التحويل الإلكتروني." }, 400);
      await DB.batch([
        DB.prepare("INSERT INTO site_settings (setting_key, setting_value, updated_at) VALUES ('transfer_instructions', ?, CURRENT_TIMESTAMP) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value, updated_at=CURRENT_TIMESTAMP").bind(instructions),
        DB.prepare("INSERT INTO site_settings (setting_key, setting_value, updated_at) VALUES ('transfer_enabled', ?, CURRENT_TIMESTAMP) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value, updated_at=CURRENT_TIMESTAMP").bind(enabled ? "true" : "false"),
      ]);
      return json({ success: true });
    },
  } },
});
