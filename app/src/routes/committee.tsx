import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

type Level = { id: string; name: string; description: string; fee_piasters: number; age_min: number | null; age_max: number | null; active: number };
type Registration = { id: string; reference_code: string; competitor_name: string; guardian_name: string; phone: string; village: string; age: number | null; is_azhar_graduate: number; level_name_snapshot: string; fee_piasters: number; payment_method: string; payment_status: string; registration_status: string; review_note: string; receipt_key: string | null; cash_receipt_key: string | null; created_at: string };
const money = (v: number) => new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP" }).format(v / 100);

export const Route = createFileRoute("/committee")({ component: Committee });

function Committee() {
  const [configured, setConfigured] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [levels, setLevels] = useState<Level[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [tab, setTab] = useState<"registrations" | "levels" | "settings">("registrations");
  const [transferEnabled, setTransferEnabled] = useState(false);
  const [transferInstructions, setTransferInstructions] = useState("");
  const [clearPassword, setClearPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [levelName, setLevelName] = useState("");
  const [levelDescription, setLevelDescription] = useState("");
  const [fee, setFee] = useState("");
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");

  async function refresh() {
    const [session, levelData, registrationData, settingsData] = await Promise.all([
      fetch("/api/admin/session").then((r) => r.json()),
      fetch("/api/admin/levels").then((r) => r.json()),
      fetch("/api/admin/registrations").then((r) => r.json()),
      fetch("/api/admin/settings").then((r) => r.json()),
    ]);
    setConfigured(Boolean(session.configured));
    setAuthenticated(Boolean(session.authenticated));
    if (session.authenticated) { setLevels(levelData.levels ?? []); setRegistrations(registrationData.registrations ?? []); setTransferEnabled(Boolean(settingsData.transfer_enabled)); setTransferInstructions(settingsData.transfer_instructions ?? ""); }
  }
  useEffect(() => { void refresh().catch(() => setError("تعذر الاتصال بالخادم.")); }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "تعذر تسجيل الدخول");
      setSecret(""); await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر تسجيل الدخول"); }
    finally { setBusy(false); }
  }

  async function addLevel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/admin/levels", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: levelName, description: levelDescription, fee_piasters: Math.round(Number(fee) * 100), age_min: ageMin, age_max: ageMax, active: true }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "تعذر حفظ المستوى");
      setLevelName(""); setLevelDescription(""); setFee(""); setAgeMin(""); setAgeMax(""); await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر حفظ المستوى"); }
    finally { setBusy(false); }
  }

  async function updateRegistration(row: Registration, registration_status: string, payment_status: string) {
    setError("");
    const response = await fetch("/api/admin/registrations", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id, registration_status, payment_status, review_note: row.review_note }) });
    const result = await response.json(); if (!response.ok) { setError(result.error ?? "تعذر تحديث الطلب"); return; }
    await refresh();
  }

  async function clearTransferSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "clear_transfer_settings", clear_password: clearPassword }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "تعذر تفريغ البيانات");
      setClearPassword(""); await refresh(); setError("تم تفريغ بيانات التحويل وإيقاف التحويل الإلكتروني.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر تفريغ البيانات"); }
    finally { setBusy(false); }
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transfer_enabled: transferEnabled, transfer_instructions: transferInstructions }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "تعذر حفظ الإعدادات");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر حفظ الإعدادات"); }
    finally { setBusy(false); }
  }

  async function logout() { await fetch("/api/admin/session", { method: "DELETE" }); setAuthenticated(false); }

  if (!authenticated) return <main className="committee-page" dir="rtl"><header className="committee-header"><Link to="/">العودة للمسابقة</Link><span>بوابة إدارة المسابقة</span></header><section className="committee-login"><span className="committee-seal">۞</span><p className="section-kicker">إدارة الجمعية</p><h1>دخول اللجنة</h1><p>هذه الصفحة مخصصة لأعضاء اللجنة المخولين بمراجعة طلبات التسجيل والسداد.</p>{!configured && <div className="setup-warning">لم يتم إعداد مفتاح دخول اللجنة بعد. أضف السر <code>CONTEST_ADMIN_SECRET</code> من إعدادات أسرار الموقع، ثم أعد تحميل الصفحة.</div>}<form onSubmit={login}><label>مفتاح دخول اللجنة<input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} required autoComplete="current-password" /></label>{error && <p className="form-error">{error}</p>}<button disabled={busy || !configured}>{busy ? "جارٍ التحقق..." : "دخول آمن"}</button></form></section></main>;

  return <main className="committee-page" dir="rtl"><header className="committee-header"><Link to="/">العودة للمسابقة</Link><span>لوحة إدارة مسابقة القرآن الكريم</span><button onClick={logout}>تسجيل الخروج</button></header><section className="committee-dashboard"><div className="dashboard-heading"><div><p className="section-kicker">إدارة المسابقة</p><h1>مرحبًا باللجنة.</h1><p>إدارة المستويات ومراجعة طلبات المتسابقين والسداد.</p></div><a className="export-link" href="/api/admin/export">تصدير كشف التسجيلات ↓</a></div><div className="dashboard-tabs"><button className={tab === "registrations" ? "active" : ""} onClick={() => setTab("registrations")}>طلبات التسجيل ({registrations.length})</button><button className={tab === "levels" ? "active" : ""} onClick={() => setTab("levels")}>مستويات المسابقة ({levels.length})</button><button className={tab === "settings" ? "active" : ""} onClick={() => setTab("settings")}>إعدادات السداد</button></div>{error && <p className="form-error">{error}</p>}
  {tab === "settings" ? <section className="admin-settings"><h2>تفريغ بيانات التحويل</h2><p>يمكنك حذف بيانات التحويل المحفوظة وإيقاف التحويل الإلكتروني. يتطلب هذا الإجراء كلمة مرور مستقلة.</p><form onSubmit={clearTransferSettings}><label>كلمة مرور تفريغ البيانات<input type="password" value={clearPassword} onChange={(e) => setClearPassword(e.target.value)} required autoComplete="off" /></label><button type="submit" disabled={busy || !clearPassword}>تفريغ بيانات التحويل</button></form></section> : tab === "levels" ? <div className="admin-levels"><form onSubmit={addLevel}><h2>إضافة مستوى جديد</h2><label>اسم المستوى<input value={levelName} onChange={(e) => setLevelName(e.target.value)} required /></label><label>وصف مختصر<input value={levelDescription} onChange={(e) => setLevelDescription(e.target.value)} /></label><button disabled={busy}>حفظ المستوى</button></form><div className="admin-level-list"><h2>المستويات الحالية</h2>{levels.length === 0 ? <p>لم تتم إضافة مستويات بعد.</p> : levels.map((level) => <div key={level.id}><span><b>{level.name}</b><small>{level.description}</small></span><button onClick={async () => { await fetch("/api/admin/levels", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...level, active: !level.active }) }); await refresh(); }}>{level.active ? "إيقاف" : "تفعيل"}</button></div>)}</div></div> : <div className="registration-list">{registrations.length === 0 ? <div className="levels-empty">لا توجد طلبات تسجيل حتى الآن.</div> : registrations.map((row) => <article key={row.id} className="registration-record"><div className="record-top"><b dir="ltr">{row.reference_code}</b><time>{new Date(row.created_at + (row.created_at.endsWith("Z") ? "" : "Z")).toLocaleString("ar-EG")}</time></div><h3>{row.competitor_name}</h3><p>{row.guardian_name} · {row.phone} · {row.village}</p><div className="record-meta"><span>{row.level_name_snapshot}</span><b>{money(row.fee_piasters)}</b><span>العمر: {row.age ?? "—"}</span><span>{row.age !== null && row.age > 18 ? (row.is_azhar_graduate ? "خريج أزهر" : "غير خريج أزهر") : "ضمن السن المعتاد"}</span><span>الطلب: {row.registration_status}</span></div>{row.receipt_key && <a className="receipt-link" href={`/api/admin/receipt?id=${row.id}`} target="_blank" rel="noreferrer">عرض إيصال التحويل ↗</a>}{row.cash_receipt_key && <a className="receipt-link" href={`/api/admin/receipt?id=${row.id}&kind=cash`} target="_blank" rel="noreferrer">عرض صورة الاستمارة ↗</a>}<label className="record-note-editor">ملاحظة اللجنة<textarea aria-label="ملاحظة اللجنة" defaultValue={row.review_note} maxLength={500} onBlur={(e) => { if (e.target.value !== row.review_note) void fetch("/api/admin/registrations", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id, registration_status: row.registration_status, payment_status: row.payment_status, review_note: e.target.value }) }).then(() => refresh()); }} /></label><div className="record-actions"><select aria-label="حالة الطلب" value={row.registration_status} onChange={(e) => void updateRegistration(row, e.target.value, row.payment_status)}><option value="new">طلب جديد</option><option value="under_review">قيد المراجعة</option><option value="accepted">مقبول</option><option value="declined">غير مقبول</option></select><select aria-label="حالة السداد" value={row.payment_status} onChange={(e) => void updateRegistration(row, row.registration_status, e.target.value)}><option value="pending">بانتظار مراجعة التحويل</option><option value="verified">تم اعتماد التحويل</option><option value="rejected">إيصال مرفوض</option><option value="cash_due">بانتظار السداد النقدي</option><option value="cash_received">تم استلام النقدية</option></select></div>{row.review_note && <p className="record-note">ملاحظة: {row.review_note}</p>}</article>)}</div>}</section></main>;
}
