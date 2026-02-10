import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AntdProvider } from "@/lib/AntdRegistry";
import { QueryProvider } from "@/providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "NexCart Admin - Management Portal",
  description: "Internal management portal for NexCart E-commerce platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        <QueryProvider>
          <AntdProvider>{children}</AntdProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
