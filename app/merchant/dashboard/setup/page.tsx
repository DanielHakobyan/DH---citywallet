"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { PageTransition } from "@/components/page-transition";
import { AuthGuard } from "@/components/auth-guard";
import { MapPin, Target, Clock, Tag, CheckCircle2 } from "lucide-react";

const categories = ["coffee", "food", "shopping", "drinks", "wellness", "sports"];
const timeBlocks = ["Morning", "Lunch", "Afternoon", "Evening"];
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const customerTypes = ["Student", "Young Professional", "Families", "Tourists", "Office Workers"];
const items = ["Hot drinks", "Cold drinks", "Food", "Services", "Products"];

export default function MerchantSetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [merchantId, setMerchantId] = useState<string | null>(null);

  useEffect(() => {
    const id = localStorage.getItem("citywallet-merchant-id");
    if (id) setMerchantId(id);
    else router.push("/merchant/login");
  }, [router]);

  const [form, setForm] = useState({
    category: "coffee",
    city: "Stuttgart",
    address: "",
    lat: "",
    lng: "",
    targetCustomers: [] as string[],
    customerNote: "",
    quietTimeBlocks: [] as string[],
    quietDays: [] as string[],
    maxDiscount: 15,
    includedItems: [] as string[],
    specialHook: ""
  });

  const getLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setForm(s => ({ ...s, lat: pos.coords.latitude.toString(), lng: pos.coords.longitude.toString() })),
      () => toast.error("Could not get location")
    );
  };

  const submit = async () => {
    if (!merchantId) return;
    setLoading(true);
    
    // Build AI profile
    const merchant_profile = `This is a ${form.category} in ${form.city}. They want to attract ${form.targetCustomers.join(", ")}. Their quiet hours are ${form.quietTimeBlocks.join(", ")} on ${form.quietDays.join(", ")}. They can offer up to ${form.maxDiscount}% discount on ${form.includedItems.join(", ")}. Special note: ${form.specialHook}.`;

    const { error } = await supabase.from("merchants").update({
      category: form.category,
      city: form.city,
      address: form.address,
      lat: Number(form.lat) || 48.7758,
      lng: Number(form.lng) || 9.1829,
      rule: merchant_profile
    }).eq("id", merchantId);

    if (error) {
      toast.error("Failed to save setup");
      setLoading(false);
      return;
    }
    
    toast.success("Business activated!");
    router.push("/merchant/dashboard");
  };

  const toggleArray = (arr: string[], val: string) => arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val];

  if (!merchantId) return null;

  return (
    <AuthGuard>
      <PageTransition>
        <main className="max-w-2xl mx-auto py-12 px-4">
          <div className="mb-8">
            <p className="text-sm font-bold text-amber-500 mb-2">STEP {step} OF 5</p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <div key={s} className={`h-2 flex-1 rounded-full transition ${step >= s ? "bg-amber-500" : "bg-white/10"}`} />
              ))}
            </div>
          </div>

          {step === 1 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="flex items-center gap-3"><MapPin className="text-amber-500" size={28} /><h1 className="text-3xl font-black">Where are you?</h1></div>
              <div>
                <label className="text-sm text-white/70 block mb-2">Category</label>
                <div className="flex flex-wrap gap-2">{categories.map((c) => <button key={c} onClick={() => setForm(s => ({ ...s, category: c }))} className={`px-4 py-2 rounded-xl border transition capitalize ${form.category === c ? "border-amber-500 bg-amber-500/20 text-amber-300" : "border-white/10 text-white/60"}`}>{c}</button>)}</div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-white/70 block mb-2">City</label>
                  <select className="w-full rounded-xl border border-white/10 bg-black/40 p-3" value={form.city} onChange={(e) => setForm(s => ({ ...s, city: e.target.value }))}><option>Stuttgart</option><option>Berlin</option><option>Munich</option></select>
                </div>
                <div>
                  <label className="text-sm text-white/70 block mb-2">Address</label>
                  <input className="w-full rounded-xl border border-white/10 bg-black/40 p-3" placeholder="Street Name 123" value={form.address} onChange={(e) => setForm(s => ({ ...s, address: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="text-sm text-white/70 block mb-2">Coordinates</label>
                <div className="flex gap-2 mb-2">
                  <input className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-sm" placeholder="Lat" value={form.lat} onChange={(e) => setForm(s => ({ ...s, lat: e.target.value }))} />
                  <input className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-sm" placeholder="Lng" value={form.lng} onChange={(e) => setForm(s => ({ ...s, lng: e.target.value }))} />
                </div>
                <button onClick={getLocation} className="text-sm text-amber-500 hover:text-amber-400">Use my browser location</button>
              </div>
              <button onClick={() => setStep(2)} className="w-full rounded-xl bg-amber-600 py-4 font-bold text-lg hover:bg-amber-500">Next Step</button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="flex items-center gap-3"><Target className="text-amber-500" size={28} /><h1 className="text-3xl font-black">Describe your ideal customer</h1></div>
              <div>
                <label className="text-sm text-white/70 block mb-2">Who do you want to attract?</label>
                <div className="flex flex-wrap gap-2">{customerTypes.map((c) => <button key={c} onClick={() => setForm(s => ({ ...s, targetCustomers: toggleArray(s.targetCustomers, c) }))} className={`px-4 py-2 rounded-xl border transition ${form.targetCustomers.includes(c) ? "border-amber-500 bg-amber-500/20 text-amber-300" : "border-white/10 text-white/60"}`}>{c}</button>)}</div>
              </div>
              <div>
                <label className="text-sm text-white/70 block mb-2">Anything specific? (optional)</label>
                <input className="w-full rounded-xl border border-white/10 bg-black/40 p-3" placeholder="e.g. People looking for a quiet place to work" value={form.customerNote} onChange={(e) => setForm(s => ({ ...s, customerNote: e.target.value }))} />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="px-6 py-4 rounded-xl bg-white/5">Back</button>
                <button onClick={() => setStep(3)} className="flex-1 rounded-xl bg-amber-600 py-4 font-bold text-lg hover:bg-amber-500">Next Step</button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="flex items-center gap-3"><Clock className="text-amber-500" size={28} /><h1 className="text-3xl font-black">When are your quiet hours?</h1></div>
              <div>
                <label className="text-sm text-white/70 block mb-2">Time Blocks</label>
                <div className="grid grid-cols-2 gap-2">{timeBlocks.map((c) => <button key={c} onClick={() => setForm(s => ({ ...s, quietTimeBlocks: toggleArray(s.quietTimeBlocks, c) }))} className={`p-4 rounded-xl border transition text-center ${form.quietTimeBlocks.includes(c) ? "border-amber-500 bg-amber-500/20 text-amber-300" : "border-white/10 text-white/60"}`}>{c}</button>)}</div>
              </div>
              <div>
                <label className="text-sm text-white/70 block mb-2">Days of Week</label>
                <div className="flex flex-wrap gap-2">{days.map((c) => <button key={c} onClick={() => setForm(s => ({ ...s, quietDays: toggleArray(s.quietDays, c) }))} className={`w-14 h-14 flex items-center justify-center rounded-xl border transition ${form.quietDays.includes(c) ? "border-amber-500 bg-amber-500/20 text-amber-300" : "border-white/10 text-white/60"}`}>{c}</button>)}</div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(2)} className="px-6 py-4 rounded-xl bg-white/5">Back</button>
                <button onClick={() => setStep(4)} className="flex-1 rounded-xl bg-amber-600 py-4 font-bold text-lg hover:bg-amber-500">Next Step</button>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="flex items-center gap-3"><Tag className="text-amber-500" size={28} /><h1 className="text-3xl font-black">What will you give to bring them in?</h1></div>
              <div className="bg-black/30 p-6 rounded-2xl border border-white/5">
                <div className="flex justify-between items-end mb-4">
                  <label className="text-sm text-white/70 block">Maximum Discount</label>
                  <span className="text-3xl font-black text-amber-400">Up to {form.maxDiscount}% off</span>
                </div>
                <input type="range" min="5" max="30" step="5" value={form.maxDiscount} onChange={(e) => setForm(s => ({ ...s, maxDiscount: Number(e.target.value) }))} className="w-full accent-amber-500" />
              </div>
              <div>
                <label className="text-sm text-white/70 block mb-2">What's included?</label>
                <div className="flex flex-wrap gap-2">{items.map((c) => <button key={c} onClick={() => setForm(s => ({ ...s, includedItems: toggleArray(s.includedItems, c) }))} className={`px-4 py-2 rounded-xl border transition ${form.includedItems.includes(c) ? "border-amber-500 bg-amber-500/20 text-amber-300" : "border-white/10 text-white/60"}`}>{c}</button>)}</div>
              </div>
              <div>
                <label className="text-sm text-white/70 block mb-2">Special Hook (optional)</label>
                <input className="w-full rounded-xl border border-white/10 bg-black/40 p-3" placeholder="e.g. Free phone charging, cozy seating, free wifi" value={form.specialHook} onChange={(e) => setForm(s => ({ ...s, specialHook: e.target.value }))} />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(3)} className="px-6 py-4 rounded-xl bg-white/5">Back</button>
                <button onClick={() => setStep(5)} className="flex-1 rounded-xl bg-amber-600 py-4 font-bold text-lg hover:bg-amber-500">Review</button>
              </div>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="flex items-center gap-3"><CheckCircle2 className="text-green-500" size={28} /><h1 className="text-3xl font-black">Review & Activate</h1></div>
              <div className="surface p-6 space-y-4">
                <div><p className="text-xs text-white/50 uppercase">Category & Location</p><p>{form.category} in {form.city}</p></div>
                <div><p className="text-xs text-white/50 uppercase">Target Audience</p><p>{form.targetCustomers.join(", ") || "Anyone"}</p></div>
                <div><p className="text-xs text-white/50 uppercase">Quiet Hours</p><p>{form.quietTimeBlocks.join(", ")} on {form.quietDays.join(", ")}</p></div>
                <div><p className="text-xs text-white/50 uppercase">Offer Config</p><p>Up to {form.maxDiscount}% off {form.includedItems.join(", ")}</p></div>
                {form.specialHook && <div><p className="text-xs text-white/50 uppercase">Special Hook</p><p>{form.specialHook}</p></div>}
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(4)} className="px-6 py-4 rounded-xl bg-white/5">Back</button>
                <button onClick={submit} className="flex-1 rounded-xl bg-gradient-to-r from-amber-600 to-green-500 py-4 font-bold text-lg text-white shadow-lg shadow-amber-500/20">{loading ? "Activating..." : "Activate My Business"}</button>
              </div>
            </motion.div>
          )}
        </main>
      </PageTransition>
    </AuthGuard>
  );
}
