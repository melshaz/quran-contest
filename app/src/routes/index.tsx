import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ScrollScrub } from "@/components/scroll-scrub/scroll-scrub";
import { scrollScrubScenes, scrollScrubTheme } from "@/scroll-scrub-scenes";

type Level = { id: string; name: string; description: string };
type Submission = { success: boolean; reference_code: string; message: string };
type SiteSettings = { transfer_enabled: boolean; transfer_instructions: string };



export const Route = createFileRoute("/")({ component: Index });

function Index() {
  const [levels, setLevels] = useState<Level[]>([]);
  const [loadingLevels, setLoadingLevels] = useState(true);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({ transfer_enabled: false, transfer_instructions: "" });
  const [selectedLevel, setSelectedLevel] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"transfer" | "cash">("cash");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<Submission | null>(null);
  const selected = useMemo(() => levels.find((level) => level.id === selectedLevel), [levels, selectedLevel]);

  useEffect(() => {
    let alive = true;
    Promise.all([fetch("/api/levels").then((response) => response.json()), fetch("/api/settings").then((response) => response.json())]).then(([data, settings]: [{ levels?: Level[] }, SiteSettings]) => {
      if (alive) {
        const next = data.levels ?? [];
        setLevels(next);
        setSelectedLevel(next[0]?.id ?? "");
        setSiteSettings(settings);
        setPaymentMethod(settings.transfer_enabled ? "transfer" : "cash");
      }
    }).catch(() => { if (alive) setError("تعذر تحميل مستويات المسابقة الآن."); }).finally(() => { if (alive) setLoadingLevels(false); });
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
    data.set("payment_method", paymentMethod);
    setSending(true);
    try {
      const response = await fetch("/api/registration", { method: "POST", body: data });
      const result = await response.json() as Submission & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "تعذر إرسال الطلب.");
      setSuccess(result);
      form.reset();
      setPaymentMethod(siteSettings.transfer_enabled ? "transfer" : "cash");
      setSelectedLevel(levels[0]?.id ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally { setSending(false); }
  }

  return (
    <main className="contest-site" dir="rtl">
      <header className="site-nav">
        <a className="brand-lockup" href="#top" aria-label="الصفحة الرئيسية">
          <img className="association-logo" src="/assets/brand/association-logo.webp" alt="شعار الجمعية الخيرية الإسلامية بكفر الشيخ شحاتة" />
          <span><strong>مسابقة القرآن الكريم</strong><small>الجمعية الخيرية الإسلامية</small></span>
        </a>
        <nav aria-label="التنقل الرئيسي"><a href="#journey">عن المسابقة</a><a href="#levels">المستويات</a><a href="#registration">التسجيل</a></nav>
        <div style={{display:"flex",gap:12,alignItems:"center"}}><Link className="committee-link" to="/follow-up">متابعة الطلب</Link><Link className="committee-link" to="/committee">دخول اللجنة <span aria-hidden="true">↗</span></Link></div>
      </header>

      <div id="top" className="hero-wrap">
        <ScrollScrub scenes={scrollScrubScenes} theme={scrollScrubTheme} />
        <div className="hero-bottomline"><span>كفر الشيخ شحاتة والقرى المجاورة</span><span>مسابقة سنوية لحفظ القرآن الكريم</span></div>
      </div>

      <section className="journey-section" id="journey">
        <div className="section-rail"><span>01</span><i /></div>
        <div className="journey-copy">
          <p className="section-kicker">رحلة الإتقان</p>
          <h2>لكل حافظ طريق، ولكل مجتهد فرصة.</h2>
          <p className="section-lead">تفتح المسابقة باب المشاركة لأبناء كفر الشيخ شحاتة والقرى المجاورة، في أجواء تشجع على الحفظ والمراجعة وحسن التلاوة.</p>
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
          <p>أدخل البيانات الأساسية بدقة. ستتلقى رقم تسجيل تحتفظ به لمتابعة طلبك مع اللجنة.</p><div className="privacy-note"><p><strong>شروط ومواعيد التقديم:</strong> يبدأ التقديم يوم 5/1/2027 لمدة 10 أيام فقط. الحد الأقصى للعمر 18 سنة، ويُستثنى من زاد عمره على 18 سنة بشرط ألا يكون من خريجي الأزهر الشريف. يجب رفع صورة الاستمارة بعد كتابة رقم التسجيل عليها بوضوح من صفحة متابعة الطلب.</p></div>
          <div className="privacy-note"><span aria-hidden="true">◇</span><p>تُستخدم البيانات لمراجعة طلب المشاركة والتواصل بشأن المسابقة فقط.</p></div>
          {selected && <div className="selected-summary"><small>المستوى المختار</small><strong>{selected.name}</strong><b>المشاركة في المسابقة</b></div>}
        </div>
        <form className="registration-form" onSubmit={submitRegistration}>
          <div className="form-heading"><span>استمارة المتسابق</span><span>الحقول ذات النجمة مطلوبة</span></div>
          <div className="form-grid">
            <label>اسم المتسابق بالكامل <em>*</em><input name="competitor_name" required minLength={3} maxLength={100} autoComplete="name" placeholder="الاسم رباعي" /></label>
            <label>اسم ولي الأمر <em>*</em><input name="guardian_name" required minLength={3} maxLength={100} placeholder="اسم ولي الأمر" /></label>
            <label>رقم الهاتف للتواصل <em>*</em><input name="phone" required inputMode="tel" pattern="01[0125][0-9]{8}" maxLength={11} placeholder="01xxxxxxxxx" /></label>
            <label>القرية أو محل الإقامة <em>*</em><input name="village" required minLength={2} maxLength={100} placeholder="اسم القرية" /></label>
            <label>العمر <em>*</em><input name="age" type="number" min="4" max="100" required placeholder="العمر بالسنوات" /></label>
            <label>هل أنت من خريجي الأزهر الشريف؟ <em>*</em><select name="is_azhar_graduate" required defaultValue=""><option value="" disabled>اختر الإجابة</option><option value="yes">نعم</option><option value="no">لا</option></select></label>
          </div>
          <div className="form-field-block">
            <label htmlFor="level_id">مستوى المسابقة <em>*</em></label>
            <select id="level_id" value={selectedLevel} onChange={(event) => setSelectedLevel(event.target.value)} disabled={levels.length === 0} required>
              {levels.length === 0 ? <option value="">لم تُضف مستويات بعد</option> : levels.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
            </select>
          </div>
          <div className="transfer-instructions"><strong>إرفاق صورة الاستمارة</strong><p>بعد إرسال طلب التسجيل وظهور رقم التسجيل، انتقل إلى صفحة «متابعة الطلب»، واكتب رقم التسجيل على صورة الاستمارة ثم ارفع الصورة للمراجعة.</p><Link to="/follow-up">الانتقال إلى متابعة الطلب</Link></div>
          <p className="cash-note">لا توجد رسوم تسجيل أو خيارات سداد إلكتروني. المطلوب رفع صورة الاستمارة مكتوبًا عليها رقم التسجيل.</p>
          <label className="consent-line"><input type="checkbox" required /><span>أقر بصحة البيانات المدخلة وأوافق على استخدامها لأغراض المسابقة.</span></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          {success && <div className="form-success" role="status"><strong>تم استلام طلبك بنجاح</strong><p>{success.message}</p><span>رقم الطلب: <b dir="ltr">{success.reference_code}</b></span><small>احتفظ برقم الطلب لمتابعة التسجيل.</small></div>}
          <button className="submit-registration" type="submit" disabled={sending || levels.length === 0}>{sending ? "جارٍ إرسال الطلب..." : "إرسال الطلب"} <span aria-hidden="true">↗</span></button>
          <p className="form-footnote">إرفاق الإيصال لا يعني اعتماد الدفع تلقائيًا. تعتمد اللجنة السداد بعد المراجعة.</p>
        </form>
      </section>

      <section className="payment-section" id="payment">
        <div className="payment-title"><p className="section-kicker">تأكيد السداد</p><h2>سداد واضح ومراجع.</h2><p>تحرص اللجنة على مراجعة كل طلب وإثبات السداد قبل اعتماد المشاركة.</p></div>
        <div className="payment-paths"><article><img className="payment-icon" src="/assets/brand/icon-06.png" alt="" role="presentation"/><span className="path-number">A</span><h3>رفع صورة الاستمارة</h3><p>{siteSettings.transfer_enabled ? siteSettings.transfer_instructions : "بعد التسجيل، اكتب رقم التسجيل على صورة الاستمارة وارفعها من صفحة متابعة الطلب."} يرفع المتسابق صورة الاستمارة بعد كتابة رقم التسجيل عليها، ثم تراجعها اللجنة.</p><small>{siteSettings.transfer_enabled ? "الحالة بعد الرفع: بانتظار مراجعة اللجنة" : "التحويل غير مفعل حاليًا"}</small></article><article><img className="payment-icon" src="/assets/brand/icon-05.png" alt="" role="presentation"/><span className="path-number">B</span><h3>متابعة الطلب</h3><p>أدخل رقم التسجيل ورقم الهاتف، ثم أرفق صورة الاستمارة المكتوب عليها رقم التسجيل.</p><small>الحالة بعد الرفع: بانتظار مراجعة اللجنة</small></article></div>
      </section>

      <section className="faq-section">
        <div><p className="section-kicker">معلومات مهمة</p><h2>قبل إرسال الطلب.</h2></div>
        <div className="faq-list">
          <details><summary>كيف أرفع صورة الاستمارة؟</summary><p>بعد إرسال التسجيل، اكتب رقم التسجيل على صورة الاستمارة، ثم افتح صفحة متابعة الطلب وأرفق الصورة مع رقم التسجيل ورقم الهاتف.</p></details>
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
