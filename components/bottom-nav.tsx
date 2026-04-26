"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/dashboard", icon: "🏠", label: "Home" },
  { href: "/dashboard", icon: "⚡", label: "Offers" },
  { href: "/history", icon: "🕐", label: "History" },
  { href: "/login", icon: "👤", label: "Profile" }
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-3 left-1/2 z-50 flex w-[360px] -translate-x-1/2 items-center justify-between rounded-2xl border border-white/10 bg-black/60 px-4 py-2 backdrop-blur-xl">
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link key={`${item.href}-${item.label}`} href={item.href} className={`flex items-center gap-1 rounded-xl px-2 py-1 transition ${active ? "bg-violet-500/20 text-violet-300" : "text-white/40"}`}>
            <span>{item.icon}</span>
            <span className={`text-xs ${active ? "block" : "hidden"}`}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
