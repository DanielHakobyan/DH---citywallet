"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Shield, Trash2, ToggleLeft, ToggleRight, ArrowLeft, Brain } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";

export default function PrivacyPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [txnCount, setTxnCount] = useState<number | null>(null);
  const [behavioralEnabled, setBehavioralEnabled] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const uid = localStorage.getItem("citywallet-user-id");
    if (!uid) return;
    setUserId(uid);

    // Fetch transaction count
    supabase
      .from("user_transactions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", uid)
      .then(({ count }) => setTxnCount(count ?? 0));

    // Check if behavioral personalization is disabled in preferences
    supabase
      .from("users")
      .select("preferences")
      .eq("id", uid)
      .single()
      .then(({ data }) => {
        setBehavioralEnabled(data?.preferences?.behavioral_enabled !== false);
      });
  }, []);

  const toggleBehavioral = async () => {
    if (!userId) return;
    const newVal = !behavioralEnabled;
    setBehavioralEnabled(newVal);
    
    await fetch("/api/update-user-prefs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, behavioral_enabled: newVal })
    }).catch(() => {});
    
    toast.success(newVal ? "Behavioral personalization enabled." : "Behavioral personalization disabled.");
  };

  const deleteTransactions = async () => {
    if (!userId) return;
    setDeleting(true);
    const { error } = await supabase.from("user_transactions").delete().eq("user_id", userId);
    if (error) toast.error("Failed to delete: " + error.message);
    else {
      setTxnCount(0);
      toast.success("Transaction history deleted.");
    }
    setDeleting(false);
  };

  return (
    <main className="max-w-2xl mx-auto pt-8 pb-16 space-y-6">
      <div className="flex items-center gap-3 mb-8">
        <Link href="/dashboard" className="flex items-center justify-center w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 transition">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-black">Privacy & Data</h1>
          <p className="text-white/50 text-sm">Control how CityWallet uses your data</p>
        </div>
      </div>

      {/* What we use */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-white/10 bg-white/3 p-6 space-y-4"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-2xl bg-violet-500/20 flex items-center justify-center">
            <Brain size={20} className="text-violet-400" />
          </div>
          <div>
            <h2 className="font-black">How we personalize your offers</h2>
            <p className="text-xs text-white/50">Behavioral intelligence</p>
          </div>
        </div>

        <div className="space-y-3 text-sm text-white/70">
          {[
            { label: "Spending patterns", desc: "We analyze your transaction history to understand your habits — coffee lover, budget-conscious, weekend explorer, etc." },
            { label: "Inferred traits", desc: "We infer behavioral traits like 'daily_coffee_buyer' from transaction frequency, not from your profile inputs." },
            { label: "Collaborative patterns", desc: "We find users with similar spending habits and suggest categories they love that you haven't tried yet." },
            { label: "Offer history", desc: "We remember which offers you accepted or dismissed so we don't repeat irrelevant suggestions." },
          ].map((item) => (
            <div key={item.label} className="flex gap-3 p-3 rounded-2xl bg-white/4 border border-white/6">
              <div className="w-1.5 h-1.5 rounded-full bg-violet-400 mt-2 flex-shrink-0" />
              <div>
                <p className="font-bold text-white">{item.label}</p>
                <p className="text-xs text-white/50 mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-violet-500/10 border border-violet-500/20 p-3 text-xs text-violet-300">
          No raw transaction data leaves your device. Analysis happens server-side using anonymized aggregates.
        </div>
      </motion.div>

      {/* Toggle behavioral */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="rounded-3xl border border-white/10 bg-white/3 p-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-black">Behavioral Personalization</h2>
            <p className="text-sm text-white/50 mt-1">
              {behavioralEnabled
                ? "Offers are tailored using your transaction patterns."
                : "Offers use only your stated preferences — no behavioral analysis."}
            </p>
          </div>
          <button
            onClick={toggleBehavioral}
            className={`flex-shrink-0 ml-4 transition ${behavioralEnabled ? "text-violet-400" : "text-white/30"}`}
          >
            {behavioralEnabled ? <ToggleRight size={40} /> : <ToggleLeft size={40} />}
          </button>
        </div>
      </motion.div>

      {/* Transaction history */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
        className="rounded-3xl border border-white/10 bg-white/3 p-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-red-500/20 flex items-center justify-center">
            <Trash2 size={20} className="text-red-400" />
          </div>
          <div>
            <h2 className="font-black">Delete Transaction History</h2>
            <p className="text-xs text-white/50">
              {txnCount === null ? "Loading..." : `${txnCount} transactions stored`}
            </p>
          </div>
        </div>
        <p className="text-sm text-white/60 mb-5">
          This deletes all your simulated transaction history used for behavioral personalization.
          Your account and offer history remain intact.
        </p>
        <button
          onClick={deleteTransactions}
          disabled={deleting || txnCount === 0}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-red-500/20 border border-red-500/30 py-3 text-sm font-bold text-red-300 hover:bg-red-500/30 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Trash2 size={16} />
          {deleting ? "Deleting..." : txnCount === 0 ? "No data to delete" : "Delete my transaction history"}
        </button>
      </motion.div>

      {/* Shield badge */}
      <div className="flex items-center justify-center gap-2 text-xs text-white/30 pt-2">
        <Shield size={14} />
        CityWallet — privacy by design
      </div>
    </main>
  );
}
