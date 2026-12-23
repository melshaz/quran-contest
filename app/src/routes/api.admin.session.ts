import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";
import { createAdminCookie, hashIp, json, originAllowed, isAdmin, safeSecretCompare } from "../lib/contest-api.server";

export const Route = createFileRoute("/api/admin/session")({
  server: { handlers: {
    GET: async ({ request }) => json({ authenticated: await isAdmin(request), configured: Boolean(bindings().CONTEST_ADMIN_SECRET) }),
    POST: async ({ request }) => {
      if (!originAllowed(request)) return json({ error: "طلب غير مسموح" }, 403);
      const { DB } = bindings();
      const ipHash = await hashIp(request.headers.get("cf-connecting-ip") ?? "unknown");
      if (DB) {
        await DB.prepare("DELETE FROM admin_login_limits WHERE created_at < datetime('now', '-1 day')").run();
        const attempts = await DB.prepare("SELECT COUNT(*) AS total FROM admin_login_limits WHERE ip_hash = ? AND created_at >= datetime('now', '-15 minutes')").bind(ipHash).first<{ total: number }>();
        if ((attempts?.total ?? 0) >= 10) return json({ error: "محاولات كثيرة. حاول بعد قليل." }, 429);
        await DB.prepare("INSERT INTO admin_login_limits (ip_hash) VALUES (?)").bind(ipHash).run();
      }
      const secret = bindings().CONTEST_ADMIN_SECRET;
      if (!secret) return json({ error: "لم يتم إعداد مفتاح دخول اللجنة بعد. أضفه في إعدادات أسرار الموقع." }, 503);
      let body: { secret?: unknown };
      try { body = await request.json() as { secret?: unknown }; } catch { return json({ error: "بيانات الدخول غير صحيحة" }, 400); }
      if (typeof body.secret !== "string" || body.secret.length > 256 || !(await safeSecretCompare(body.secret, secret))) return json({ error: "مفتاح الدخول غير صحيح" }, 401);
      return json({ success: true }, 200, { "Set-Cookie": await createAdminCookie(secret) });
    },
    DELETE: async ({ request }) => {
      if (!originAllowed(request)) return json({ error: "طلب غير مسموح" }, 403);
      return json({ success: true }, 200, { "Set-Cookie": "contest_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });
    },
  } },
});
