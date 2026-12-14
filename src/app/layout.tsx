import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import ServiceWorkerRegistration from "./ServiceWorkerRegistration";

export const metadata: Metadata = {
  title: "PhotoGuessr",
  description: "Weekly photo challenges with friends.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "PhotoGuessr", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-icon-180.png" },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
};


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
