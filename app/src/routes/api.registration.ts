import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { hashIp, json, originAllowed, validateReceipt } from "../lib/contest-api.server";

async function uploadReceipt(key: string, file: File, url: string, secret: string) {
  const endpoint = `${url.replace(/\/+$/, "")}/storage/v1/object/contest-receipts/${key.split("/").map(encodeURIComponent).join("/")}`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { apikey: secret, Authorization: `Bearer ${secret}`, "Content-Type": file.type, "x-upsert": "false" },
    body: await file.arrayBuffer(),
  });
  if (!response.ok) throw new Error("تعذر رفع الإيصال إلى مساحة التخزين");
}

async function deleteReceipt(key: string, url: string, secret: string) {
  const endpoint = `${url.replace(/\/+$/, "")}/storage/v1/object/contest-receipts/${key.split("/").map(encodeURIComponent).join("/")}`;
  await fetch(endpoint, { method: "DELETE", headers: { apikey: secret, Authorization: `Bearer ${secret}` } });
}

export const Route = createFileRoute("/api/registration")({
  server: { handlers: {
    POST: async ({ request }) => {
      if (!originAllowed(request)) return json({ error: "طلب غير مسموح" }, 403);
      const { DB, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = bindings();
      if (!DB || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return json({ error: "خدمة التسجيل ورفع الاستمارة غير متاحة حاليًا. يرجى مراجعة إدارة المسابقة." }, 503);
      const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
      const ipHash = await hashIp(ip);
      await DB.prepare("DELETE FROM registration_limits WHERE created_at < datetime('now', '-1 day')").run();
      const recent = await DB.prepare("SELECT COUNT(*) AS total FROM registration_limits WHERE ip_hash = ? AND created_at >= datetime('now', '-1 hour')").bind(ipHash).first<{ total: number }>();
      if ((recent?.total ?? 0) >= 5) return json({ error: "تم تجاوز عدد المحاولات المسموح به. حاول لاحقًا." }, 429);
      await DB.prepare("INSERT INTO registration_limits (ip_hash) VALUES (?)").bind(ipHash).run();

      let form: FormData;
      try { form = await request.formData(); } catch { return json({ error: "تعذر قراءة بيانات الطلب" }, 400); }
      const value = (key: string) => String(form.get(key) ?? "").trim();
      const competitor = value("competitor_name");
      const guardian = value("guardian_name");
      const phone = value("phone").replace(/[\s-]/g, "");
      const memorizerPhone = value("village").replace(/[\\s-]/g, "");
      const levelId = value("level_id");
      const payment = "cash";
      const graduateText = value("is_azhar_graduate");
      const isAzharGraduate = graduateText === "yes";
      const ageText = value("age");
      const schoolYear = value("school_year").slice(0, 80);
      const receipt = form.get("receipt");
      if (!(receipt instanceof File) || !(await validateReceipt(receipt))) return json({ error: "يجب إرفاق صورة الاستمارة بصيغة JPG أو PNG أو PDF وبحجم لا يتجاوز 5 ميجابايت." }, 400);
      if (competitor.length < 3 || competitor.length > 100 || guardian.length < 3 || guardian.length > 100 || !/^01[0125][0-9]{8}$/.test(memorizerPhone) || !/^01[0125][0-9]{8}$/.test(phone) || !levelId || !["yes", "no"].includes(graduateText)) {
        return json({ error: "يرجى مراجعة البيانات المطلوبة والتأكد من صحة رقم الهاتف المصري." }, 400);
      }
      const age = ageText ? Number(ageText) : null;
      if (age === null || !Number.isInteger(age) || age < 4 || age > 100) return json({ error: "يرجى إدخال العمر بصورة صحيحة." }, 400);
      if (age > 18 && isAzharGraduate) return json({ error: "لا يُقبل من تجاوز 18 سنة إذا كان من خريجي الأزهر الشريف." }, 400);

      const level = await DB.prepare("SELECT id, name, fee_piasters, age_min, age_max FROM competition_levels WHERE id = ? AND active = 1").bind(levelId).first<{id:string;name:string;fee_piasters:number;age_min:number|null;age_max:number|null}>();
      if (!level) return json({ error: "المستوى المختار غير متاح. حدّث الصفحة وحاول مرة أخرى." }, 400);
      if (age !== null && ((level.age_min !== null && age < level.age_min) || (level.age_max !== null && age > level.age_max))) return json({ error: "العمر لا يتوافق مع المستوى المختار" }, 400);

      const levelPrefixes: Record<string, string> = {
        "quran-level-01": "A",
        "quran-level-02": "B",
        "quran-level-03": "C",
        "quran-level-04": "D",
        "quran-level-05": "E",
        "quran-level-06": "F",
        "quran-level-07": "G",
      };
      const prefix = levelPrefixes[level.id];
      if (!prefix) return json({ error: "تعذر تحديد رمز المستوى المختار." }, 400);
      const sequence = await DB.prepare(
        "INSERT INTO registration_counters (level_id, last_number) VALUES (?, 1) ON CONFLICT(level_id) DO UPDATE SET last_number = last_number + 1 RETURNING last_number"
      ).bind(level.id).first<{ last_number: number }>();
      if (!sequence) return json({ error: "تعذر إنشاء رقم التسجيل. حاول مرة أخرى." }, 500);
      const id = crypto.randomUUID();
      const receiptKey = `registration-forms/${id}-${crypto.randomUUID()}`;
      try { await uploadReceipt(receiptKey, receipt, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY); }
      catch { return json({ error: "تعذر رفع صورة الاستمارة. تحقق من الملف وحاول مرة أخرى." }, 502); }
      const code = `${prefix}${sequence.last_number}`;
      const paymentStatus = "cash_due";
      try {
        await DB.prepare(`INSERT INTO registrations (id, reference_code, competitor_name, guardian_name, phone, village, age, school_year, level_id, level_name_snapshot, fee_piasters, payment_method, receipt_key, payment_status, is_azhar_graduate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(id, code, competitor, guardian, phone, memorizerPhone, age, schoolYear, level.id, level.name, 0, payment, receiptKey, paymentStatus, isAzharGraduate ? 1 : 0).run();
      } catch {
        await deleteReceipt(receiptKey, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
        return json({ error: "تعذر حفظ الطلب. يرجى المحاولة مرة أخرى." }, 500);
      }
      return json({ success: true, reference_code: code, payment_status: paymentStatus, message: "تم استلام طلب التسجيل وصورة الاستمارة بنجاح. سيتم مراجعته من لجنة المسابقة." }, 201);
    },
  } },
});
