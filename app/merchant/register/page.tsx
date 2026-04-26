"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { PageTransition } from "@/components/page-transition";
import Link from "next/link";
import { Zap, Users, BarChart3, Store, ArrowRight, Loader2, StoreIcon } from "lucide-react";

export default function MerchantRegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    business_name: "",
    email: "",
    password: ""
  });

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!form.business_name || !form.email || !form.password) {
      toast.error("Please fill in all fields.");
      return;
    }

    setLoading(true);
    const { data: authData, error: authError } = await supabase.auth.signUp({ email: form.email, password: form.password });
    
    if (authError || !authData?.user || !authData?.session) {
      toast.error(authError?.message || "Registration failed. Email may already be in use.");
      setLoading(false);
      return;
    }
    
    const res = await fetch("/api/register-merchant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: authData.user.id,
        email: form.email,
        business_name: form.business_name
      })
    });
    
    const resData = await res.json();
    if (resData.error) {
      toast.error("Database error: " + resData.error);
      setLoading(false);
      return;
    }
      
    localStorage.setItem("citywallet-merchant-id", resData.merchant.id);
    toast.success("Merchant profile created! Let's get you set up.");
    router.push("/merchant/dashboard/setup");
  };

  return (
    <PageTransition>
      <main className="min-h-[calc(100vh-80px)] flex items-center justify-center p-4">
        <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-8 items-center">
          
          {/* Left Column - Graphic/Info */}
          <section className="hidden lg:flex flex-col justify-center relative p-8 rounded-[40px] overflow-hidden bg-amber-900/10 border border-amber-500/20 h-full min-h-[500px]">
            <div className="absolute top-0 right-0 w-64 h-64 bg-amber-600/20 blur-[100px] rounded-full pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-600/20 blur-[100px] rounded-full pointer-events-none" />
            
            <div className="relative z-10 space-y-8">
              <div>
                <h1 className="text-4xl font-black mb-4 leading-tight text-amber-500">
                  Grow your <br /> business with AI.
                </h1>
                <p className="text-white/60 text-lg max-w-md">
                  Register your business today. Connect directly with active users near you when they are ready to buy.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  { icon: Zap, text: "AI-driven customer matching" },
                  { icon: Users, text: "Reach active users instantly" },
                  { icon: BarChart3, text: "Track redemption rates" },
                  { icon: Store, text: "Fill quiet hours automatically" }
                ].map((item, i) => (
                  <motion.div 
                    key={item.text} 
                    initial={{ opacity: 0, x: -20 }} 
                    animate={{ opacity: 1, x: 0 }} 
                    transition={{ delay: i * 0.1 }} 
                    className="flex items-center gap-4 bg-black/40 backdrop-blur-md p-4 rounded-2xl border border-white/5"
                  >
                    <div className="bg-amber-500/20 p-2.5 rounded-xl text-amber-400">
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
              className="surface glass p-8 sm:p-10 rounded-[40px] shadow-2xl shadow-amber-500/10 border border-white/10 relative overflow-hidden"
            >
              <div className="absolute -top-32 -right-32 w-64 h-64 bg-amber-600/20 blur-[80px] rounded-full pointer-events-none" />
              
              <div className="text-center mb-8 relative z-10">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-500 mb-4">
                  <StoreIcon size={24} />
                </div>
                <h2 className="text-3xl font-black mb-2">Register Business</h2>
                <p className="text-white/60">Create your account to get started.</p>
              </div>

              <form onSubmit={submit} className="space-y-5 relative z-10">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/60 uppercase tracking-wider pl-1 block">Business Name</label>
                  <input 
                    className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5 focus:border-amber-500 focus:bg-white/5 focus:ring-4 focus:ring-amber-500/10 focus:outline-none transition-all duration-300 placeholder:text-white/30" 
                    placeholder="Cafe CityWallet" 
                    value={form.business_name}
                    required
                    onChange={(e) => setForm((s) => ({ ...s, business_name: e.target.value }))} 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/60 uppercase tracking-wider pl-1 block">Business Email</label>
                  <input 
                    className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5 focus:border-amber-500 focus:bg-white/5 focus:ring-4 focus:ring-amber-500/10 focus:outline-none transition-all duration-300 placeholder:text-white/30" 
                    placeholder="manager@cafe.com" 
                    type="email"
                    value={form.email}
                    required
                    onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} 
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/60 uppercase tracking-wider pl-1 block">Password</label>
                  <input 
                    className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5 focus:border-amber-500 focus:bg-white/5 focus:ring-4 focus:ring-amber-500/10 focus:outline-none transition-all duration-300 placeholder:text-white/30" 
                    placeholder="••••••••" 
                    type="password" 
                    value={form.password}
                    required
                    onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))} 
                  />
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-400 py-4 font-bold text-white shadow-lg shadow-amber-500/25 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:hover:scale-100 mt-2"
                >
                  {loading ? (
                    <><Loader2 size={20} className="animate-spin" /> Creating Account...</>
                  ) : (
                    <>Register Business <ArrowRight size={20} /></>
                  )}
                </button>
              </form>

              <div className="mt-8 text-center pt-6 border-t border-white/10 relative z-10">
                <p className="text-white/60 text-sm mb-2">Already registered?</p>
                <Link href="/merchant/login" className="inline-flex items-center gap-1 text-amber-500 hover:text-amber-400 font-bold transition-colors">
                  Login to your dashboard <ArrowRight size={16} />
                </Link>
              </div>
            </motion.div>
          </section>

        </div>
      </main>
    </PageTransition>
  );
}
