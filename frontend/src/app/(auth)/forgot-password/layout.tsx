import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forgot Password | EduAchieve",
  description: "Reset your EduAchieve account password.",
};

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
