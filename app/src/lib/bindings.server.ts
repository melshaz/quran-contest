// Server-only access to the website's Cloudflare bindings.
import { env } from "cloudflare:workers";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

type AppEnv = {
  DB?: D1Database;
  STORAGE?: R2Bucket;
  CONTEST_ADMIN_SECRET?: string;
  HF_ENV?: string;
  APP_SLUG?: string;
};

export function bindings(): AppEnv {
  return env as unknown as AppEnv;
}
