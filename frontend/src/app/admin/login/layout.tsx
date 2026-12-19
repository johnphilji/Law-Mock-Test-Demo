import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Sign In | EduAchieve",
  description: "EduAchieve administration portal.",
};

export default function AdminLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
