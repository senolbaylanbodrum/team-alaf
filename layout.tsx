import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { RegisterSW } from "@/components/pwa/RegisterSW";

export const metadata: Metadata = {
  title: "TEAM ALAF — Spor, Beslenme & AI Koç",
  description: "Antrenman, beslenme, AI asistan ve gerçek sosyal özelliklerle kişisel gelişim platformu.",
  manifest: "/manifest.json",
  icons: { icon: "/icons/favicon-32.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "TEAM ALAF" },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Tema, sayfa çizilmeden önce uygulanır (açık/koyu yanıp sönmesin). Sabit metin; kullanıcı girdisi içermez.
const THEME_INIT = `try{var t=localStorage.getItem("alaf-theme");if(t==="light")document.documentElement.setAttribute("data-theme","light");}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_INIT }} /></head>
      <body className="min-h-screen antialiased selection:bg-gold-500/30 selection:text-gold-300">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
