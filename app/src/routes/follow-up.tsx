import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

type StatusResult = { success: boolean; reference_code: string; registration_found: boolean; receipt_uploaded: boolean; receipt_url?: string; message: string };

export const Route = createFileRoute("/follow-up")({ component: FollowUp });

function FollowUp() {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<StatusResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function checkStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setResult(null); setBusy(true);
    try {
      const params = new URLSearchParams({ reference_code: code.trim().toUpperCase(), phone: phone.trim() });
      const response = await fetch(`/api/registration-status?${params.toString()}`);
      const data = await response.json() as StatusResult & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "تعذر التحقق من الطلب.");
      setResult(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally { setBusy(false); }
  }

  return <main dir="rtl" style={{minHeight:"100vh",background:"ivory",padding:"48px 20px",color:"darkslategray"}}>
    <div style={{maxWidth:680,margin:"0 auto",background:"white",padding:32,borderRadius:18,boxShadow:"0 12px 40px transparent"}}>
      <Link to="/" style={{color:"saddlebrown"}}>العودة إلى المسابقة</Link>
      <p style={{letterSpacing:2,color:"peru",marginTop:28}}>خدمة المتسابقين</p>
      <h1 style={{fontSize:30,margin:"8px 0 12px"}}>متابعة طلب المشاركة</h1>
      <p style={{lineHeight:1.9,color:"slategray"}}>أدخل رقم التسجيل ورقم هاتف ولي الأمر المسجل للتأكد من اكتمال التسجيل والتحقق من وصول صورة الاستمارة. هذه الصفحة للمتابعة فقط ولا يتم رفع الملفات من خلالها.</p>
      <form onSubmit={checkStatus} style={{display:"grid",gap:18,marginTop:28}}>
        <label style={{display:"grid",gap:8}}>رقم التسجيل<input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} required placeholder="A1 أو B1 أو C1" style={field}/></label>
        <label style={{display:"grid",gap:8}}>رقم هاتف ولي الأمر المسجل<input value={phone} onChange={e=>setPhone(e.target.value)} required inputMode="tel" placeholder="01xxxxxxxxx" style={field}/></label>
        {error && <p role="alert" style={{color:"firebrick"}}>{error}</p>}
        <button disabled={busy} style={{background:"darkslategray",color:"white",border:0,borderRadius:10,padding:15,fontSize:16,cursor:"pointer"}}>{busy?"جارٍ التحقق...":"التحقق من حالة التسجيل"}</button>
      </form>
      {result && <section role="status" style={{marginTop:24,padding:18,borderRadius:12,background:"#f7f5ee",lineHeight:1.9}}>
        <h2 style={{fontSize:21,marginTop:0}}>نتيجة متابعة الطلب</h2>
        <p>رقم التسجيل: <strong dir="ltr">{result.reference_code}</strong></p>
        {result.receipt_uploaded ? <><p style={{color:"seagreen"}}><strong>التسجيل مكتمل: تم استلام صورة الاستمارة.</strong></p>{result.receipt_url?.toLowerCase().includes(".pdf") ? <a href={result.receipt_url} target="_blank" rel="noreferrer">فتح ملف الاستمارة</a> : <a href={result.receipt_url} target="_blank" rel="noreferrer"><img src={result.receipt_url} alt="صورة الاستمارة المرفوعة" style={{display:"block",maxWidth:"100%",maxHeight:520,objectFit:"contain",marginTop:12,borderRadius:8}} /></a>}</> : <p style={{color:"#9a5b16"}}><strong>التسجيل غير مكتمل بعد: لم تصل صورة الاستمارة.</strong> ارجع إلى صفحة التسجيل وأكمل خطوة إرفاق الاستمارة.</p>}
      </section>}
    </div>
  </main>;
}
const field: React.CSSProperties = {width:"100%",padding:"13px 14px",border:"1px solid gainsboro",borderRadius:9,font:"inherit",background:"white",boxSizing:"border-box"};
