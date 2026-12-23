export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>تعذر تحميل الصفحة | مسابقة القرآن الكريم</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      * { box-sizing: border-box; }
      body { font: 16px/1.8 system-ui, sans-serif; background: #F4F0E6; color: #102B26; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 32rem; width: 100%; text-align: center; padding: 3rem 2rem; border-top: 2px solid #C6A66B; background: #FBF9F3; }
      h1 { font-size: 1.5rem; margin: 0 0 .5rem; color: #073B32; }
      p { color: #64766E; margin: 0 0 1.5rem; }
      a, button { padding: .7rem 1.2rem; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid #C6A66B; background: #073B32; color: #F4F0E6; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>تعذر تحميل الصفحة</h1>
      <p>حدث خطأ مؤقت. يمكنك إعادة المحاولة أو العودة إلى صفحة المسابقة.</p>
      <button onclick="location.reload()">إعادة المحاولة</button>
      <a href="/">العودة إلى المسابقة</a>
    </div>
  </body>
</html>`;
}
