import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ScrollScrub } from "@/components/scroll-scrub/scroll-scrub";
import { scrollScrubScenes, scrollScrubTheme } from "@/scroll-scrub-scenes";

type Level = { id: string; name: string; description: string; next_reference_code?: string };
type Submission = { success: boolean; reference_code: string; message: string };



export const Route = createFileRoute("/")({ component: Index });

function Index() {
  const [levels, setLevels] = useState<Level[]>([]);
  const [loadingLevels, setLoadingLevels] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<Submission | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [receiptUploaded, setReceiptUploaded] = useState(false);
  const [receiptError, setReceiptError] = useState("");
  const [followupCode, setFollowupCode] = useState("");
  const [followupPhone, setFollowupPhone] = useState("");
  const [followupFile, setFollowupFile] = useState<File | null>(null);
  const [followupMessage, setFollowupMessage] = useState("");
  const [followupError, setFollowupError] = useState("");
  const [followupBusy, setFollowupBusy] = useState(false);
  const selected = useMemo(() => levels.find((level) => level.id === selectedLevel), [levels, selectedLevel]);

  useEffect(() => {
    let alive = true;
    fetch("/api/levels").then((response) => response.json()).then((data: { levels?: Level[] }) => {
      if (alive) {
        const next = data.levels ?? [];
        setLevels(next);
        setSelectedLevel(next[0]?.id ?? "");
      }
    }).catch(() => { if (alive) setError("تعذر تحميل مستويات المسابقة الآن."); }).finally(() => { if (alive) setLoadingLevels(false); });
    async function submitFollowup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFollowupError(""); setFollowupMessage("");
    if (!followupFile) { setFollowupError("يرجى اختيار صورة الاستمارة."); return; }
    setFollowupBusy(true);
    try {
      const data = new FormData();
      data.set("reference_code", followupCode.trim().toUpperCase());
      data.set("phone", followupPhone.replace(/[\\s-]/g, ""));
      data.set("receipt", followupFile);
      const response = await fetch("/api/cash-followup", { method: "POST", body: data });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "تعذر إرسال المستند.");
      setFollowupMessage(result.message ?? "تم إرسال الاستمارة بنجاح.");
      setFollowupFile(null);
    } catch (cause) { setFollowupError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع."); }
    finally { setFollowupBusy(false); }
  }

  return () => { alive = false; };
  }, []);

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess(null);
    if (!selectedLevel) { setError("لم تُضف مستويات التسجيل بعد. يرجى متابعة الإعلان لاحقًا."); return; }
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("level_id", selectedLevel);
    data.set("payment_method", "cash");
    setSending(true);
    try {
      const response = await fetch("/api/registration", { method: "POST", body: data });
      const result = await response.json() as Submission & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "تعذر إرسال الطلب.");
      setSuccess(result);
      setReceiptUploaded(false);
      setReceiptError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally { setSending(false); }
  }

  async function submitReceipt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!success) return;
    setReceiptError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("reference_code", success.reference_code);
    setUploadingReceipt(true);
    try {
      const response = await fetch("/api/cash-followup", { method: "POST", body: data });
      const result = await response.json() as { success?: boolean; error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "تعذر رفع الاستمارة.");
      setReceiptUploaded(true);
    } catch (cause) {
      setReceiptError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally { setUploadingReceipt(false); }
  }

  return (
    <main className="contest-site" dir="rtl">
      <header className="site-nav">
        <a className="brand-lockup" href="#top" aria-label="الصفحة الرئيسية">
          <img className="association-logo" src="/assets/brand/association-logo.webp" alt="شعار الجمعية الخيرية الإسلامية بكفر الشيخ شحاتة" />
          <span><strong>مسابقة القرآن الكريم</strong><small>الجمعية الخيرية الإسلامية</small></span>
        </a>
        <nav aria-label="التنقل الرئيسي"><a href="#journey">عن المسابقة</a><a href="#levels">المستويات</a><a href="#registration">التسجيل</a></nav>
        <div style={{display:"flex",gap:12,alignItems:"center"}}><a className="committee-link" href="#follow-up">متابعة طلب المشاركة</a><Link className="committee-link" to="/committee">دخول اللجنة <span aria-hidden="true">↗</span></Link></div>
      </header>

      <div id="top" className="hero-wrap">
        <ScrollScrub scenes={scrollScrubScenes} theme={scrollScrubTheme} />
        <div className="hero-bottomline"><span>كفر الشيخ شحاتة</span><span>مسابقة سنوية لحفظ القرآن الكريم</span></div>
      </div>

      <section className="journey-section" id="journey">
        <div className="section-rail"><span>01</span><i /></div>
        <div className="journey-copy">
          <p className="section-kicker">رحلة الإتقان</p>
          <h2>لكل حافظ طريق، ولكل مجتهد فرصة.</h2>
          <p className="section-lead">تفتح المسابقة باب المشاركة لأبناء كفر الشيخ شحاتة، في أجواء تشجع على الحفظ والمراجعة وحسن التلاوة.</p>
          <div className="journey-steps">
            <div><img src="/assets/brand/icon-01.png" alt="" role="presentation"/><b>١</b><span>اختر المستوى المناسب</span></div>
            <div><img src="/assets/brand/icon-03.png" alt="" role="presentation"/><b>٢</b><span>أكمل بيانات المتسابق</span></div>
            <div><img src="/assets/brand/icon-05.png" alt="" role="presentation"/><b>٣</b><span>أرسل الطلب وتابع مراجعته</span></div>
          </div>
        </div>
        <div className="journey-art" aria-hidden="true"><div className="arch arch-back"/><div className="arch arch-front"/><div className="arch-light"/><span className="art-caption">منارة التلاوة</span></div>
      </section>

      <section className="levels-section" id="levels">
        <div className="section-heading">
          <p className="section-kicker">مستويات المشاركة</p>
          <h2>مستوى يناسب رحلة الحفظ.</h2>
          <p>اختر مستوى الحفظ المناسب لك قبل تعبئة استمارة المشاركة.</p>
        </div>
        {loadingLevels ? <div className="levels-empty">جارٍ تحميل المستويات المعتمدة...</div> : levels.length === 0 ? (
          <div className="levels-empty"><span className="empty-arch" aria-hidden="true">۞</span><strong>سيتم الإعلان عن المستويات قريبًا</strong><p>لم تُضف اللجنة مستويات التسجيل ورسومها بعد. ستظهر التفاصيل هنا فور اعتمادها.</p></div>
        ) : (
          <div className="level-grid">
            {levels.map((level, index) => <button type="button" key={level.id} className={`level-option ${selectedLevel === level.id ? "is-selected" : ""}`} onClick={() => { setSelectedLevel(level.id); document.getElementById("registration")?.scrollIntoView({ behavior: "smooth" }); }}>
              <span className="level-index">{String(index + 1).padStart(2, "0")}</span><strong>{level.name}</strong><span className="level-description">{level.description || "مستوى من مستويات المسابقة"}</span><span className="level-fee">مستوى الحفظ</span><span className="level-select">اختر هذا المستوى <b aria-hidden="true">↗</b></span>
            </button>)}
          </div>
        )}
      </section>

      <section className="registration-section" id="registration">
        <div className="registration-intro">
          <p className="section-kicker">خطوة المشاركة</p>
          <h2>ابدأ التسجيل.</h2>
          <p>اختر المستوى وأكمل بياناتك أولًا. بعد حفظ البيانات سيظهر رقم تسجيلك، ثم أرفق صورة الاستمارة مكتوبًا عليها هذا الرقم.</p><div className="privacy-note"><p><strong>شروط ومواعيد التقديم:</strong> يبدأ التقديم يوم 5/1/2027 لمدة 10 أيام فقط. الحد الأقصى للعمر 18 سنة، ويُستثنى من زاد عمره على 18 سنة بشرط ألا يكون من خريجي الأزهر الشريف. بعد تسجيل البيانات بنجاح، أرفق صورة الاستمارة واكتب عليها رقم التسجيل الذي سيظهر لك.</p></div>
          <div className="privacy-note"><span aria-hidden="true">◇</span><p>تُستخدم البيانات لمراجعة طلب المشاركة والتواصل بشأن المسابقة فقط.</p></div>
          {selected && <div className="selected-summary"><small>المستوى المختار</small><strong>{selected.name}</strong><small>سيظهر رقم التسجيل النهائي بعد حفظ بياناتك.</small></div>}
        </div>
        {!success && <form className="registration-form" onSubmit={submitRegistration}>
          <div className="form-heading"><span>استمارة المتسابق</span><span>الحقول ذات النجمة مطلوبة</span></div>
          <div className="form-grid">
            <label>اسم المتسابق بالكامل <em>*</em><input name="competitor_name" required minLength={3} maxLength={100} autoComplete="name" placeholder="الاسم رباعي" /></label>
            <label>اسم المحفظ <em>*</em><input name="guardian_name" required minLength={3} maxLength={100} placeholder="اسم المحفظ" /></label>
            <label>رقم هاتف ولي الأمر <em>*</em><input name="phone" required inputMode="tel" pattern="01[0125][0-9]{8}" maxLength={11} placeholder="01xxxxxxxxx" /></label>
            <label>رقم هاتف المحفظ <em>*</em><input name="village" required inputMode="tel" pattern="01[0125][0-9]{8}" maxLength={11} placeholder="01xxxxxxxxx" /></label>
            <label>العمر <em>*</em><input name="age" type="number" min="4" max="100" required placeholder="العمر بالسنوات" /></label>
            <label>هل أنت من خريجي الأزهر الشريف؟ <em>*</em><select name="is_azhar_graduate" required defaultValue=""><option value="" disabled>اختر الإجابة</option><option value="yes">نعم</option><option value="no">لا</option></select></label>
          </div>
          <div className="form-field-block">
            <label htmlFor="level_id">مستوى المسابقة <em>*</em></label>
            <select id="level_id" value={selectedLevel} onChange={(event) => setSelectedLevel(event.target.value)} disabled={levels.length === 0} required>
              {levels.length === 0 ? <option value="">لم تُضف مستويات بعد</option> : levels.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
            </select>
          </div>
          
          <p className="cash-note">لا توجد رسوم تسجيل أو خيارات سداد إلكتروني. بعد ظهور رقم التسجيل، يجب إرفاق صورة الاستمارة مكتوبًا عليها الرقم لاستكمال إجراءات التقديم.</p>
          <label className="consent-line"><input type="checkbox" required /><span>أقر بصحة البيانات المدخلة وأوافق على استخدامها لأغراض المسابقة.</span></label>
          {error && <p className="form-error" role="alert">{error}</p>}

          <button className="submit-registration" type="submit" disabled={sending || levels.length === 0}>{sending ? "جارٍ إرسال الطلب..." : "إرسال الطلب"} <span aria-hidden="true">↗</span></button>
          
        </form>}

      </section>

      {success && <section className="registration-upload-section" id="registration-upload"><div className="registration-upload-inner"><p className="section-kicker">الخطوة الأخيرة</p><h2>إرفاق صورة الاستمارة</h2><p className="registration-upload-lead">بعد حفظ بياناتك، اكتب رقم التسجيل على صورة الاستمارة ثم أرفقها هنا لإكمال طلب المشاركة.</p>        {success && <div className="form-success registration-upload-card" role="status"><strong>تم تسجيل بياناتك بنجاح</strong><p>{success.message}</p><span>رقم تسجيلك: <b dir="ltr">{success.reference_code}</b></span><p><strong>الخطوة التالية:</strong> اكتب رقم التسجيل الموضح أعلاه على صورة الاستمارة، ثم أرفقها من النموذج التالي.</p>
            {receiptUploaded ? <p><strong>تم إرفاق الاستمارة بنجاح.</strong> طلبك الآن مكتمل وجاهز لمراجعة اللجنة.</p> : <form onSubmit={submitReceipt} style={{display:"grid",gap:12,marginTop:16}}><label htmlFor="registration_receipt">إرفاق صورة الاستمارة بعد كتابة رقم التسجيل <em>*</em></label><input id="registration_receipt" name="receipt" type="file" accept="image/jpeg,image/png,application/pdf" required /><label htmlFor="receipt_phone">رقم هاتف ولي الأمر المسجل <em>*</em></label><input id="receipt_phone" name="phone" required inputMode="tel" pattern="01[0125][0-9]{8}" maxLength={11} placeholder="01xxxxxxxxx" /><small>JPG أو PNG أو PDF، بحد أقصى 5 ميجابايت.</small>{receiptError && <p className="form-error" role="alert">{receiptError}</p>}<button className="submit-registration" type="submit" disabled={uploadingReceipt}>{uploadingReceipt ? "جارٍ رفع الاستمارة..." : "إرفاق الاستمارة وإتمام الطلب"} <span aria-hidden="true">↗</span></button></form>}
            <small>احتفظ برقم التسجيل لمتابعة طلبك.</small></div>}</div></section>

      <section className="registration-upload-section" id="follow-up"><div className="registration-upload-inner"><p className="section-kicker">للمتسابقين المسجلين</p><h2>متابعة طلب المشاركة.</h2><p className="registration-upload-lead">إذا سبق لك تسجيل بياناتك وتحتاج إلى إرفاق صورة الاستمارة أو استكمال الطلب، أدخل رقم التسجيل ورقم هاتف ولي الأمر المسجل.</p><div className="form-success registration-upload-card"><form onSubmit={submitFollowup} style={{display:"grid",gap:14}}><label>رقم التسجيل<input value={followupCode} onChange={event=>setFollowupCode(event.target.value.toUpperCase())} required placeholder="A1 أو B1 أو C1" /></label><label>رقم هاتف ولي الأمر المسجل<input value={followupPhone} onChange={event=>setFollowupPhone(event.target.value)} required inputMode="tel" placeholder="01xxxxxxxxx" /></label><label>صورة الاستمارة المكتوب عليها رقم التسجيل<input type="file" accept="image/jpeg,image/png,application/pdf" required onChange={event=>setFollowupFile(event.target.files?.[0] ?? null)} /></label><small>JPG أو PNG أو PDF، بحد أقصى 5 ميجابايت.</small>{followupError && <p className="form-error" role="alert">{followupError}</p>}{followupMessage && <p role="status"><strong>{followupMessage}</strong></p>}<button className="submit-registration" type="submit" disabled={followupBusy || !followupFile}>{followupBusy ? "جارٍ إرسال الاستمارة..." : "إرسال الاستمارة واستكمال الطلب"} <span aria-hidden="true">↗</span></button></form><small>تظهر الاستمارة للجنة لمراجعتها والتحقق من رقم التسجيل.</small></div></div></section>

      <section className="faq-section">
        <div><p className="section-kicker">معلومات مهمة</p><h2>قبل إرسال الطلب.</h2></div>
        <div className="faq-list">
          <details><summary>كيف أرفع صورة الاستمارة؟</summary><p>أكمل بياناتك أولًا، ثم سيظهر رقم التسجيل النهائي. اكتبه على صورة الاستمارة وأرفقها في الخطوة التالية على الصفحة نفسها.</p></details>
          <details><summary>كيف أتابع حالة التسجيل؟</summary><p>احتفظ برقم الطلب الذي يظهر بعد الإرسال، وتواصل مع إدارة الجمعية عند إعلان وسيلة المتابعة الرسمية.</p></details>
          <details><summary>ماذا أفعل إذا لم يظهر مستوى مناسب؟</summary><p>تُعرض المستويات بعد اعتمادها من اللجنة. إذا لم تظهر، فهذا يعني أن إدارة المسابقة لم تفعّلها بعد.</p></details>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-brand"><img className="association-logo association-logo-footer" src="/assets/brand/association-logo.webp" alt="" aria-hidden="true" /><div><strong>الجمعية الخيرية الإسلامية بكفر الشيخ شحاتة</strong><p>مسابقة القرآن الكريم السنوية</p></div></div>
        <div className="footer-note"><span>نسأل الله التوفيق والقبول لجميع المشاركين.</span><Link to="/committee">دخول اللجنة</Link></div>
      </footer>
    </main>
  );
}
