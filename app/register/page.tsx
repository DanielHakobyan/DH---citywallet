"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { PageTransition } from "@/components/page-transition";
import { ArrowRight, ArrowLeft, Check, Loader2, MapPin, Target, Shield, Heart } from "lucide-react";
import Link from "next/link";

const personas = ["student", "commuter", "tourist", "local", "business"] as const;
const categories = ["coffee", "food", "shopping", "drinks", "wellness", "sports"];

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  const [form, setForm] = useState({ name: "", email: "", password: "", locationConsent: false });
  const [persona, setPersona] = useState<(typeof personas)[number]>("local");
  const [selected, setSelected] = useState<string[]>(["coffee", "food"]);
  const [city, setCity] = useState("Stuttgart");

  const submit = async () => {
    if (!form.locationConsent) {
      toast.error("Please enable location context to receive dynamic offers.");
      return;
    }

    setLoading(true);
    const { data: authData, error } = await supabase.auth.signUp({ email: form.email, password: form.password });
    
    if (error || !authData?.user || !authData?.session) {
      toast.error(error?.message ?? "Cannot create user. Email may already be in use.");
      setLoading(false);
      return;
    }

    const res = await fetch("/api/register-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: authData.user.id,
        email: form.email,
        name: form.name,
        persona,
        location_consent: form.locationConsent,
        preferences: { categories: selected, city }
      })
    });
    
    const resData = await res.json();
    if (resData.error) {
      toast.error("Database error: " + resData.error);
      setLoading(false);
      return;
    }
    
    localStorage.setItem("citywallet-user-id", resData.user.id);
    toast.success("Account created successfully!");
    router.push("/dashboard");
  };

  const nextStep = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (step === 1 && (!form.name || !form.email || !form.password)) {
      toast.error("Please fill in all account details.");
      return;
    }
    setStep(s => Math.min(3, s + 1));
  };

  return (
    <PageTransition>
      <main className="min-h-[calc(100vh-80px)] flex items-center justify-center p-4">
        <div className="w-full max-w-xl mx-auto">
          
          <div className="text-center mb-10">
            <h1 className="text-4xl font-black mb-3">Join CityWallet</h1>
            <p className="text-white/60">Unlock personalized local deals engineered for your day.</p>
          </div>

          <div className="mb-8 flex justify-between items-center px-2">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex-1 flex items-center">
                <div 
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-500
                    ${step > s ? 'bg-violet-500 text-white shadow-[0_0_15px_rgba(139,92,246,0.5)]' : 
                      step === s ? 'bg-white text-black ring-4 ring-violet-500/30' : 
                      'bg-white/10 text-white/40'}`}
                >
                  {step > s ? <Check size={18} /> : s}
                </div>
                {s < 3 && (
                  <div className={`flex-1 h-1 mx-2 rounded-full transition-all duration-500 ${step > s ? 'bg-violet-500/50' : 'bg-white/10'}`} />
                )}
              </div>
            ))}
          </div>

          <div className="surface glass p-8 sm:p-10 rounded-[40px] shadow-2xl shadow-violet-500/10 border border-white/10 relative overflow-hidden">
            <div className="absolute -top-32 -right-32 w-64 h-64 bg-violet-600/20 blur-[80px] rounded-full pointer-events-none" />
            
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.form 
                  key="step1"
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                  onSubmit={nextStep}
                  className="space-y-5 relative z-10"
                >
                  <div className="flex items-center gap-2 mb-6">
                    <div className="bg-violet-500/20 p-2 rounded-xl"><Target size={20} className="text-violet-400" /></div>
                    <h2 className="text-2xl font-bold">The Basics</h2>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-medium text-white/60 uppercase tracking-wider pl-1 mb-1.5 block">Full Name</label>
                      <input className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5 focus:border-violet-500 focus:bg-white/5 focus:outline-none transition-all placeholder:text-white/20" placeholder="John Doe" value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} required />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-white/60 uppercase tracking-wider pl-1 mb-1.5 block">Email</label>
                      <input className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5 focus:border-violet-500 focus:bg-white/5 focus:outline-none transition-all placeholder:text-white/20" placeholder="john@example.com" type="email" value={form.email} onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} required />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-white/60 uppercase tracking-wider pl-1 mb-1.5 block">Password</label>
                      <input className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5 focus:border-violet-500 focus:bg-white/5 focus:outline-none transition-all placeholder:text-white/20" placeholder="••••••••" type="password" value={form.password} onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))} required />
                    </div>
                  </div>

                  <button type="submit" className="w-full flex items-center justify-center gap-2 rounded-2xl bg-white text-black hover:bg-white/90 py-4 font-bold transition-all mt-6">
                    Next Step <ArrowRight size={18} />
                  </button>
                </motion.form>
              )}

              {step === 2 && (
                <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="bg-fuchsia-500/20 p-2 rounded-xl"><Heart size={20} className="text-fuchsia-400" /></div>
                    <h2 className="text-2xl font-bold">Your Preferences</h2>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/60 uppercase tracking-wider pl-1 mb-2 block">Primary City</label>
                    <div className="relative">
                      <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                      <select className="w-full rounded-2xl border border-white/10 bg-black/40 pl-11 pr-4 py-3.5 appearance-none focus:border-violet-500 focus:outline-none transition-all" value={city} onChange={(e) => setCity(e.target.value)}>
                        <option>Stuttgart</option>
                        <option>Berlin</option>
                        <option>Munich</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-white/60 uppercase tracking-wider pl-1 mb-2 block">Current Vibe</label>
                    <div className="flex flex-wrap gap-2">
                      {personas.map((p) => (
                        <button key={p} onClick={() => setPersona(p)} className={`rounded-xl border px-4 py-2.5 capitalize text-sm font-medium transition-all duration-300 ${persona === p ? "border-violet-500 bg-violet-500/20 text-white shadow-[0_0_15px_rgba(139,92,246,0.2)]" : "border-white/10 text-white/50 hover:bg-white/10 hover:text-white"}`}>
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-white/60 uppercase tracking-wider pl-1 mb-2 block">Interests</label>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((c) => (
                        <button key={c} onClick={() => setSelected((v) => (v.includes(c) ? v.filter((x) => x !== c) : [...v, c]))} className={`rounded-full border px-4 py-2 text-sm font-medium transition-all duration-300 ${selected.includes(c) ? "border-fuchsia-500 bg-fuchsia-500/20 text-white shadow-[0_0_15px_rgba(217,70,239,0.2)]" : "border-white/5 bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"}`}>
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-white/10">
                    <button onClick={() => setStep(1)} className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all">
                      <ArrowLeft size={20} />
                    </button>
                    <button onClick={() => setStep(3)} className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-white text-black py-4 font-bold hover:bg-white/90 transition-all">
                      Next Step <ArrowRight size={18} />
                    </button>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="bg-emerald-500/20 p-2 rounded-xl"><Shield size={20} className="text-emerald-400" /></div>
                    <h2 className="text-2xl font-bold">Permissions</h2>
                  </div>

                  <p className="text-white/60 text-sm leading-relaxed mb-6">
                    CityWallet uses live context—like weather, time of day, and location—to generate hyper-specific offers engineered just for you. Your data never leaves the app and is strictly used to query offers.
                  </p>

                  <div className={`p-5 rounded-2xl border transition-all duration-300 cursor-pointer ${form.locationConsent ? 'bg-violet-500/10 border-violet-500/30 shadow-[0_0_20px_rgba(139,92,246,0.1)]' : 'bg-black/40 border-white/10 hover:bg-white/5'}`} onClick={() => setForm(s => ({ ...s, locationConsent: !s.locationConsent }))}>
                    <div className="flex items-start gap-4">
                      <div className={`w-6 h-6 rounded-md flex items-center justify-center mt-0.5 transition-colors ${form.locationConsent ? 'bg-violet-500 text-white' : 'bg-white/10 text-transparent'}`}>
                        <Check size={14} strokeWidth={3} />
                      </div>
                      <div>
                        <p className="font-bold text-white mb-1">Enable live context</p>
                        <p className="text-xs text-white/50 leading-relaxed">I consent to using my approximate location and environmental signals to generate AI offers.</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-6 border-t border-white/10">
                    <button onClick={() => setStep(2)} className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all">
                      <ArrowLeft size={20} />
                    </button>
                    <button 
                      onClick={submit} 
                      disabled={loading || !form.locationConsent}
                      className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-500 hover:from-violet-500 hover:to-fuchsia-400 py-4 font-bold text-white shadow-lg shadow-violet-500/25 transition-all disabled:opacity-50 disabled:grayscale"
                    >
                      {loading ? <><Loader2 size={20} className="animate-spin" /> Finalizing...</> : "Complete Account"}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            
            <div className="mt-8 text-center pt-6 relative z-10">
              <p className="text-white/50 text-sm">
                Already have an account? <Link href="/login" className="text-violet-400 font-bold hover:text-violet-300 ml-1">Login here</Link>
              </p>
            </div>
          </div>

        </div>
      </main>
    </PageTransition>
  );
}
