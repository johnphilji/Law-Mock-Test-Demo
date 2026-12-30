import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const display = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-display" });

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.educhase.com";
const description =
  "AIBE mock tests on a real exam-style screen: full-length mocks, sectional tests and topic drills across all 19 subjects, with instant scores and answer review.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Educhase | AIBE Mock Tests. Prepare. Analyze. Achieve.", template: "%s" },
  description,
  applicationName: "Educhase",
  openGraph: {
    type: "website",
    siteName: "Educhase",
    title: "Educhase | AIBE Mock Tests",
    description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: "Educhase | AIBE Mock Tests", description },
};

export const viewport: Viewport = {
  themeColor: "#310148",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.variable} ${display.variable} font-sans h-full bg-background text-foreground antialiased`}>
        {children}
      </body>
    </html>
  );
}
