import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import appCss from "../styles.css?url";
import appMetaJson from "../app-meta.json";

type AppMeta = {
  og_title?: string | null;
  og_description?: string | null;
  og_image_url?: string | null;
  favicon_url?: string | null;
  og_video_url?: string | null;
};
const appMeta = appMetaJson as AppMeta;

function buildHead(meta: AppMeta) {
  const title = meta.og_title ?? "مسابقة القرآن الكريم";
  const description = meta.og_description ?? "منصة التسجيل في مسابقة القرآن الكريم السنوية.";
  const image = meta.og_image_url ?? "/assets/brand/quran-contest_og_wide.png";
  return {
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title },
      { name: "description", content: description },
      { name: "author", content: "الجمعية الخيرية الإسلامية بكفر الشيخ شحاتة" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:image", content: image },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: image },
      ...(meta.og_video_url ? [{ property: "og:video", content: meta.og_video_url }] : []),
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: meta.favicon_url ?? "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", href: "/assets/brand/favicon-32.png", sizes: "32x32", type: "image/png" },
      { rel: "icon", href: "/assets/brand/favicon-16.png", sizes: "16x16", type: "image/png" },
      { rel: "apple-touch-icon", href: "/assets/brand/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
  };
}

function NotFoundComponent() {
  return <main className="committee-page" dir="rtl"><section className="committee-login"><span className="committee-seal">۞</span><h1>الصفحة غير موجودة</h1><p>قد يكون الرابط غير صحيح أو أن الصفحة نُقلت.</p><a href="/">العودة إلى صفحة المسابقة</a></section></main>;
}

function ErrorComponent({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return <main className="committee-page" dir="rtl"><section className="committee-login"><h1>تعذر تحميل الصفحة</h1><p>حدث خطأ مؤقت. حاول تحديث الصفحة.</p><button onClick={() => { router.invalidate(); reset(); }}>إعادة المحاولة</button></section></main>;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => buildHead(appMeta),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="ar" dir="rtl" data-theme="default-dark" style={{ colorScheme: "light" }}><head><HeadContent /></head><body className="contest-body">{children}<Scripts /></body></html>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><Outlet /></QueryClientProvider>;
}
