import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Albert_Sans, JetBrains_Mono } from "next/font/google";
import { AntdProvider } from "@/lib/AntdRegistry";
import { QueryProvider } from "@/providers";
import "./globals.css";

const albertSans = Albert_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-albert-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "NexCart Badminton Admin — Operations Portal",
  description: "Internal management portal for NexCart Badminton Shop",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider signInUrl="/login" afterSignOutUrl="/login">
      <html lang="en">
        <body className={`${albertSans.variable} ${jetbrainsMono.variable}`}>
          <QueryProvider>
            <AntdProvider>{children}</AntdProvider>
          </QueryProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
