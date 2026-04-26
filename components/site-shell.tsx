"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Home, LayoutDashboard, History, Store, LogIn, LogOut } from "lucide-react";
import { NotificationBell } from "./notification-bell";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/history", label: "History", icon: History },
  { href: "/merchant/dashboard", label: "Merchant", icon: Store }
];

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

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0a0a0f]/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-xl font-black tracking-tight">CityWallet</Link>
          <nav className="hidden items-center gap-2 md:flex">
            {navItems.map((item) => {
              if (item.href.startsWith("/merchant") && role !== "merchant") return null;
              if ((item.href === "/dashboard" || item.href === "/history") && role !== "user") return null;
              
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link key={item.href} href={item.href} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${active ? "bg-violet-500/20 text-violet-200" : "text-white/70 hover:bg-white/5 hover:text-white"}`}>
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          {authed ? (
            <div className="flex items-center gap-2">
              <NotificationBell />
              <button
                onClick={async () => {
                  await supabase.auth.signOut();
                  localStorage.removeItem("citywallet-user-id");
                  localStorage.removeItem("citywallet-merchant-id");
                  router.push("/");
                }}
                className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-white/80 hover:bg-white/5 transition"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          ) : (
            <Link href="/login" className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-white/80">
              <LogIn size={16} />
              Login
            </Link>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
