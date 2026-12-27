import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { adminGuard, json } from "../lib/contest-api.server";

export const Route = createFileRoute("/api/admin/receipt")({
  server: { handlers: {
    GET: async ({ request }) => {
      const denied = await adminGuard(request); if (denied) return denied;
      const { DB, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = bindings();
      if (!DB || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return json({ error: "التخزين غير متاح" }, 503);
      const id = new URL(request.url).searchParams.get("id") ?? "";
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "طلب غير صحيح" }, 400);
      const kind = new URL(request.url).searchParams.get("kind") === "cash" ? "cash" : "transfer";
      const row = kind === "cash"
        ? await DB.prepare("SELECT cash_receipt_key AS receipt_key FROM registrations WHERE id = ?").bind(id).first<{receipt_key:string|null}>()
        : await DB.prepare("SELECT receipt_key FROM registrations WHERE id = ?").bind(id).first<{receipt_key:string|null}>();
      if (!row?.receipt_key) return json({ error: "لا توجد صورة استمارة لهذا الطلب" }, 404);
      const path = row.receipt_key.split("/").map(encodeURIComponent).join("/");
      const endpoint = `${SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/authenticated/contest-receipts/${path}`;
      const object = await fetch(endpoint, { headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` } });
      if (!object.ok) return json({ error: "الإيصال غير موجود أو تعذر استرجاعه" }, object.status === 404 ? 404 : 502);
      return new Response(await object.arrayBuffer(), { headers: { "Content-Type": object.headers.get("Content-Type") ?? "application/octet-stream", "Cache-Control": "private, no-store", "Content-Disposition": "inline" } });
    },
  } },
});
