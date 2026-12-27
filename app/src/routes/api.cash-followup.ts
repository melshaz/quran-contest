import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { json, originAllowed, validateReceipt } from "../lib/contest-api.server";

function normalizeDigits(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(digit) % 10));
}

function normalizeEgyptianPhone(value: string) {
  let phone = normalizeDigits(value).replace(/\\D/g, "");
  if (phone.startsWith("0020")) phone = phone.slice(4);
  else if (phone.startsWith("20") && phone.length === 12) phone = phone.slice(2);
  if (phone.length === 10 && /^[125][0-9]{9}$/.test(phone)) phone = "0" + phone;
  return phone;
}

async function upload(key: string, file: File, url: string, secret: string) {
  const path = key.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(`${url.replace(/\/+$/, "")}/storage/v1/object/contest-receipts/${path}`, {
    method: "POST",
    headers: { apikey: secret, Authorization: `Bearer ${secret}`, "Content-Type": file.type, "x-upsert": "false" },
    body: await file.arrayBuffer(),
  });
  if (!response.ok) throw new Error("تعذر رفع المستند");
}

export const Route = createFileRoute("/api/cash-followup")({
  server: { handlers: {
    POST: async ({ request }) => {
      if (!originAllowed(request)) return json({ error: "طلب غير مسموح" }, 403);
      const { DB, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = bindings();
      if (!DB || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return json({ error: "الخدمة غير متاحة حاليًا" }, 503);
      let form: FormData;
      try { form = await request.formData(); } catch { return json({ error: "بيانات غير صحيحة" }, 400); }
      const code = String(form.get("reference_code") ?? "").trim().toUpperCase();
      const phone = String(form.get("phone") ?? "").replace(/[\s-]/g, "");
      const file = form.get("receipt");
      if (!/^(?:[A-G][1-9][0-9]*|QK-[A-HJ-NP-Z2-9]{8})$/.test(code) || !/^01[0125][0-9]{8}$/.test(phone)) return json({ error: "أدخل رقم الطلب ورقم الهاتف المسجل بصورة صحيحة." }, 400);
      if (!(file instanceof File) || !(await validateReceipt(file))) return json({ error: "أرفق مستندًا بصيغة JPG أو PNG أو PDF وبحجم لا يتجاوز 5 ميجابايت." }, 400);
      const row = await DB.prepare("SELECT id, payment_method, payment_status, cash_receipt_key FROM registrations WHERE reference_code = ? AND phone = ?").bind(code, phone).first<{id:string;payment_method:string;payment_status:string;cash_receipt_key:string|null}>();
      if (!row) return json({ error: "لم نعثر على طلب مطابق. تحقق من رقم الطلب والهاتف." }, 404);
      
      if (row.payment_status === "cash_received") return json({ error: "تم اعتماد استلام الرسوم لهذا الطلب بالفعل." }, 409);
      const key = `cash-receipts/${row.id}-${crypto.randomUUID()}`;
      try { await upload(key, file, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY); }
      catch { return json({ error: "تعذر حفظ المستند. حاول مرة أخرى." }, 502); }
      const previous = row.cash_receipt_key;
      await DB.prepare("UPDATE registrations SET cash_receipt_key = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(key, row.id).run();
      if (previous) {
        const oldPath = previous.split("/").map(encodeURIComponent).join("/");
        await fetch(`${SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/contest-receipts/${oldPath}`, { method: "DELETE", headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` } });
      }
      return json({ success: true, message: "تم استلام مستند السداد النقدي، وهو الآن بانتظار مراجعة اللجنة." });
    },
  } },
});
