"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { PageTransition } from "@/components/page-transition";
import { AuthGuard } from "@/components/auth-guard";

export default function RedeemPage({ params }: { params: { offer_id: string } }) {
  const router = useRouter();
  const [processing, setProcessing] = useState(false);
  const [offer, setOffer] = useState<{ token: string; headline: string; expires_at: string; merchants?: { business_name: string } } | null>(null);
  const [result, setResult] = useState<{ success: boolean; savedAmount: number; merchantName: string } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    supabase
      .from("offers")
      .select("token,headline,expires_at,merchants(business_name)")
      .eq("id", params.offer_id)
      .single()
      .then(({ data }) => setOffer(data as { token: string; headline: string; expires_at: string; merchants?: { business_name: string } } | null));
  }, [params.offer_id]);

  useEffect(() => {
    if (!offer?.expires_at) return;
    const id = window.setInterval(() => setSecondsLeft(Math.max(0, Math.floor((new Date(offer.expires_at).getTime() - Date.now()) / 1000))), 1000);
    return () => clearInterval(id);
  }, [offer?.expires_at]);

  const token = offer?.token ?? "";
  const shortToken = useMemo(() => (token ? `${token.slice(0, 8)}...${token.slice(-6)}` : ""), [token]);

  const redeem = async () => {
    if (!token) return;
    setProcessing(true);
    const res = await fetch("/api/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
    const payload = await res.json();
    if (payload?.error === "expired") {
      toast.error("This offer expired. Request a new one.");
      setProcessing(false);
      return;
    }
    setResult(payload);
    setProcessing(false);
    confetti({ particleCount: 140, spread: 70, origin: { x: 0.1, y: 0.7 } });
    confetti({ particleCount: 140, spread: 70, origin: { x: 0.9, y: 0.7 } });
  };

  if (result?.success) {
    return (
      <AuthGuard>
        <motion.main initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-4 pt-20 text-center">
          <motion.svg width="88" height="88" viewBox="0 0 120 120" className="mx-auto">
            <motion.circle cx="60" cy="60" r="54" fill="none" stroke="#22c55e" strokeWidth="8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} />
            <motion.path d="M35 63 L53 80 L86 44" fill="none" stroke="#22c55e" strokeWidth="8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2 }} />
          </motion.svg>
          <h2 className="text-3xl font-black">Offer Redeemed</h2>
          <p>You saved €{result.savedAmount}</p>
          <p className="text-white/70">Cashback credited to your Sparkasse account</p>
          <button onClick={() => router.push("/dashboard")} className="mt-2 rounded-2xl bg-white px-6 py-3 font-bold text-black">Back to Dashboard</button>
        </motion.main>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <PageTransition>
        <main className="space-y-4">
          <button onClick={() => router.back()} className="text-sm text-white/70">← Back</button>
          {!offer ? (
            <div className="glass h-44 animate-pulse rounded-3xl" />
          ) : (
            <>
              <div className="glass rounded-3xl p-4">
                <p className="text-xs text-white/60">{offer.merchants?.business_name}</p>
                <p className="font-semibold">{offer.headline}</p>
              </div>
              <div className="glass rounded-3xl p-4 text-center">
                <div className="mx-auto w-fit rounded-2xl bg-white p-4">
                  <QRCodeSVG value={token} size={220} />
                </div>
                <p className="mt-3 font-mono text-xs text-white/65">{shortToken}</p>
                <p className="text-xs text-white/70">Valid for {Math.max(0, Math.floor(secondsLeft / 60))} more minutes</p>
              </div>
              <p className="text-center text-sm text-white/60">Show this to the merchant</p>
              <div className="text-center text-xs text-white/40">or</div>
              <button onClick={redeem} className="w-full rounded-2xl bg-gradient-to-r from-violet-600 to-amber-500 py-3 font-bold">{processing ? "Processing..." : "Simulate Checkout"}</button>
            </>
          )}
        </main>
      </PageTransition>
    </AuthGuard>
  );
}
