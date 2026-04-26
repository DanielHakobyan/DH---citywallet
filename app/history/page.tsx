"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PageTransition } from "@/components/page-transition";
import { AuthGuard } from "@/components/auth-guard";
import { ChevronDown } from "lucide-react";

const dot = (status: string) => (status === "redeemed" ? "bg-green-400" : status === "accepted" ? "bg-amber-400" : "bg-zinc-500");

export default function HistoryPage() {
  const [offers, setOffers] = useState<any[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  useEffect(() => {
    const userId = localStorage.getItem("citywallet-user-id");
    if (!userId) return;
    supabase.from("offers").select("*, merchants(business_name)").eq("user_id", userId).order("generated_at", { ascending: false }).then(({ data }) => setOffers(data ?? []));
  }, []);
  return (
    <AuthGuard>
      <PageTransition>
        <main className="space-y-3">
          <h2 className="text-3xl font-black">Your Offer History</h2>
          {!offers.length ? (
            <div className="glass rounded-3xl p-8 text-center">
              <svg viewBox="0 0 120 90" className="mx-auto mb-3 h-20 w-28"><circle cx="24" cy="45" r="10" fill="#7c3aed" /><rect x="40" y="28" width="56" height="34" rx="10" fill="#ffffff22" /></svg>
              <p className="text-white/70">No offers yet. Go explore the city.</p>
            </div>
          ) : (
            offers.map((o) => (
              <div key={o.id} className="glass rounded-3xl p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${dot(o.status)}`} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{o.merchants?.business_name ?? "Merchant"} · {o.headline}</p>
                      <p className="text-xs text-white/45">{new Date(o.generated_at).toLocaleString()}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-white/10 px-2 py-1 text-xs">{o.status}</span>
                </div>
                <button className="mt-2 flex items-center gap-1 text-xs text-violet-300" onClick={() => setExpanded(expanded === o.id ? null : o.id)}><ChevronDown size={12} />Why you got this</button>
                {expanded === o.id && <pre className="mt-2 overflow-auto rounded-xl bg-black/30 p-2 text-xs">{JSON.stringify(o.context_used, null, 2)}</pre>}
              </div>
            ))
          )}
        </main>
      </PageTransition>
    </AuthGuard>
  );
}
