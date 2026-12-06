import type { Metadata } from "next";
import EscapeNavigator from "@/components/EscapeNavigator";
import SiteFooter from "@/components/SiteFooter";
import UnderwaterBackground from "@/components/UnderwaterBackground";
import { SITE_NAME } from "@/lib/site";
import { delaGothic, pretendard } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${pretendard.variable} ${delaGothic.variable}`}>
      <body>
        <UnderwaterBackground />
        <EscapeNavigator />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
