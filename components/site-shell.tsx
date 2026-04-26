"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { LayoutDashboard, History, Store, LogOut, Wallet } from "lucide-react";
import { NotificationBell } from "./notification-bell";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authed, setAuthed] = useState(false);
  const [role, setRole] = useState<"user" | "merchant" | "none">("none");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setAuthed(Boolean(data.session)));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthed(Boolean(session));
    });
    if (typeof window !== "undefined") {
      if (localStorage.getItem("citywallet-merchant-id")) setRole("merchant");
      else if (localStorage.getItem("citywallet-user-id")) setRole("user");
    }
    return () => subscription.unsubscribe();
  }, [pathname]);

  const userNav = [
    { href: "/dashboard", label: "Offers", icon: LayoutDashboard },
    { href: "/history", label: "History", icon: History },
    { href: "/profile/privacy", label: "Privacy", icon: Wallet },
  ];
  const merchantNav = [
    { href: "/merchant/dashboard", label: "Dashboard", icon: Store },
  ];
  const navItems = role === "user" ? userNav : role === "merchant" ? merchantNav : [];

  const isAuthPage = ["/login", "/register", "/merchant/login", "/merchant/register"].some(p => pathname.startsWith(p));

  return (
    <div className="min-h-screen flex flex-col">
      {/* Topbar */}
      <header className="sticky top-0 z-50">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-3.5">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-7 h-7 rounded-[9px] bg-gradient-to-br from-violet-500 to-violet-700 flex items-center justify-center shadow-lg shadow-violet-500/30 group-hover:shadow-violet-500/50 transition">
              <Wallet size={14} className="text-white" />
            </div>
            <span className="text-[15px] font-bold tracking-tight">CityWallet</span>
          </Link>

          {/* Nav pills */}
          {!isAuthPage && authed && navItems.length > 0 && (
            <nav className="hidden md:flex items-center gap-1 rounded-2xl glass p-1">
              {navItems.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-medium transition-all duration-200
                      ${active ? "text-white" : "text-white/50 hover:text-white/80"}`}
                  >
                    {active && (
                      <motion.div
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-xl bg-white/10"
                        transition={{ type: "spring", stiffness: 400, damping: 35 }}
                      />
                    )}
                    <Icon size={14} className="relative" />
                    <span className="relative">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {authed ? (
              <>
                <NotificationBell />
                <button
                  onClick={async () => {
                    await supabase.auth.signOut();
                    localStorage.removeItem("citywallet-user-id");
                    localStorage.removeItem("citywallet-merchant-id");
                    router.push("/");
                  }}
                  className="btn btn-ghost py-2 px-3 text-[13px]"
                >
                  <LogOut size={14} />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </>
            ) : (
              !isAuthPage && (
                <Link href="/login" className="btn btn-ghost py-2 px-4 text-[13px]">
                  Sign in
                </Link>
              )
            )}
          </div>
        </div>

        {/* Hairline separator */}
        <div className="h-px bg-gradient-to-r from-transparent via-white/8 to-transparent" />
      </header>

      {/* Page content */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-5 py-8">
        {children}
      </main>
    </div>
  );
}
