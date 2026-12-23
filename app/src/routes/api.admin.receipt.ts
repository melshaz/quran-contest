import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { adminGuard, json } from "../lib/contest-api.server";

export const Route = createFileRoute("/api/admin/receipt")({
  server: { handlers: {
    GET: async ({ request }) => {
      const denied = await adminGuard(request); if (denied) return denied;
      const { DB, STORAGE } = bindings(); if (!DB || !STORAGE) return json({ error: "التخزين غير متاح" }, 503);
      const id = new URL(request.url).searchParams.get("id") ?? "";
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "طلب غير صحيح" }, 400);
      const row = await DB.prepare("SELECT receipt_key FROM registrations WHERE id = ?").bind(id).first<{receipt_key:string|null}>();
      if (!row?.receipt_key) return json({ error: "لا يوجد إيصال لهذا الطلب" }, 404);
      const object = await STORAGE.get(row.receipt_key); if (!object) return json({ error: "الإيصال غير موجود" }, 404);
      return new Response(await object.arrayBuffer(), { headers: { "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream", "Cache-Control": "private, no-store", "Content-Disposition": "inline" } });
    },
  } },
});
