import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { adminGuard, json } from "../lib/contest-api.server";

function csvCell(value: unknown) {
  const raw = String(value ?? "");
  const safe = /^[=+@\-\t\r]/.test(raw) ? "'" + raw : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const Route = createFileRoute("/api/admin/export")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = await adminGuard(request);
        if (denied) return denied;
        const { DB } = bindings();
        if (!DB) return json({ error: "قاعدة البيانات غير مفعلة" }, 503);

        const rows = await DB.prepare(
          "SELECT reference_code, competitor_name, guardian_name, phone, village, age, school_year, level_name_snapshot, fee_piasters, payment_method, payment_status, registration_status, review_note, created_at FROM registrations ORDER BY created_at DESC",
        ).all<Record<string, unknown>>();

        const columns = [
          ["رقم التسجيل", "reference_code"],
          ["اسم المتسابق", "competitor_name"],
          ["اسم المحفظ", "guardian_name"],
          ["رقم هاتف ولي الأمر", "phone"],
          ["رقم هاتف المحفظ", "village"],
          ["العمر", "age"],
          ["الصف الدراسي", "school_year"],
          ["المستوى", "level_name_snapshot"],
          ["الرسوم بالقروش", "fee_piasters"],
          ["طريقة السداد", "payment_method"],
          ["حالة السداد", "payment_status"],
          ["حالة التسجيل", "registration_status"],
          ["ملاحظات اللجنة", "review_note"],
          ["تاريخ التسجيل", "created_at"],
        ] as const;

        // Semicolon delimiter opens as separate columns in spreadsheet apps using Arabic regional settings.
        const delimiter = ";";
        const lines = [
          columns.map(([label]) => csvCell(label)).join(delimiter),
          ...(rows.results ?? []).map((row) =>
            columns.map(([, field]) => csvCell(row[field])).join(delimiter),
          ),
        ];

        return new Response("\uFEFF" + lines.join("\r\n"), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": "attachment; filename=contest-registrations.csv",
            "Cache-Control": "private, no-store",
          },
        });
      },
    },
  },
});
