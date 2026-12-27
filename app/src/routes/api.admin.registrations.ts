import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { adminGuard, json, originAllowed } from "../lib/contest-api.server";

export const Route = createFileRoute("/api/admin/registrations")({
  server: { handlers: {
    GET: async ({ request }) => {
      const denied = await adminGuard(request); if (denied) return denied;
      const { DB } = bindings(); if (!DB) return json({ error: "قاعدة البيانات غير مفعلة" }, 503);
      const url = new URL(request.url); const status = url.searchParams.get("status");
      const result = status && ["new", "under_review", "accepted", "declined"].includes(status)
        ? await DB.prepare("SELECT * FROM registrations WHERE registration_status = ? ORDER BY created_at DESC LIMIT 500").bind(status).all()
        : await DB.prepare("SELECT * FROM registrations ORDER BY created_at DESC LIMIT 500").all();
      const total = await DB.prepare("SELECT COUNT(*) AS total FROM registrations").first<{ total: number }>();
      const levelCounts = await DB.prepare("SELECT level_name_snapshot AS level_name, COUNT(*) AS count FROM registrations GROUP BY level_name_snapshot ORDER BY level_name_snapshot").all();
      return json({ registrations: result.results ?? [], total: total?.total ?? 0, level_counts: levelCounts.results ?? [] });
    },
    PATCH: async ({ request }) => {
      if (!originAllowed(request)) return json({ error: "طلب غير مسموح" }, 403);
      const denied = await adminGuard(request); if (denied) return denied;
      const { DB } = bindings(); if (!DB) return json({ error: "قاعدة البيانات غير مفعلة" }, 503);
      let body: Record<string, unknown>; try { body = await request.json() as Record<string, unknown>; } catch { return json({ error: "بيانات غير صحيحة" }, 400); }
      const id = typeof body.id === "string" ? body.id : "";
      const regStatus = typeof body.registration_status === "string" ? body.registration_status : "";
      const note = typeof body.review_note === "string" ? body.review_note.trim().slice(0, 500) : "";
      if (!id || !["new", "under_review", "accepted", "declined"].includes(regStatus)) return json({ error: "حالة مراجعة الطلب غير صحيحة" }, 400);
      const existing = await DB.prepare("SELECT id FROM registrations WHERE id = ?").bind(id).first<{ id: string }>();
      if (!existing) return json({ error: "الطلب غير موجود" }, 404);
      await DB.prepare("UPDATE registrations SET registration_status = ?, review_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(regStatus, note, id).run();
      return json({ success: true });
    },
  } },
});
