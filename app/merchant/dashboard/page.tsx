"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth-guard";
import { PageTransition } from "@/components/page-transition";
import { BarChart3, CheckCircle2, BadgePercent, Activity, Edit3, Plus, Sparkles, Zap, TrendingUp } from "lucide-react";
import { useContextSignals } from "@/hooks/use-context-signals";
import { LocalEvent } from "@/types";

export default function MerchantDashboard() {
  const [offers, setOffers] = useState<any[]>([]);
  const [rule, setRule] = useState("");
  const [category, setCategory] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [sample, setSample] = useState<any>(null);
  const [merchant, setMerchant] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const [lastMatch, setLastMatch] = useState<string | null>(null);
  const merchantId = typeof window !== "undefined" ? localStorage.getItem("citywallet-merchant-id") : null;
  const router = useRouter();
  const signals = useContextSignals(merchant?.city ?? "Stuttgart");

  useEffect(() => {
    if (!merchantId) return;
    supabase.from("offers").select("*, merchants(*)").eq("merchant_id", merchantId).then(({ data }) => setOffers(data ?? []));
    supabase.from("merchants").select("*").eq("id", merchantId).single().then(({ data }) => {
      if (data) {
        setMerchant(data);
        setRule(data.rule === "Pending setup" ? "" : data.rule ?? "");
        setCategory(data.category === "Pending" ? "food" : data.category ?? "food");
        setLat(data.lat ?? null);
        setLng(data.lng ?? null);
      }
    });
  }, [merchantId, router]);

  const stats = useMemo(() => {
    const total = offers.length;
    const accepted = offers.filter((o) => o.status === "accepted").length;
    const redeemed = offers.filter((o) => o.status === "redeemed").length;
    return { total, accepted, redeemed, rate: total ? Math.round((accepted / total) * 100) : 0 };
  }, [offers]);

  return (
    <AuthGuard>
      <PageTransition>
        <main className="mx-auto max-w-5xl space-y-8 pb-24 px-4 pt-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-4xl font-black bg-gradient-to-r from-white to-white/50 bg-clip-text text-transparent">
                {merchant?.business_name ? `${merchant.business_name} Dashboard` : "Merchant Dashboard"}
              </h2>
              <p className="text-white/60 mt-1">Manage your campaigns and view live AI offer performance.</p>
            </div>
            <button
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-amber-500 px-6 py-3 font-bold transition hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-violet-500/20"
              onClick={async () => {
                if (!merchantId || !signals) return;
                setIsGenerating(true);
                try {
                  const res = await fetch("/api/generate-offer?preview=true", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ merchantId, contextSignals: signals })
                  });
                  const data = await res.json();
                  if (data.error) throw new Error(data.error);
                  setSample(data);
                } catch (e: any) {
                  toast.error(e.message || "Failed to generate offer");
                } finally {
                  setIsGenerating(false);
                }
              }}
            >
              {isGenerating ? <Sparkles className="animate-spin" size={20} /> : <Sparkles size={20} />}
              {isGenerating ? "Generating..." : "Generate AI Offer"}
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }} className="surface glass p-5 rounded-3xl border border-white/5">
              <BarChart3 size={24} className="mb-3 text-violet-400" />
              <p className="text-sm text-white/60">Total Generated</p>
              <p className="text-3xl font-black mt-1">{stats.total}</p>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="surface glass bg-green-500/5 p-5 rounded-3xl border border-green-500/10">
              <CheckCircle2 size={24} className="mb-3 text-green-400" />
              <p className="text-sm text-green-100/60">Accepted</p>
              <p className="text-3xl font-black mt-1 text-green-100">{stats.accepted}</p>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="surface glass bg-amber-500/5 p-5 rounded-3xl border border-amber-500/10">
              <Activity size={24} className="mb-3 text-amber-400" />
              <p className="text-sm text-amber-100/60">Redeemed</p>
              <p className="text-3xl font-black mt-1 text-amber-100">{stats.redeemed}</p>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="surface glass p-5 rounded-3xl border border-white/5 flex flex-col justify-between">
              <p className="flex items-center gap-2 text-sm text-white/60"><BadgePercent size={18} className="text-violet-400" />Acceptance Rate</p>
              <div className="flex items-end gap-3 mt-2">
                <svg viewBox="0 0 42 42" className="h-14 w-14 drop-shadow-md">
                  <circle cx="21" cy="21" r="16" fill="none" stroke="#ffffff11" strokeWidth="4" />
                  <motion.circle cx="21" cy="21" r="16" fill="none" stroke="#7c3aed" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: stats.rate / 100 }} transition={{ duration: 1, delay: 0.5 }} />
                </svg>
                <span className="text-4xl font-black leading-none">{stats.rate}%</span>
              </div>
            </motion.div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-1 space-y-4">
              <div className="surface glass p-6 rounded-3xl border border-white/10 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-violet-600/20 blur-[50px] rounded-full pointer-events-none" />
                <div className="flex items-center justify-between mb-4 relative z-10">
                  <h3 className="text-xl font-bold flex items-center gap-2"><Edit3 size={20} className="text-violet-400" /> Campaign Rule</h3>
                  {!editing && (
                    <button onClick={() => setEditing(true)} className="text-xs bg-white/10 hover:bg-white/20 transition px-3 py-1.5 rounded-full font-medium">
                      Edit
                    </button>
                  )}
                </div>
                
                <div className="relative z-10">
                  {editing ? (
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs text-white/60 pl-1 block mb-1">Update Campaign Logic</label>
                        <textarea 
                          value={rule} 
                          onChange={(e) => setRule(e.target.value)} 
                          className="w-full h-32 rounded-2xl border border-violet-500/30 bg-black/40 p-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500" 
                          placeholder="E.g. Target: 100 users. Max discount: 20%. Product focus: Coffee. Need customers on weekdays 2-4 PM."
                        />
                      </div>
                      <div>
                        <label className="text-xs text-white/60 pl-1 block mb-1">Business Category</label>
                        <select 
                          value={category} 
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full rounded-2xl border border-violet-500/30 bg-black/40 p-3 text-sm focus:outline-none focus:border-violet-500 appearance-none"
                        >
                          <option value="coffee">Coffee</option>
                          <option value="food">Food & Dining</option>
                          <option value="drinks">Drinks & Nightlife</option>
                          <option value="shopping">Shopping</option>
                          <option value="wellness">Wellness & Spa</option>
                          <option value="sports">Sports & Activities</option>
                        </select>
                      </div>
                      {/* Business Location */}
                      <div>
                        <label className="text-xs text-white/60 pl-1 block mb-2">Business Location</label>
                        <button
                          type="button"
                          disabled={locating}
                          onClick={() => {
                            setLocating(true);
                            navigator.geolocation.getCurrentPosition(
                              (pos) => { setLat(pos.coords.latitude); setLng(pos.coords.longitude); setLocating(false); toast.success("Location captured!"); },
                              () => { setLocating(false); toast.error("Could not get location — allow browser GPS."); }
                            );
                          }}
                          className={`w-full flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-sm font-bold transition ${
                            lat && lng
                              ? "border-green-500/40 bg-green-500/10 text-green-300"
                              : "border-violet-500/30 bg-white/5 text-white/70 hover:bg-white/10"
                          }`}
                        >
                          {locating ? "Detecting..." : lat && lng ? `📍 ${lat.toFixed(4)}, ${lng.toFixed(4)}` : "📍 Use My Device Location"}
                        </button>
                        {lat && lng && (
                          <p className="text-[10px] text-white/40 text-center mt-1">Only nearby users will receive your offers</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          className="flex-1 rounded-xl bg-violet-600 hover:bg-violet-500 transition py-2.5 text-sm font-bold shadow-lg"
                          onClick={async () => {
                            if (!merchantId) return;
                            const update: any = { merchantId, rule, category };
                            if (lat !== null && lng !== null) { update.lat = lat; update.lng = lng; }
                            await fetch("/api/update-merchant", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify(update)
                            });
                            setMerchant({ ...merchant, rule, category, lat, lng });
                            setEditing(false);
                            toast.success("Campaign profile updated!");
                          }}
                        >
                          Save Changes
                        </button>
                        <button className="rounded-xl bg-white/10 hover:bg-white/20 transition px-4 py-2.5 text-sm font-bold" onClick={() => { 
                          setRule(merchant?.rule ?? ""); 
                          setCategory(merchant?.category ?? "food");
                          setEditing(false); 
                        }}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-black/30 rounded-2xl p-4 border border-white/5 text-sm text-white/80 leading-relaxed whitespace-pre-wrap">
                      <div className="mb-2 pb-2 border-b border-white/5 text-violet-300 font-bold capitalize">Category: {merchant?.category === "Pending" ? "Not set" : merchant?.category}</div>
                      {merchant?.lat && merchant?.lng ? (
                        <div className="mb-2 pb-2 border-b border-white/5 text-green-400 text-xs flex items-center gap-1">
                          <span>📍</span> Location set · Only nearby users receive offers
                        </div>
                      ) : (
                        <div className="mb-2 pb-2 border-b border-white/5 text-amber-400/60 text-xs">
                          ⚠️ No location set — offers sent to all users
                        </div>
                      )}
                      {rule || "No active campaign rules set. Click edit to create one."}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="md:col-span-2 space-y-6">
              
              {/* Demand Signal Card */}
              {(() => {
                const ev: LocalEvent | null | undefined = signals?.nearbyEvent;
                const isHigh = ev && ev.attendeeEstimate > 500;
                const isMedium = ev && ev.attendeeEstimate > 0 && ev.attendeeEstimate <= 500;
                return (
                  <div className={`rounded-3xl border p-5 relative overflow-hidden ${
                    isHigh ? "border-rose-500/30 bg-rose-500/5" :
                    isMedium ? "border-orange-500/20 bg-orange-500/5" :
                    "border-white/8 bg-white/3"
                  }`}>
                    <div className="flex items-center gap-2 mb-3">
                      <TrendingUp size={16} className={isHigh ? "text-rose-400" : isMedium ? "text-orange-400" : "text-white/40"} />
                      <h4 className="text-sm font-black">Local Demand Signals</h4>
                    </div>
                    {ev ? (
                      <>
                        <div className="flex items-start gap-3 mb-3">
                          <span className="text-2xl">{ev.category === "sports" ? "🏟️" : ev.category === "music" ? "🎵" : ev.category === "festival" ? "🎭" : ev.category === "food" ? "🍽️" : "📅"}</span>
                          <div>
                            <p className="text-sm font-bold">{ev.name}</p>
                            <p className="text-xs text-white/50">{ev.venue} · {ev.distanceMeters}m away · {ev.startTime}</p>
                          </div>
                        </div>
                        <div className={`text-xs font-bold rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5 ${
                          isHigh ? "bg-rose-500/20 text-rose-300" :
                          isMedium ? "bg-orange-500/20 text-orange-300" :
                          "bg-white/10 text-white/50"
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isHigh ? "bg-rose-400 animate-pulse" : isMedium ? "bg-orange-400" : "bg-white/30"}`} />
                          {isHigh ? "🔴 High demand moment" : isMedium ? "🟠 Elevated activity nearby" : "🟡 Normal foot traffic"}
                        </div>
                        {isHigh && (
                          <div className="mt-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 p-3 text-xs text-rose-200">
                            ⚡ ~{ev.attendeeEstimate} people expected at <strong>{ev.name}</strong> — this is your moment.
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-xs text-white/30 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                        🟡 Normal foot traffic · No events detected
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Find Customers Section */}
              <div className="surface glass rounded-3xl border border-amber-500/20 p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 blur-[60px] rounded-full pointer-events-none" />
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>
                    <span className="text-sm font-bold text-green-400">Your business is active</span>
                  </div>
                  <h3 className="text-2xl font-black mb-1">Find customers now</h3>
                  <p className="text-white/60 text-sm mb-6">Instantly match your profile with active users looking for {merchant?.category || "offers"} around {merchant?.city || "your city"}.</p>
                  
                  <button 
                    disabled={isMatching}
                    onClick={async () => {
                      setIsMatching(true);
                      try {
                        const res = await fetch("/api/match-and-notify", {
                          method: "POST", headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ 
                            merchantId,
                            nearbyEvent: signals?.nearbyEvent ?? null
                          })
                        });
                        const data = await res.json();
                        if (data.error) throw new Error(data.error);
                        if (data.offers_created?.length > 0) {
                          toast.success(`Matched ${data.matched} users. ${data.offers_created.length} offers sent!`);
                        } else {
                          const errs = data.debug_errors?.join(" | ") || "Unknown DB error — check terminal logs";
                          toast.error(`Matched ${data.matched} users but 0 offers inserted: ${errs}`);
                        }
                        setLastMatch("Just now");
                        supabase.from("offers").select("*, merchants(*)").eq("merchant_id", merchantId).then(({ data }) => setOffers(data ?? []));
                      } catch (e: any) {
                        toast.error(e.message || "Failed to find matches");
                      } finally {
                        setIsMatching(false);
                      }
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-600 to-amber-500 py-4 font-black text-lg text-white shadow-lg shadow-amber-500/20 hover:scale-[1.01] transition disabled:opacity-70 disabled:hover:scale-100"
                  >
                    <Zap size={22} className={isMatching ? "animate-pulse" : ""} /> 
                    {isMatching ? "Groq is finding your best matches..." : "⚡ Find me customers now"}
                  </button>
                  {lastMatch && <p className="text-xs text-white/50 text-center mt-3">Last triggered {lastMatch}</p>}
                  {process.env.NODE_ENV !== "production" && (
                    <button
                      onClick={async () => {
                        await fetch("/api/dev/reset-daily", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ merchantId })
                        });
                        toast.success("🔄 Daily limit reset — you can send offers again!");
                      }}
                      className="w-full mt-2 text-xs text-white/30 hover:text-white/60 transition text-center py-1"
                    >
                      ↺ Reset daily limit (dev only)
                    </button>
                  )}
                </div>
              </div>

              {/* Table */}
              <div className="surface glass rounded-3xl border border-white/10 overflow-hidden flex flex-col h-full">
                <div className="p-5 border-b border-white/5 bg-white/[0.02]">
                  <h3 className="text-xl font-bold flex items-center gap-2">Recent Live Offers</h3>
                </div>
                <div className="overflow-x-auto flex-1 p-2">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="text-white/50 border-b border-white/5">
                        <th className="font-medium p-3">Headline</th>
                        <th className="font-medium p-3">Discount</th>
                        <th className="font-medium p-3">Context</th>
                        <th className="font-medium p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {offers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-white/40 italic">
                            No offers generated yet. Wait for users to trigger your campaign.
                          </td>
                        </tr>
                      ) : (
                        offers.map((o) => (
                          <tr key={o.id} className="hover:bg-white/5 transition border-b border-white/5 last:border-0 group">
                            <td className="p-3 font-medium text-white/90 group-hover:text-white">{o.headline}</td>
                            <td className="p-3">
                              <span className="inline-flex items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 font-bold px-2.5 py-1 text-xs border border-emerald-500/20">
                                {o.discount_percent}%
                              </span>
                            </td>
                            <td className="p-3 text-white/60">
                              <div className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-violet-400"></span>
                                {o.context_used?.logicChains?.[0] ?? "BASE MATCH"}
                              </div>
                            </td>
                            <td className="p-3">
                              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border
                                ${o.status === 'accepted' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 
                                  o.status === 'redeemed' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 
                                  'bg-white/5 text-white/60 border-white/10'}`}>
                                {o.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {sample?.offer && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 grid place-items-center bg-black/80 backdrop-blur-sm p-4" onClick={() => setSample(null)}>
              <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-sm rounded-3xl bg-gradient-to-br from-violet-900 via-violet-800 to-amber-700 p-1 shadow-2xl shadow-violet-500/20" onClick={(e) => e.stopPropagation()}>
                <div className="bg-black/40 backdrop-blur-md rounded-[22px] p-6 text-center relative overflow-hidden">
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-amber-500/30 blur-[40px] rounded-full pointer-events-none" />
                  <p className="text-xs font-bold uppercase tracking-widest text-amber-400/80 mb-2">Sample AI Offer</p>
                  <h3 className="text-2xl font-black text-white mb-2 leading-tight">{sample.offer.headline}</h3>
                  <p className="text-sm text-white/80 mb-6">{sample.offer.body}</p>
                  
                  <div className="flex items-center justify-center gap-3 mb-6">
                    <span className="text-4xl font-black text-emerald-400">{sample.offer.discount_percent}%</span>
                    <span className="text-sm font-bold text-white/50 uppercase tracking-wider mt-2">OFF</span>
                  </div>
                  
                  <div className="bg-black/40 rounded-xl p-3 mb-6 text-xs text-left text-white/60 border border-white/5">
                    <span className="font-bold text-white/80 block mb-1">Why generated:</span>
                    {sample.offer.why}
                  </div>

                  <button className="w-full rounded-xl bg-white text-black py-3 font-bold hover:bg-white/90 transition shadow-lg" onClick={() => setSample(null)}>
                    Close Preview
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </main>
      </PageTransition>
    </AuthGuard>
  );
}
