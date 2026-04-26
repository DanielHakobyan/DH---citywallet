"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { PageTransition } from "@/components/page-transition";
import { motion } from "framer-motion";
import { Brain, Compass, ShieldCheck, Zap, ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!email || !password) {
      toast.error("Please fill in all fields.");
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    
    if (error || !data?.user) {
      toast.error(error?.message ?? "Login failed. Please check your credentials.");
      setLoading(false);
      return;
    }

    const roleRes = await fetch("/api/check-role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: data.user.id, email: data.user.email })
    });
    
    const roleData = await roleRes.json();

    if (roleData.role === "user") {
      localStorage.setItem("citywallet-user-id", roleData.id);
      localStorage.removeItem("citywallet-merchant-id");
      toast.success("Welcome back to CityWallet!");
      router.push("/dashboard");
      return;
    }

    if (roleData.role === "merchant") {
      localStorage.setItem("citywallet-merchant-id", roleData.id);
      localStorage.removeItem("citywallet-user-id");
      toast.success("Redirecting to Merchant Dashboard...");
      router.push("/merchant/dashboard");
      return;
    }

    toast.error("Account details not found. Please register.");
    setLoading(false);
  };

  return (
    <PageTransition>
      <main className="min-h-[calc(100vh-80px)] flex items-center justify-center p-4">
        <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-8 items-center">
          
          {/* Left Column - Graphic/Info */}
          <section className="hidden lg:flex flex-col justify-center relative p-8 rounded-[40px] overflow-hidden bg-violet-900/10 border border-violet-500/20 h-full min-h-[500px]">
            <div className="absolute top-0 right-0 w-64 h-64 bg-violet-600/30 blur-[100px] rounded-full pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-fuchsia-600/20 blur-[100px] rounded-full pointer-events-none" />
            
            <div className="relative z-10 space-y-8">
              <div>
                <h1 className="text-4xl font-black mb-4 leading-tight bg-gradient-to-br from-white to-white/60 bg-clip-text text-transparent">
                  Deals that find <br /> you, not the <br /> other way around.
                </h1>
                <p className="text-white/60 text-lg max-w-md">
                  Login to your CityWallet and let our AI match you with the best localized offers right now.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  { icon: Brain, text: "AI-generated live offers" },
                  { icon: Compass, text: "City-level proximity matching" },
                  { icon: Zap, text: "One-tap instant redemption" },
                  { icon: ShieldCheck, text: "Total privacy and security" }
                ].map((item, i) => (
                  <motion.div 
                    key={item.text} 
                    initial={{ opacity: 0, x: -20 }} 
                    animate={{ opacity: 1, x: 0 }} 
                    transition={{ delay: i * 0.1 }} 
                    className="flex items-center gap-4 bg-black/40 backdrop-blur-md p-4 rounded-2xl border border-white/5"
                  >
                    <div className="bg-violet-500/20 p-2.5 rounded-xl text-violet-400">
                      <item.icon size={20} />
                    </div>
                    <p className="font-semibold text-white/90">{item.text}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* Right Column - Form */}
          <section className="flex flex-col justify-center max-w-md w-full mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }}
              className="surface glass p-8 sm:p-10 rounded-[40px] shadow-2xl shadow-violet-500/10 border border-white/10"
            >
              <div className="text-center mb-8">
                <h2 className="text-3xl font-black mb-2">Welcome Back</h2>
                <p className="text-white/60">Enter your details to access your offers.</p>
              </div>

              <form onSubmit={submit} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-white/80 pl-1">Email address</label>
                  <input 
                    className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5 focus:border-violet-500 focus:bg-white/5 focus:ring-4 focus:ring-violet-500/10 focus:outline-none transition-all duration-300 placeholder:text-white/30" 
                    placeholder="you@example.com" 
                    type="email"
                    value={email}
                    required
                    onChange={(e) => setEmail(e.target.value)} 
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-white/80 pl-1">Password</label>
                  <input 
                    className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5 focus:border-violet-500 focus:bg-white/5 focus:ring-4 focus:ring-violet-500/10 focus:outline-none transition-all duration-300 placeholder:text-white/30" 
                    placeholder="••••••••" 
                    type="password" 
                    value={password}
                    required
                    onChange={(e) => setPassword(e.target.value)} 
                  />
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-500 hover:from-violet-500 hover:to-fuchsia-400 py-4 font-bold shadow-lg shadow-violet-500/25 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:hover:scale-100"
                >
                  {loading ? (
                    <><Loader2 size={20} className="animate-spin" /> Authenticating...</>
                  ) : (
                    <>Login <ArrowRight size={20} /></>
                  )}
                </button>
              </form>

              <div className="mt-8 text-center pt-6 border-t border-white/10">
                <p className="text-white/60 text-sm mb-2">New to CityWallet?</p>
                <Link href="/register" className="inline-flex items-center gap-1 text-violet-400 hover:text-violet-300 font-bold transition-colors">
                  Create an account <ArrowRight size={16} />
                </Link>
              </div>
            </motion.div>
          </section>

        </div>
      </main>
    </PageTransition>
  );
}
