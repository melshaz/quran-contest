# Design brief — منصة مسابقة القرآن الكريم

## Product
A standalone Arabic-first registration and committee-management website for the annual Quran competition of الجمعية الخيرية الإسلامية بكفر الشيخ شحاتة. Local audience: Kafr El-Sheikh Shahata and neighboring villages. The site must support real submissions, variable fees by competition level, transfer-receipt uploads, cash-payment recording by committee staff, and a private review dashboard.

## Design read
A welcoming, dignified community gateway for families and young reciters, balancing the spiritual significance of the competition with the clarity and trust of a well-run local registration service.

## Concept spine
**منارة التلاوة** — a single luminous journey from the quiet preparation of a reciter to the community gathering around the competition. The same architectural light-path motif guides every section and makes the scroll feel like moving through a welcoming cultural space.

## Delivery tier
**cinema** — the scroll-scrub film is the Tier-1 interaction; the visitor's scroll advances the camera from an abstract architectural threshold toward a finely crafted wooden rehal and a warm, luminous geometric interior. The film remains atmospheric and contains no readable scripture, people, logos, or text.

## Animation mode
**animated-website**

## Locked palette
- Deep emerald: `#073B32` — the user's requested green identity, grounded and dignified rather than neon.
- Warm muted gold: `#C6A66B` — the user's requested gold accent, used sparingly for navigation focus, key actions, and fine rules.
- Bone-white: `#F4F0E6` — readable content surface and primary text.
- Ink-green: `#102B26` — deep text and contrast surfaces.

## Locked type
Satoshi for Arabic display and body where supported, with Geist Mono only for compact utility labels. Arabic text uses a clear system Arabic fallback (Noto Sans Arabic / system sans-serif); no decorative calligraphy for functional labels.

## Journey shape
**single-shot** — one continuous film is more coherent for a single annual community event than multiple disconnected worlds.

## Journey
1. **عتبة النور** — focal point: a quiet emerald architectural threshold with a single warm light source. Headline: «مسابقة القرآن الكريم». Sentence: «مساحة يلتقي فيها الإتقان، والمحبة، وخدمة كتاب الله.»
2. **رحلة الإتقان** — focal point: the camera gently approaches a carved wooden rehal and delicate geometric detail. Headline: «لكل حافظ طريق». Sentence: «اختر المستوى المناسب، وابدأ رحلة التسجيل بخطوات واضحة.»
3. **مستويات المشاركة** — focal point: a sequence of illuminated geometric arches, each representing a level without inventing level names. Headline: «مستويات تناسب الجميع». Sentence: «تُعرض المستويات والرسوم المعتمدة بعد إدخالها من إدارة المسابقة.»
4. **تسجيل موثوق** — focal point: a narrow ray of light tracing a clean geometric path. Headline: «بياناتك في خطوات». Sentence: «أدخل بيانات المتسابق ووسيلة التواصل، ثم أرسل الطلب للمراجعة.»
5. **تأكيد السداد** — focal point: the light settles into a precise gold frame. Headline: «سداد واضح ومراجع». Sentence: «يمكن إرفاق إيصال التحويل أو تسجيل السداد النقدي عبر اللجنة، ولا يعتمد الدفع إلا بعد المراجعة.»

## World grammar
One continuous, photoreal architectural still-life world: contemporary Islamic geometric architecture, deep emerald stone and dark carved wood, restrained muted-gold inlay, warm directional light from upper left, subtle dust motes, polished matte surfaces, slow macro push-in with a gentle orbit, centered safe focal point, low-detail dark negative space behind copy. No human figures, no readable text, no scripture, no logos, no watermark, no cuts, no exposure flicker.

## Mobile framing
Keep the rehal and primary illuminated geometry inside the central 55% of the frame. Avoid fine detail near edges. Mobile crop must preserve the same focal object; use a lighter 720px encode.

## Delivery budget
Maximum 32 MiB desktop video and 16 MiB mobile video. One 15-second continuous film, encoded for frame seeking.

## Section plan
1. Hero / cinematic threshold — asymmetric centered architecture with restrained type.
2. Competition journey — horizontal waypoints and editorial rhythm.
3. Levels and fees — asymmetric modular level selector, only configured values shown.
4. Registration — clean form-first layout with explicit labels and validation.
5. Payment and receipt review — framed split layout with transfer and cash paths.
6. Committee information / FAQ / contact — quiet closing panel with practical details.

## Signature components
- A slim vertical progress rail that echoes the journey's light-path.
- An asymmetric level selector with fee clearly attached to each configured level.
- A two-path payment selector (transfer / cash) with distinct status language.
- A compact receipt-review timeline for committee staff.

## Second-read moment
One oversized geometric arch outline framing the «ابدأ التسجيل» action in the registration section.

## CTA inventory
- Primary hero CTA: «ابدأ التسجيل» — a bespoke gold-framed entry action.
- Secondary hero CTA: «تعرف على المسابقة» — underlined editorial link.
- Level CTA: «اختر هذا المستوى» — compact outlined selector per level.
- Registration submit: «إرسال الطلب» — solid emerald action with tactile press state.
- Committee entry: «دخول اللجنة» — quiet text link; protected server-side.

## Functional requirements
- Arabic RTL, responsive desktop/mobile, accessible labels and keyboard operation.
- Registration stores competitor name, guardian/contact details, village, age/class where configured, selected level, payment method, receipt file reference, timestamps, and review status.
- Levels and fees are data-driven and editable by authorized committee administrators; unknown levels and fees stay unpublished until supplied.
- Transfer receipt is uploaded privately and remains pending until a committee member verifies it. Uploading a receipt is never treated as payment approval.
- Cash payments can be recorded by authorized committee staff only.
- Committee dashboard supports filtering, review, approve/reject with notes, cash confirmation, and CSV export.
- Admin access must be protected; no default public password or hard-coded secret. Use a configured server-side secret/session mechanism before enabling admin operations.
- Collect only necessary data; validate all fields server-side; limit and validate receipt file type/size; prevent public access to private receipt files.
- Do not invent event dates, fee amounts, account numbers, transfer wallets, committee phone numbers, or competition levels. Provide safe configuration placeholders that remain disabled until official values are entered.

## Motion fallback note
Higgsfield cinematic video generation was blocked by the current workspace plan/credit allowance. To keep the selected animated experience moving forward, the implementation uses a generated architectural still with a 15-second, scroll-seekable, subtle push-in encode (desktop and mobile variants). The exact first frames are used as posters. This is a deliberate fallback, not a claim that a fully AI-generated camera journey was produced; the clip can be replaced later without changing the page or registration system.
