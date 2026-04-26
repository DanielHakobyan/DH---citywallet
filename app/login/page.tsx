"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { PageTransition } from "@/components/page-transition";
import { motion } from "framer-motion";
import { Brain, Compass, ShieldCheck, Zap, ArrowRight, Loader2, Wallet } from "lucide-react";
import Link from "next/link";

const perks = [
  { icon: Brain,       label: "AI-generated live offers" },
  { icon: Compass,     label: "City-level proximity matching" },
  { icon: Zap,         label: "One-tap instant redemption" },
  { icon: ShieldCheck, label: "Privacy by design" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!email || !password) { toast.error("Please fill in all fields."); return; }
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data?.user) {
      toast.error(error?.message ?? "Login failed.");
      setLoading(false);
      return;
    }

    const roleRes = await fetch("/api/check-role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: data.user.id, email: data.user.email }),
    });
    const roleData = await roleRes.json();

    if (roleData.role === "user") {
      localStorage.setItem("citywallet-user-id", roleData.id);
      localStorage.removeItem("citywallet-merchant-id");
      toast.success("Welcome back!");
      router.push("/dashboard");
      return;
    }
    if (roleData.role === "merchant") {
      localStorage.setItem("citywallet-merchant-id", roleData.id);
      localStorage.removeItem("citywallet-user-id");
      router.push("/merchant/dashboard");
      return;
    }
    toast.error("Account not found. Please register.");
    setLoading(false);
  };

  return (
    <PageTransition>
      <main className="min-h-[calc(100dvh-72px)] flex items-center justify-center p-4">
        <div className="w-full max-w-4xl grid lg:grid-cols-[1fr_420px] gap-6 items-stretch">

          {/* Left — ambient info panel */}
          <motion.section
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, ease: [0.22,1,0.36,1] }}
            className="hidden lg:flex flex-col justify-between relative overflow-hidden rounded-[28px] p-10"
            style={{ background: "linear-gradient(145deg, rgba(124,58,237,0.14) 0%, rgba(124,58,237,0.04) 100%)", border: "1px solid rgba(124,58,237,0.2)" }}
          >
            <div className="absolute -top-12 -right-12 w-64 h-64 rounded-full bg-violet-600/25 blur-[90px]" />
            <div className="absolute -bottom-12 -left-12 w-64 h-64 rounded-full bg-fuchsia-600/15 blur-[90px]" />

            <div className="relative">
              <div className="flex items-center gap-2 mb-8">
                <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-violet-500 to-violet-700 flex items-center justify-center">
                  <Wallet size={15} className="text-white" />
                </div>
                <span className="font-bold text-[15px]">CityWallet</span>
              </div>
              <h1 className="title gradient-text mb-3">
                Deals that find you,<br />not the other way.
              </h1>
              <p className="text-white/45 text-[14px] leading-relaxed">
                Sign in to let our AI match you with the perfect local offer for right now.
              </p>
            </div>

            <div className="relative space-y-2.5">
              {perks.map((p, i) => (
                <motion.div
                  key={p.label}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.08 }}
                  className="flex items-center gap-3 glass rounded-[14px] px-4 py-3"
                >
                  <div className="w-8 h-8 rounded-xl bg-violet-500/15 flex items-center justify-center flex-shrink-0">
                    <p.icon size={15} className="text-violet-400" />
                  </div>
                  <span className="text-[13px] font-medium text-white/80">{p.label}</span>
                </motion.div>
              ))}
            </div>
          </motion.section>

          {/* Right — form */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.55, ease: [0.22,1,0.36,1] }}
            className="flex flex-col justify-center"
          >
            <div className="glass rounded-[28px] p-8 sm:p-10">
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-1.5 tracking-tight">Welcome back</h2>
                <p className="text-white/45 text-[14px]">Enter your credentials to continue.</p>
              </div>

              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label className="label">Email address</label>
                  <input
                    className="input"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    required
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Password</label>
                  <input
                    className="input"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    required
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <button type="submit" disabled={loading} className="btn btn-primary w-full py-3.5 mt-2">
                  {loading ? (
                    <><Loader2 size={16} className="animate-spin" /> Signing in…</>
                  ) : (
                    <>Sign in <ArrowRight size={16} /></>
                  )}
                </button>
              </form>

              <div className="mt-7 pt-6 border-t border-white/8 flex items-center justify-between">
                <p className="text-white/40 text-[13px]">New to CityWallet?</p>
                <Link href="/register" className="text-[13px] font-semibold text-violet-400 hover:text-violet-300 transition flex items-center gap-1">
                  Create account <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </motion.section>

        </div>
      </main>
    </PageTransition>
  );
}
