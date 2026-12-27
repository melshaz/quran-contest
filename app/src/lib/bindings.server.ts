// Server-only access to Cloudflare bindings and Supabase Storage secrets.
import { env } from "cloudflare:workers";
import type { D1Database } from "@cloudflare/workers-types";

type AppEnv = {
  DB?: D1Database;
  CONTEST_ADMIN_SECRET?: string;
  PAYMENT_SETTINGS_CLEAR_SECRET?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  HF_ENV?: string;
  APP_SLUG?: string;
};

export function bindings(): AppEnv {
  return env as unknown as AppEnv;
}
