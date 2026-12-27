import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { json } from "../lib/contest-api.server";

function normalizeDigits(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(digit) % 10));
}
function normalizePhone(value: string) {
  let phone = normalizeDigits(value).replace(/\D/g, "");
  if (phone.startsWith("0020")) phone = phone.slice(4);
  else if (phone.startsWith("20") && phone.length === 12) phone = phone.slice(2);
  if (phone.length === 10 && /^[125][0-9]{9}$/.test(phone)) phone = "0" + phone;
  return phone;
}

export const Route = createFileRoute("/api/registration-status")({
  server: { handlers: {
    GET: async ({ request }) => {
      const { DB, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = bindings();
      if (!DB) return json({ error: "خدمة المتابعة غير متاحة حاليًا" }, 503);
      const url = new URL(request.url);
      const code = (url.searchParams.get("reference_code") ?? "").trim().toUpperCase();
      const phone = normalizePhone(url.searchParams.get("phone") ?? "");
      if (!/^[A-G][1-9][0-9]*$/.test(code) || !/^01[0125][0-9]{8}$/.test(phone)) return json({ error: "أدخل رقم التسجيل ورقم هاتف ولي الأمر بصورة صحيحة." }, 400);
      const row = await DB.prepare("SELECT id, reference_code, receipt_key FROM registrations WHERE reference_code = ? AND phone = ?").bind(code, phone).first<{id:string;reference_code:string;receipt_key:string|null}>();
      if (!row) return json({ error: "لم نعثر على تسجيل مطابق. تحقق من رقم التسجيل ورقم الهاتف." }, 404);
      if (url.searchParams.get("view") === "receipt") {
        if (!row.receipt_key) return json({ error: "لم تُرفع صورة الاستمارة لهذا الطلب بعد." }, 404);
        if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return json({ error: "خدمة عرض الاستمارة غير متاحة حاليًا" }, 503);
        const path = row.receipt_key.split("/").map(encodeURIComponent).join("/");
        const object = await fetch(`${SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/authenticated/contest-receipts/${path}`, { headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` } });
        if (!object.ok) return json({ error: "تعذر استرجاع صورة الاستمارة." }, object.status === 404 ? 404 : 502);
        return new Response(await object.arrayBuffer(), { headers: { "Content-Type": object.headers.get("Content-Type") ?? "application/octet-stream", "Cache-Control": "private, no-store", "Content-Disposition": "inline" } });
      }
      const receiptUrl = row.receipt_key ? `/api/registration-status?reference_code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}&view=receipt` : undefined;
      return json({ success: true, reference_code: row.reference_code, registration_found: true, receipt_uploaded: Boolean(row.receipt_key), receipt_url: receiptUrl, message: row.receipt_key ? "تم استلام بيانات التسجيل وصورة الاستمارة." : "تم استلام بيانات التسجيل، ولم تُرفع صورة الاستمارة بعد." });
    },
  } },
});
