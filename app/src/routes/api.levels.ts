import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../lib/bindings.server";

export const Route = createFileRoute("/api/levels")({
  server: { handlers: {
    GET: async () => {
      const { DB } = bindings();
      if (!DB) return Response.json({ levels: [], configured: false });
      const result = await DB.prepare("SELECT id, name, description, fee_piasters, age_min, age_max FROM competition_levels WHERE active = 1 ORDER BY sort_order, name").all();
      const counters = await DB.prepare("SELECT level_id, last_number FROM registration_counters").all<{level_id:string;last_number:number}>();
      const prefixes: Record<string,string> = {"quran-level-01":"A","quran-level-02":"B","quran-level-03":"C","quran-level-04":"D","quran-level-05":"E","quran-level-06":"F","quran-level-07":"G"};
      const used = new Map((counters.results ?? []).map((row) => [row.level_id, row.last_number]));
      const withPreview = (result.results ?? []).map((level: any) => ({...level, next_reference_code: prefixes[level.id] ? prefixes[level.id] + ((used.get(level.id) ?? 0) + 1) : ""}));
      return Response.json({ levels: withPreview, configured: withPreview.length > 0 });
    },
  } },
});
