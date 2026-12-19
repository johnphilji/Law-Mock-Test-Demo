import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset Password | EduAchieve",
  description: "Set a new password for your EduAchieve account.",
};

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
