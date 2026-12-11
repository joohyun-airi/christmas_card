import type { Metadata, Viewport } from "next";
import { Gowun_Batang, Nanum_Pen_Script, Noto_Sans_KR } from "next/font/google";
import "./globals.css";

// 한글 글리프는 unicode-range 조각으로 필요한 것만 받는다. preload는 라틴 조각만.
const serifKr = Gowun_Batang({ variable: "--font-serif-kr", weight: ["400", "700"], subsets: ["latin"], display: "swap" });
const pen = Nanum_Pen_Script({ variable: "--font-pen-src", weight: "400", subsets: ["latin"], display: "swap" });
const sansKr = Noto_Sans_KR({ variable: "--font-sans-kr", subsets: ["latin"], display: "swap" });

// 링크 미리보기 이미지에 절대 주소가 필요하다. 직접 도메인을 쓰면 NEXT_PUBLIC_SITE_URL로, 아니면 Vercel 운영 주소를 쓴다.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const description = "팀이 함께 인사말을 남기는 크리스마스 롤링페이퍼예요. 링크를 받은 사람만 볼 수 있어요.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "크리스마스 롤링페이퍼",
  description,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: { type: "website", locale: "ko_KR", siteName: "크리스마스 롤링페이퍼", title: "크리스마스 롤링페이퍼", description },
  twitter: { card: "summary_large_image", title: "크리스마스 롤링페이퍼", description },
};

export const viewport: Viewport = {
  themeColor: "#b3261e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${serifKr.variable} ${pen.variable} ${sansKr.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
