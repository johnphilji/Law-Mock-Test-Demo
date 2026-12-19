import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Account | EduAchieve",
  description: "Register for EduAchieve to start preparing for the All India Bar Examination with mock tests and study materials.",
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
