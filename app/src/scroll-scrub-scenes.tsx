import type { ScrollScrubScene, ScrollScrubTheme } from "@/components/scroll-scrub/scroll-scrub";

export const scrollScrubTheme: ScrollScrubTheme = {
  accent: "#C6A66B",
  background: "#073B32",
  ink: "#F4F0E6",
  muted: "#D2D9D2",
};

export const scrollScrubScenes: ScrollScrubScene[] = [
  {
    body: "مساحة يلتقي فيها الإتقان، والمحبة، وخدمة كتاب الله. سجّل الآن في مسابقة القرآن الكريم التي تنظمها الجمعية الخيرية الإسلامية بكفر الشيخ شحاتة.",
    clip: "/assets/world/scene-01.mp4",
    id: "threshold",
    kicker: "الجمعية الخيرية الإسلامية بكفر الشيخ شحاتة",
    label: "البداية",
    mobileClip: "/assets/world/scene-01-mobile.mp4",
    mobilePoster: "/assets/world/scene-01-mobile-poster.png",
    poster: "/assets/world/scene-01-poster.png",
    title: "مسابقة القرآن الكريم",
    align: "left",
    scroll: 2.0,
    objectPosition: "50% 50%",
    mobileObjectPosition: "50% 50%",
    actions: <a className="journey-entry" href="#registration">ابدأ التسجيل <span aria-hidden="true">↗</span></a>,
  },
];
