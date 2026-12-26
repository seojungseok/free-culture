import { publisher } from '@/lib/publisher';
import type { Metadata } from "next";
import "./globals.css";
import { SITE } from "@/lib/site";
import { experienceFeedUrl } from '@/lib/searchMetadata';
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Analytics from "@/components/Analytics";
import DeferredFonts from "@/components/DeferredFonts";
import ChromeGate from "@/components/ChromeGate";
import { RenderDateProvider } from "@/components/RenderDate";
import { todayYmd } from "@/lib/dates";
import EventPublicationBoundary from '@/components/EventPublicationBoundary';
import curatedEvents from '@/data/curated-events.json';
import {liveEventDeadlines} from '@/lib/event-publication.mjs';

export const metadata: Metadata = {
  ...(publisher ? {other: {'google-adsense-account':'ca-'+publisher}} : {}),
  manifest: '/weekend.webmanifest?v=2',
  icons: { apple: '/weekend-type-180.png', icon: '/weekend-type-192.png' },
  appleWebApp: { capable:true, title:SITE.name },
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} · 전국 무료 전시·공연 정보`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  alternates: { types: { 'application/rss+xml': experienceFeedUrl } },
  keywords: [
    "무료 전시",
    "무료 공연",
    "무료 문화행사",
    "전시회",
    "주말 나들이",
    "아이와 갈만한 곳",
    "전국 전시",
    "문화행사 일정",
  ],
  openGraph: {
    type: "website",
    siteName: SITE.name,
    // Let Next inherit each page's own title/description instead of the home copy.
    images: [{ url: "/opengraph-image?v=20260908" }],
    locale: "ko_KR",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    alternateName: SITE.nameEn,
    url: SITE.url,
    inLanguage: "ko-KR",
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: SITE.url,
    email: SITE.email,
  };
  return (
    <html lang="ko">
      <body className="bg-white font-sans antialiased">
        {/* Keep the one-shot mobile install event even if it precedes hydration. */}
        <script dangerouslySetInnerHTML={{__html: `
          if (/Android|Mobi/i.test(navigator.userAgent) && !window.weekendInstallListener) {
            window.weekendInstallListener = true;
            window.addEventListener('beforeinstallprompt', function (event) {
              if (matchMedia('(display-mode: standalone)').matches) return;
              event.preventDefault();
              window.weekendInstall = event;
            });
            window.addEventListener('appinstalled', function () {
              delete window.weekendInstall;
              window.weekendInstalled = true;
            });
          }
        `}} />
        <DeferredFonts />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
        {/* 게임 상세는 집중 화면(헤더·푸터 숨김), 그 외는 사이트 크롬 유지 */}
        <RenderDateProvider day={todayYmd()}>
        <EventPublicationBoundary deadlines={liveEventDeadlines(curatedEvents.events)}/>
        <ChromeGate header={<Header />} footer={<Footer />}>
          {children}
        </ChromeGate>
        </RenderDateProvider>
        <Analytics />
      </body>
    </html>
  );
}
