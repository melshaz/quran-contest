import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

type Level = { id: string; name: string; description: string; fee_piasters: number; age_min: number | null; age_max: number | null; active: number };
type Registration = { id: string; reference_code: string; competitor_name: string; guardian_name: string; phone: string; village: string; age: number | null; is_azhar_graduate: number; level_name_snapshot: string; fee_piasters: number; payment_method: string; payment_status: string; registration_status: string; review_note: string; receipt_key: string | null; cash_receipt_key: string | null; created_at: string };

export const Route = createFileRoute("/committee")({ component: Committee });

function Committee() {
  const [configured, setConfigured] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [levels, setLevels] = useState<Level[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [totalRegistrations, setTotalRegistrations] = useState(0);
  const [levelCounts, setLevelCounts] = useState<{ level_name: string; count: number }[]>([]);
  const [tab, setTab] = useState<"registrations" | "levels">("registrations");
  const [busy, setBusy] = useState(false);
  const [levelName, setLevelName] = useState("");
  const [levelDescription, setLevelDescription] = useState("");
  const [fee, setFee] = useState("");
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");

  async function refresh() {
    const [session, levelData, registrationData] = await Promise.all([
      fetch("/api/admin/session").then((r) => r.json()),
      fetch("/api/admin/levels").then((r) => r.json()),
      fetch("/api/admin/registrations").then((r) => r.json()),
    ]);
    setConfigured(Boolean(session.configured));
    setAuthenticated(Boolean(session.authenticated));
    if (session.authenticated) { setLevels(levelData.levels ?? []); setRegistrations(registrationData.registrations ?? []); setTotalRegistrations(registrationData.total ?? registrationData.registrations?.length ?? 0); setLevelCounts(registrationData.level_counts ?? []); }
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

  async function logout() { await fetch("/api/admin/session", { method: "DELETE" }); setAuthenticated(false); }

  if (!authenticated) return <main className="committee-page" dir="rtl"><header className="committee-header"><Link to="/">العودة للمسابقة</Link><span>بوابة إدارة المسابقة</span></header><section className="committee-login"><span className="committee-seal">۞</span><p className="section-kicker">إدارة الجمعية</p><h1>دخول اللجنة</h1><p>هذه الصفحة مخصصة لأعضاء اللجنة المخولين بمراجعة طلبات التسجيل وبيانات المتسابقين.</p>{!configured && <div className="setup-warning">لم يتم إعداد مفتاح دخول اللجنة بعد. أضف السر <code>CONTEST_ADMIN_SECRET</code> من إعدادات أسرار الموقع، ثم أعد تحميل الصفحة.</div>}<form onSubmit={login}><label>مفتاح دخول اللجنة<input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} required autoComplete="current-password" /></label>{error && <p className="form-error">{error}</p>}<button disabled={busy || !configured}>{busy ? "جارٍ التحقق..." : "دخول آمن"}</button></form></section></main>;

  return <main className="committee-page" dir="rtl"><header className="committee-header"><Link to="/">العودة للمسابقة</Link><span>لوحة إدارة مسابقة القرآن الكريم</span><button onClick={logout}>تسجيل الخروج</button></header><section className="committee-dashboard"><div className="dashboard-heading"><div><p className="section-kicker">إدارة المسابقة</p><h1>مرحبًا باللجنة.</h1><p>إدارة المستويات ومراجعة طلبات المتسابقين.</p></div><a className="export-link" href="/api/admin/export">تصدير كشف التسجيلات ↓</a></div><div className="dashboard-tabs"><button className={tab === "registrations" ? "active" : ""} onClick={() => setTab("registrations")}>طلبات التسجيل ({totalRegistrations})</button><button className={tab === "levels" ? "active" : ""} onClick={() => setTab("levels")}>مستويات المسابقة ({levels.length})</button></div>{error && <p className="form-error">{error}</p>}
  {tab === "levels" ? <div className="admin-levels"><form onSubmit={addLevel}><h2>إضافة مستوى جديد</h2><label>اسم المستوى<input value={levelName} onChange={(e) => setLevelName(e.target.value)} required /></label><label>وصف مختصر<input value={levelDescription} onChange={(e) => setLevelDescription(e.target.value)} /></label><button disabled={busy}>حفظ المستوى</button></form><div className="admin-level-list"><h2>المستويات الحالية</h2>{levels.length === 0 ? <p>لم تتم إضافة مستويات بعد.</p> : levels.map((level) => <div key={level.id}><span><b>{level.name}</b><small>{level.description}</small></span><button onClick={async () => { await fetch("/api/admin/levels", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...level, active: !level.active }) }); await refresh(); }}>{level.active ? "إيقاف" : "تفعيل"}</button></div>)}</div></div> : <><div className="registration-summary"><div className="summary-total"><b>{totalRegistrations}</b><span>إجمالي المتسابقين المسجلين</span></div><div className="summary-levels">{levelCounts.map((item) => <div key={item.level_name}><span>{item.level_name}</span><b>{item.count}</b></div>)}</div></div><div className="registration-list">{registrations.length === 0 ? <div className="levels-empty">لا توجد طلبات تسجيل حتى الآن.</div> : registrations.map((row) => <article key={row.id} className="registration-record"><div className="record-top"><b dir="ltr">{row.reference_code}</b><time>{new Date(row.created_at + (row.created_at.endsWith("Z") ? "" : "Z")).toLocaleString("ar-EG")}</time></div><div className="record-student-heading" style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap"}}>
  <h3 style={{margin:0}}>{row.competitor_name}</h3>
  {(row.cash_receipt_key || row.receipt_key) ? <a href={`/api/admin/receipt?id=${encodeURIComponent(row.id)}&kind=${row.cash_receipt_key ? "cash" : "transfer"}`} target="_blank" rel="noreferrer" style={{display:"inline-flex",alignItems:"center",gap:8,padding:"6px 10px",border:"1px solid #d8c9a8",borderRadius:10,color:"#654b2b",textDecoration:"none",fontSize:13}}>
    <img src={`/api/admin/receipt?id=${encodeURIComponent(row.id)}&kind=${row.cash_receipt_key ? "cash" : "transfer"}`} alt="معاينة الاستمارة" style={{width:54,height:54,objectFit:"cover",borderRadius:6,background:"#f5f0e6"}} onError={(event)=>{event.currentTarget.style.display="none";}} />
    <span>عرض الاستمارة المرفوعة ↗</span>
  </a> : <span style={{fontSize:13,color:"#888"}}>لم تُرفع الاستمارة بعد</span>}
</div><p>اسم المحفظ: {row.guardian_name} · هاتف المحفظ: {row.village} · هاتف ولي الأمر: {row.phone}</p><div className="record-meta"><span>{row.level_name_snapshot}</span><span>العمر: {row.age ?? "—"}</span><span>{row.age !== null && row.age > 18 ? (row.is_azhar_graduate ? "خريج أزهر" : "غير خريج أزهر") : "ضمن السن المعتاد"}</span><span>الطلب: {row.registration_status}</span></div></article>)}</div></>}</section></main>;
}
