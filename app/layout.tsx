import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { getCurrentUser } from "@/lib/session";
import { Toaster } from "@/components/ui/sonner";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});
export const metadata: Metadata = {
  title: {
    default: "Taxedco | Tax Education & Consulting",
    template: "%s | Taxedco",
  },
  description:
    "Ruang belajar perpajakan Taxedco. Pelajari materi video, uji pemahaman, dan lanjutkan langkah profesional Anda.",
  icons: {
    icon: [
      {
        url: "/assets/brand/taxedco-mark.png",
        type: "image/png",
        sizes: "256x256",
      },
      { url: "/favicon.ico", sizes: "16x16 32x32" },
    ],
    shortcut: "/favicon.ico",
  },
  robots: { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  return (
    <html lang="id" suppressHydrationWarning className={jakarta.variable}>
      <body className="flex min-h-screen flex-col">
        <ThemeProvider>
          <a href="#main-content" className="skip-link">
            Lewati ke konten utama
          </a>
          <AppShell header={<SiteHeader user={user} />} footer={<SiteFooter />}>
            {children}
          </AppShell>
          <Toaster richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
