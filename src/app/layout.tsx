import type { Metadata, Viewport } from "next";
import "./globals.css";
import TabBar from "@/components/TabBar";
import SyncBoot from "@/components/SyncBoot";

export const metadata: Metadata = {
  title: "Roteiro de Viagem",
  description: "Roteiro pessoal, offline, sincronizado entre 2 iPhones.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Roteiro"
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png"
  }
};

export const viewport: Viewport = {
  themeColor: "#4F46E5",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen">
        <SyncBoot />
        <main className="max-w-2xl mx-auto pb-safe">
          {children}
        </main>
        <TabBar />
      </body>
    </html>
  );
}
