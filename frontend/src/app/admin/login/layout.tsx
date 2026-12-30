import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Sign In",
  description: "Educhase administration portal.",
};

export default function AdminLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
