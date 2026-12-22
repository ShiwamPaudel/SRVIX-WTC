import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { PWARegister } from "@/components/pwa-register";
import { themeBootScript } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SRVIX - WTC",
  description: "Scalable Service Management System Made for your Business - Automate the Service Workflow",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon-srvix.png",
    shortcut: "/favicon-srvix.png",
    apple: "/favicon-srvix.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SRVIX",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#10212a" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The boot script sets data-theme before React hydrates, so the attribute differs from the server HTML on purpose.
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
        <PWARegister />
        <Toaster
          closeButton
          position="top-center"
          toastOptions={{
            classNames: {
              toast: "srvix-toast",
              title: "srvix-toast-title",
              description: "srvix-toast-description",
            },
          }}
        />
      </body>
    </html>
  );
}
