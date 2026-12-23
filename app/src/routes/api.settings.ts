import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";

export const Route = createFileRoute("/api/settings")({
  server: { handlers: {
    GET: async () => {
      const { DB } = bindings();
      if (!DB) return Response.json({ transfer_enabled: false, transfer_instructions: "" });
      const rows = await DB.prepare("SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN ('transfer_enabled', 'transfer_instructions')").all<{setting_key:string;setting_value:string}>();
      const values = Object.fromEntries((rows.results ?? []).map((row) => [row.setting_key, row.setting_value]));
      const enabled = values.transfer_enabled === "true" && (values.transfer_instructions ?? "").trim().length >= 10;
      return Response.json({ transfer_enabled: enabled, transfer_instructions: enabled ? values.transfer_instructions : "" });
    },
  } },
});
