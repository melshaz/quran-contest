import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";

export const Route = createFileRoute("/api/levels")({
  server: { handlers: {
    GET: async () => {
      const { DB } = bindings();
      if (!DB) return Response.json({ levels: [], configured: false });
      const result = await DB.prepare("SELECT id, name, description, fee_piasters, age_min, age_max FROM competition_levels WHERE active = 1 ORDER BY sort_order, name").all();
      return Response.json({ levels: result.results ?? [], configured: (result.results?.length ?? 0) > 0 });
    },
  } },
});
