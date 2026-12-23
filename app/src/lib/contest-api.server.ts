import { bindings } from "./bindings.server";

const encoder = new TextEncoder();
const SESSION_SECONDS = 60 * 60 * 12;
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

export function json(data: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(data, { status, headers });
}

export function originAllowed(request: Request) {
  const origin = request.headers.get("origin");
  return origin === new URL(request.url).origin;
}

export function requireDb() {
  const { DB } = bindings();
  if (!DB) throw new Error("قاعدة البيانات غير مفعلة");
  return DB;
}

export async function safeSecretCompare(a: string, b: string) {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  if (left.byteLength !== right.byteLength) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
  return difference === 0;
}

async function hmacKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function bytesToHex(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(value: string) {
  if (!/^[a-f0-9]{64}$/i.test(value)) return new Uint8Array();
  return new Uint8Array(value.match(/.{2}/g)!.map((byte) => Number.parseInt(byte, 16)));
}

export async function createAdminCookie(secret: string) {
  const expiry = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  const signature = bytesToHex(await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(expiry)));
  return `contest_admin=${expiry}.${signature}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`;
}

export async function isAdmin(request: Request) {
  const secret = bindings().CONTEST_ADMIN_SECRET;
  if (!secret) return false;
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)contest_admin=(\d+)\.([a-f0-9]{64})/i);
  if (!match) return false;
  const expiry = Number(match[1]);
  if (!Number.isSafeInteger(expiry) || expiry <= Math.floor(Date.now() / 1000) || expiry > Math.floor(Date.now() / 1000) + SESSION_SECONDS + 60) return false;
  return crypto.subtle.verify("HMAC", await hmacKey(secret), hexToBytes(match[2]), encoder.encode(match[1]));
}

export async function adminGuard(request: Request) {
  if (!(await isAdmin(request))) return json({ error: "يلزم تسجيل دخول اللجنة" }, 401);
  return null;
}

export async function hashIp(ip: string) {
  return bytesToHex(await crypto.subtle.digest("SHA-256", encoder.encode(ip)));
}

export async function validateReceipt(file: File) {
  if (!file || file.size < 1 || file.size > MAX_RECEIPT_BYTES) return false;
  const allowed = new Set(["image/jpeg", "image/png", "application/pdf"]);
  if (!allowed.has(file.type)) return false;
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  return (file.type === "image/jpeg" && isJpeg) || (file.type === "image/png" && isPng) || (file.type === "application/pdf" && isPdf);
}

export function referenceCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const random = crypto.getRandomValues(new Uint8Array(8));
  return `QK-${Array.from(random, (n) => alphabet[n % alphabet.length]).join("")}`;
}
