"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileCheck2,
  Award,
  CreditCard,
  User,
  LogOut,
  Sparkles,
  Menu,
  X,
  ChevronDown,
  ShieldCheck
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand";
import { NameDialog } from "@/components/auth/NameDialog";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  needsName?: boolean;
}

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [askName, setAskName] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (res) => {
        if (res.ok) return res.json();
        const body = await res.json().catch(() => null);
        // An unverified email ends the session; signing in again asks for the code.
        if (body?.code === "EMAIL_VERIFICATION_REQUIRED") {
          window.location.replace(`/login?verify=1&callbackUrl=${encodeURIComponent(window.location.pathname)}`);
        }
        return null;
      })
      .then((data) => {
        if (data?.user) {
          setCurrentUser(data.user);
          // Old accounts saved with a placeholder name ("test") are asked once per visit.
          if (data.user.needsName && !sessionStorage.getItem("name-prompt-dismissed")) setAskName(true);
        }
      })
      .catch(() => {});

    // Account settings broadcasts name changes so the header updates immediately.
    const onProfile = (e: Event) => {
      const name = (e as CustomEvent<{ name?: string }>).detail?.name;
      if (name) setCurrentUser((u) => (u ? { ...u, name, needsName: false } : u));
    };
    window.addEventListener("profile-updated", onProfile);
    return () => window.removeEventListener("profile-updated", onProfile);
  }, []);

  // Close user dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  // Concise, clean navigation items
  const navLinks = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Mock Tests", href: "/tests", icon: FileCheck2 },
    { label: "Results", href: "/results", icon: Award },
    { label: "Plan & Billing", href: "/checkout", icon: CreditCard },
  ];

  return (
    <div className="app-shell app-canvas min-h-screen text-stone-900 flex flex-col font-sans">
      <NameDialog
        open={askName}
        onDone={(name) => {
          setAskName(false);
          if (!name) sessionStorage.setItem("name-prompt-dismissed", "1");
        }}
      />
      {/* Top navigation */}
      <header className="sticky top-0 z-40 border-b border-[#ebe7e1] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[68px]">
            
            {/* Left: Brand Identity */}
            <div className="flex h-full items-center gap-8 lg:gap-10">
              <BrandLogo href="/dashboard" size={30} />

              {/* Desktop navigation: underlined tabs */}
              <nav className="hidden h-full items-stretch gap-7 md:flex">
                {navLinks.map((item) => {
                  const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`-mb-px flex items-center border-b-2 text-[14px] font-medium transition-colors ${
                        isActive ? "border-accent-500 text-brand-950" : "border-transparent text-[#5a5145] hover:text-brand-950"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Right: Actions & User Dropdown */}
            <div className="flex items-center gap-3">
              {currentUser?.role === "ADMIN" && (
                <Link 
                  href="/admin" 
                  className="hidden lg:flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-brand-50 text-brand-800 border border-brand-100 hover:bg-brand-100/80 transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-brand-700" />
                  Admin
                </Link>
              )}

              {/* User Menu Dropdown */}
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="group flex items-center gap-2.5 rounded-md p-1 pr-2 transition hover:bg-[#f5f3ef]"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-900 text-[11px] font-semibold text-white">
                    {currentUser?.name ? currentUser.name.split(" ").filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase() : <User className="w-3.5 h-3.5" />}
                  </div>
                  <div className="hidden sm:flex flex-col text-left leading-none">
                    <span className="text-xs font-semibold text-stone-800 max-w-[120px] truncate">
                      {currentUser?.name || "Student"}
                    </span>
                    <span className="text-[10px] text-stone-400 max-w-[120px] truncate mt-0.5">
                      {currentUser?.email || "Account"}
                    </span>
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-stone-400 group-hover:text-stone-600 transition-transform ${userMenuOpen ? "rotate-180" : ""}`} />
                </button>

                {/* Profile Dropdown Menu */}
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl shadow-stone-900/10 border border-stone-200/90 py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-3.5 py-2.5 border-b border-stone-100">
                      <p className="text-xs font-semibold text-stone-900 truncate">{currentUser?.name || "Student"}</p>
                      <p className="text-[11px] text-stone-500 truncate">{currentUser?.email || ""}</p>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/account"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 hover:text-brand-700 transition"
                      >
                        <User className="w-4 h-4 text-stone-400" />
                        Profile & settings
                      </Link>

                      <Link
                        href="/account#verification"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 hover:text-brand-700 transition"
                      >
                        <ShieldCheck className="w-4 h-4 text-stone-400" />
                        Verification
                      </Link>
                    </div>

                    <div className="pt-1 border-t border-stone-100">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50/80 transition"
                      >
                        <LogOut className="w-4 h-4 text-red-500" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile Hamburger toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-stone-600 hover:bg-stone-100 rounded-xl"
                aria-label="Toggle Navigation"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile dropdown drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white/98 backdrop-blur-md border-b border-stone-200 px-4 pt-2 pb-4 space-y-1 animate-in fade-in duration-150">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
                    isActive ? "bg-brand-50 text-brand-800" : "text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-brand-700" : "text-stone-400"}`} />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/account"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              <User className="w-4 h-4 text-stone-400" />
              Security & Account
            </Link>
            {currentUser?.role === "ADMIN" && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-brand-800 bg-brand-50"
              >
                <Sparkles className="w-4 h-4 text-brand-700" />
                Switch to Admin Portal
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-stone-200/80 mt-auto py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-stone-500 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© {new Date().getFullYear()} Educhase. An independent mock-test resource, not affiliated with the Bar Council of India.</p>
          <div className="flex gap-4">
            <Link href="/account" className="hover:text-stone-700">Account</Link>
            <Link href="/privacy" className="hover:text-stone-700">Privacy</Link>
            <Link href="/terms" className="hover:text-stone-700">Terms</Link>
            <a href="mailto:support@educhase.com" className="hover:text-stone-700">Contact support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
