import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { adminGuard, json } from "../lib/contest-api.server";

function csvCell(value: unknown) { const raw = String(value ?? ""); const safe = /^[=+@\-\t\r]/.test(raw) ? "'" + raw : raw; return `"${safe.replace(/"/g, '""')}"`; }
export const Route = createFileRoute("/api/admin/export")({
  server: { handlers: {
    GET: async ({ request }) => {
      const denied = await adminGuard(request); if (denied) return denied;
      const { DB } = bindings(); if (!DB) return json({ error: "قاعدة البيانات غير مفعلة" }, 503);
      const rows = await DB.prepare("SELECT reference_code, competitor_name, guardian_name, phone, village, age, school_year, level_name_snapshot, fee_piasters, payment_method, payment_status, registration_status, review_note, created_at FROM registrations ORDER BY created_at DESC").all<Record<string, unknown>>();
      const fields = ["reference_code", "competitor_name", "guardian_name", "phone", "village", "age", "school_year", "level_name_snapshot", "fee_piasters", "payment_method", "payment_status", "registration_status", "review_note", "created_at"];
      const lines = [fields.join(","), ...(rows.results ?? []).map((row) => fields.map((field) => csvCell(row[field])).join(","))];
      return new Response("\uFEFF" + lines.join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=contest-registrations.csv", "Cache-Control": "private, no-store" } });
    },
  } },
});
