import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/follow-up")({ component: FollowUp });

function FollowUp() {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      const data = new FormData(); data.set("reference_code", code.trim().toUpperCase()); data.set("phone", phone.replace(/[\\s-]/g, "")); if (file) data.set("receipt", file);
      const response = await fetch("/api/cash-followup", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "تعذر إرسال المستند.");
      setMessage(result.message); setFile(null);
      (event.currentTarget as HTMLFormElement).reset();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع."); }
    finally { setBusy(false); }
  }
  return <main dir="rtl" style={{minHeight:"100vh",background:"ivory",padding:"48px 20px",color:"darkslategray"}}>
    <div style={{maxWidth:620,margin:"0 auto",background:"white",padding:32,borderRadius:18,boxShadow:"0 12px 40px transparent"}}>
      <Link to="/" style={{color:"saddlebrown"}}>العودة إلى المسابقة</Link>
      <p style={{letterSpacing:2,color:"peru",marginTop:28}}>متابعة طلب المشاركة</p>
      <h1 style={{fontSize:30,margin:"8px 0 12px"}}>إرفاق مستند السداد النقدي</h1>
      <p style={{lineHeight:1.9,color:"slategray"}}>أدخل رقم الطلب ورقم الهاتف المسجل في الاستمارة، ثم أرفق صورة إيصال استلام الرسوم أو مستند إثبات السداد النقدي.</p>
      <form onSubmit={submit} style={{display:"grid",gap:18,marginTop:28}}>
        <label style={{display:"grid",gap:8}}>رقم الطلب<input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} required placeholder="QK-XXXXXXXX" style={field}/></label>
        <label style={{display:"grid",gap:8}}>رقم الهاتف المسجل<input value={phone} onChange={e=>setPhone(e.target.value)} required inputMode="tel" placeholder="01xxxxxxxxx" style={field}/></label>
        <label style={{display:"grid",gap:8}}>مستند إثبات السداد<input type="file" accept="image/jpeg,image/png,application/pdf" required onChange={e=>setFile(e.target.files?.[0] ?? null)} style={{...field,padding:12}}/><small>JPG أو PNG أو PDF، بحد أقصى 5 ميجابايت.</small></label>
        {error && <p role="alert" style={{color:"firebrick"}}>{error}</p>}
        {message && <p role="status" style={{color:"seagreen",background:"honeydew",padding:14,borderRadius:10}}>{message}</p>}
        <button disabled={busy || !file} style={{background:"darkslategray",color:"white",border:0,borderRadius:10,padding:15,fontSize:16,cursor:"pointer"}}>{busy?"جارٍ رفع المستند...":"إرسال مستند السداد"}</button>
      </form>
      <p style={{fontSize:13,color:"gray",lineHeight:1.8,marginTop:20}}>لا يعني رفع المستند اعتماد السداد تلقائيًا؛ تعتمد اللجنة السداد بعد مراجعته.</p>
    </div>
  </main>;
}
const field: React.CSSProperties = {width:"100%",padding:"13px 14px",border:"1px solid gainsboro",borderRadius:9,font:"inherit",background:"white",boxSizing:"border-box"};
