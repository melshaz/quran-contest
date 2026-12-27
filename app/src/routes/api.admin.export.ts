import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { adminGuard, json } from "../lib/contest-api.server";

function xmlEscape(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function xmlCell(value: unknown, styleId?: string) {
  const style = styleId ? ` ss:StyleID="${styleId}"` : "";
  return `<Cell${style}><Data ss:Type="String">${xmlEscape(value)}</Data></Cell>`;
}

function safeSheetName(value: string, index: number) {
  const cleaned = value.replace(/[\\/?*\[\]:]/g, " ").trim().slice(0, 31);
  return cleaned || `المستوى ${index + 1}`;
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
          "SELECT reference_code, competitor_name, guardian_name, phone, village, age, school_year, level_name_snapshot, fee_piasters, payment_method, payment_status, registration_status, review_note, created_at FROM registrations ORDER BY level_name_snapshot ASC, created_at ASC, reference_code ASC",
        ).all<Record<string, unknown>>();

        const columns = [
          ["رقم التسجيل", "reference_code"],
          ["اسم المتسابق", "competitor_name"],
          ["اسم المحفظ", "guardian_name"],
          ["رقم هاتف ولي الأمر", "phone"],
          ["البيان الإضافي المسجل سابقًا", "village"],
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

        const grouped = new Map<string, Record<string, unknown>[]>();
        for (const row of rows.results ?? []) {
          const level = String(row.level_name_snapshot ?? "مستوى غير محدد");
          const group = grouped.get(level) ?? [];
          group.push(row);
          grouped.set(level, group);
        }

        const worksheets = [...grouped.entries()].map(([level, levelRows], index) => {
          const sheetName = safeSheetName(level, index);
          const header = `<Row>${columns.map(([label]) => xmlCell(label, "Header")).join("")}</Row>`;
          const data = levelRows.map((row) =>
            `<Row>${columns.map(([, field]) => xmlCell(row[field])).join("")}</Row>`,
          ).join("");
          return `<Worksheet ss:Name="${xmlEscape(sheetName)}"><Table><Row>${xmlCell(level, "Title")}</Row><Row>${xmlCell("عدد التسجيلات: " + levelRows.length, "Subtitle")}</Row>${header}${data}</Table></Worksheet>`;
        });

        const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Styles>
<Style ss:ID="Header"><Font ss:Bold="1"/><Interior ss:Color="LightGreen" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center"/></Style>
<Style ss:ID="Title"><Font ss:Bold="1" ss:Size="14"/></Style>
<Style ss:ID="Subtitle"><Font ss:Italic="1"/></Style>
</Styles>
${worksheets.join("")}
</Workbook>`;

        return new Response("\uFEFF" + workbook, {
          headers: {
            "Content-Type": "application/vnd.ms-excel; charset=utf-8",
            "Content-Disposition": 'attachment; filename="contest-registrations-by-level.xml"',
            "Cache-Control": "private, no-store",
          },
        });
      },
    },
  },
});
