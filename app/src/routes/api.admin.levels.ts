import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { adminGuard, json, originAllowed } from "../lib/contest-api.server";

export const Route = createFileRoute("/api/admin/levels")({
  server: { handlers: {
    GET: async ({ request }) => {
      const denied = await adminGuard(request); if (denied) return denied;
      const { DB } = bindings(); if (!DB) return json({ error: "قاعدة البيانات غير مفعلة" }, 503);
      const result = await DB.prepare("SELECT * FROM competition_levels ORDER BY sort_order, created_at").all();
      return json({ levels: result.results ?? [] });
    },
    POST: async ({ request }) => {
      if (!originAllowed(request)) return json({ error: "طلب غير مسموح" }, 403);
      const denied = await adminGuard(request); if (denied) return denied;
      const { DB } = bindings(); if (!DB) return json({ error: "قاعدة البيانات غير مفعلة" }, 503);
      let body: Record<string, unknown>; try { body = await request.json() as Record<string, unknown>; } catch { return json({ error: "بيانات غير صحيحة" }, 400); }
      const id = typeof body.id === "string" && body.id.length < 40 ? body.id : crypto.randomUUID();
      const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
      const description = typeof body.description === "string" ? body.description.trim().slice(0, 300) : "";
      const fee = Number(body.fee_piasters);
      const ageMin = body.age_min === "" || body.age_min == null ? null : Number(body.age_min);
      const ageMax = body.age_max === "" || body.age_max == null ? null : Number(body.age_max);
      const active = body.active === false ? 0 : 1;
      const order = Number.isInteger(Number(body.sort_order)) ? Number(body.sort_order) : 0;
      if (name.length < 2 || !Number.isSafeInteger(fee) || fee < 0 || fee > 100000000 || (ageMin !== null && (!Number.isInteger(ageMin) || ageMin < 1 || ageMin > 30)) || (ageMax !== null && (!Number.isInteger(ageMax) || ageMax < 1 || ageMax > 30)) || (ageMin !== null && ageMax !== null && ageMin > ageMax)) return json({ error: "تحقق من اسم المستوى والرسوم وحدود العمر" }, 400);
      await DB.prepare(`INSERT INTO competition_levels (id, name, description, fee_piasters, age_min, age_max, active, sort_order, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET name=excluded.name, description=excluded.description, fee_piasters=excluded.fee_piasters, age_min=excluded.age_min, age_max=excluded.age_max, active=excluded.active, sort_order=excluded.sort_order, updated_at=CURRENT_TIMESTAMP`)
        .bind(id, name, description, fee, ageMin, ageMax, active, order).run();
      return json({ success: true, id });
    },
  } },
});
