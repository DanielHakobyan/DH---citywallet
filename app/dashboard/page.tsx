"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useContextSignals } from "@/hooks/use-context-signals";
import { supabase } from "@/lib/supabase";
import { PageTransition } from "@/components/page-transition";
import { AuthGuard } from "@/components/auth-guard";
import { toast } from "sonner";
import {
  Thermometer, Battery, Clock3, Wifi, Footprints,
  Store, Sparkles, ChevronRight, X, Loader2, MapPin, Zap, Info
} from "lucide-react";
import { MiniMap } from "@/components/mini-map";

const gradients: Record<string, string> = {
  warm:      "linear-gradient(135deg, #92400E 0%, #D97706 60%, #F59E0B 100%)",
  cool:      "linear-gradient(135deg, #1e3a5f 0%, #2563EB 60%, #60A5FA 100%)",
  cozy:      "linear-gradient(135deg, #292524 0%, #78716C 60%, #A8A29E 100%)",
  energetic: "linear-gradient(135deg, #14532D 0%, #16A34A 60%, #4ADE80 100%)",
  urgent:    "linear-gradient(135deg, #7F1D1D 0%, #DC2626 60%, #F87171 100%)",
  violet:    "linear-gradient(135deg, #4c1d95 0%, #7c3aed 60%, #a78bfa 100%)",
};

type Offer = {
  id: string;
  token: string;
  headline: string;
  body: string;
  discount_percent: number;
  context_used: any;
  expires_at: string;
  status: string;
  merchants?: { business_name: string; lat?: number; lng?: number };
};

function OfferCountdown({ expiresAt }: { expiresAt: string }) {
  const [timeLeft, setTimeLeft] = useState(0);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    const target = new Date(expiresAt).getTime();
    const tick = () => {
      setTimeLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [expiresAt]);

  const mins = Math.floor(timeLeft / 60).toString().padStart(2, "0");
  const secs = (timeLeft % 60).toString().padStart(2, "0");
  const pct = Math.max(0, (timeLeft / 900) * 100);
  const urgent = timeLeft < 180;

  return (
    <div className={`rounded-2xl bg-black/30 p-3 ${urgent ? "ring-1 ring-red-400/50" : ""}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">Expires in</span>
        <span className={`text-sm font-black tabular-nums ${urgent ? "text-red-300 animate-pulse" : "text-white"}`}>
          {mins}:{secs}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-white/10">
        <div
          className={`h-1.5 rounded-full transition-all ${urgent ? "bg-red-400" : "bg-white/70"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function OfferCard({
  offer, onClaim, onDecline, userLat, userLng
}: {
  offer: Offer;
  onClaim: () => void;
  onDecline: () => void;
  userLat?: number | null;
  userLng?: number | null;
}) {
  const colorTheme = offer.context_used?.color_theme || "violet";
  const isMerchant = offer.context_used?.matched_by === "merchant_trigger";
  const businessName = offer.merchants?.business_name ?? "Local Business";
  const merchantLat = offer.merchants?.lat;
  const merchantLng = offer.merchants?.lng;
  const isSurprise = offer.context_used?.surprise_factor === true;
  const hasMap = merchantLat && merchantLng && merchantLat !== 0 && merchantLng !== 0;
  const [showPrivacyTip, setShowPrivacyTip] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, y: -10 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="relative overflow-hidden rounded-3xl shadow-2xl"
      style={{ background: gradients[colorTheme] ?? gradients.violet }}
    >
      {/* Noise overlay */}
      <div className="absolute inset-0 opacity-[0.04]"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' /%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' /%3E%3C/svg%3E\")" }}
      />

      <div className="relative z-10 p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
              <Store size={16} className="text-white" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-white/70 font-bold">{businessName}</p>
              {isMerchant && (
                <span className="text-[10px] bg-white/20 text-white px-2 py-0.5 rounded-full font-bold">
                  Direct Offer
                </span>
              )}
            </div>
          </div>
          <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-white shadow-lg">
            <div className="text-center">
              <p className="text-xl font-black leading-none text-violet-700">{offer.discount_percent}%</p>
              <p className="text-[10px] font-black text-violet-500 uppercase">OFF</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <h3 className="text-2xl font-black leading-tight text-white mb-2 pr-4">{offer.headline}</h3>
        {isSurprise && (
          <div className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 rounded-full px-3 py-1 mb-3">
            <Sparkles size={12} className="text-yellow-300" />
            <span className="text-[11px] font-bold text-yellow-200">✨ Something new for you</span>
          </div>
        )}
        <p className="text-sm text-white/80 leading-relaxed mb-1">{offer.body}</p>
        {offer.context_used?.why && (
          <div className="mt-3 flex items-start gap-2">
            <div className="flex-1">
              <p className="text-xs text-white/70 leading-relaxed">
                {isSurprise
                  ? `🧠 Based on your habits — not just your preferences`
                  : `✦ ${offer.context_used.why}`}
              </p>
            </div>
            <div className="relative flex-shrink-0">
              <button
                onClick={() => setShowPrivacyTip(p => !p)}
                className="text-white/30 hover:text-white/60 transition mt-0.5"
              >
                <Info size={13} />
              </button>
              {showPrivacyTip && (
                <div className="absolute right-0 top-6 z-50 w-64 rounded-2xl border border-white/15 bg-black/80 backdrop-blur-xl p-3 text-[11px] text-white/70 leading-relaxed shadow-2xl">
                  This insight is based on anonymized patterns from your transaction history. No raw data leaves your device.
                  <a href="/profile/privacy" className="block mt-2 text-violet-300 font-bold hover:text-violet-200">Manage your data →</a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Map */}
        {hasMap && (
          <div className="mt-5 -mx-6 px-0">
            <div className="mx-0 overflow-hidden" style={{ borderRadius: "0" }}>
              <MiniMap
                merchantLat={merchantLat}
                merchantLng={merchantLng}
                userLat={userLat}
                userLng={userLng}
                businessName={businessName}
              />
            </div>
          </div>
        )}

        {/* Countdown */}
        <div className="mt-4">
          <OfferCountdown expiresAt={offer.expires_at} />
        </div>

        {/* Actions */}
        <div className="mt-4 flex gap-3">
          <button
            onClick={onDecline}
            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-black/30 text-white/60 hover:bg-black/50 hover:text-white transition"
          >
            <X size={18} />
          </button>
          <button
            onClick={onClaim}
            className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-white text-gray-900 font-black py-3 hover:bg-white/90 active:scale-[0.98] transition-all shadow-lg"
          >
            {offer.context_used?.cta || "Claim Offer"} <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; name: string; city: string } | null>(null);
  const signals = useContextSignals(user?.city ?? "Stuttgart");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [generatingAI, setGeneratingAI] = useState(false);

  // Load user from localStorage ID (proven to work) then confirm from DB
  useEffect(() => {
    const uid = typeof window !== "undefined" ? localStorage.getItem("citywallet-user-id") : null;
    if (!uid) {
      // Fallback: try session
      supabase.auth.getSession().then(async ({ data: s }) => {
        if (!s.session?.user) return;
        const { data: userRow } = await supabase.from("users").select("id,name,preferences").eq("id", s.session.user.id).single();
        if (!userRow) return;
        setUser({ id: userRow.id, name: userRow.name, city: userRow.preferences?.city ?? "Stuttgart" });
        localStorage.setItem("citywallet-user-id", userRow.id);
      });
      return;
    }
    // Fetch user row directly by ID using service route
    fetch("/api/get-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: uid })
    }).then(r => r.json()).then(data => {
      if (data.user) {
        setUser({ id: data.user.id, name: data.user.name, city: data.user.preferences?.city ?? "Stuttgart" });
      }
    }).catch(() => {
      // if get-user fails, try session fallback
      supabase.auth.getSession().then(async ({ data: s }) => {
        if (!s.session?.user) return;
        const { data: userRow } = await supabase.from("users").select("id,name,preferences").eq("id", s.session.user.id).single();
        if (userRow) setUser({ id: userRow.id, name: userRow.name, city: userRow.preferences?.city ?? "Stuttgart" });
      });
    });
  }, []);

  // Fetch all pending offers for the user
  const fetchOffers = async (uid: string) => {
    setLoadingOffers(true);
    try {
      const res = await fetch("/api/check-notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: uid })
      });
      const data = await res.json();
      console.log("[dashboard] check-notifications response:", data);
      if (Array.isArray(data.all) && data.all.length > 0) {
        setOffers(data.all);
      }
    } catch (e) {
      console.error("[dashboard] fetchOffers failed:", e);
    } finally {
      setLoadingOffers(false);
    }
  };

  // Save user GPS location to DB when signals are available
  useEffect(() => {
    if (!user?.id || !signals?.location?.lat) return;
    fetch("/api/update-location", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, lat: signals.location.lat, lng: signals.location.lng })
    }).catch(() => {/* silent — location update is best-effort */});
  }, [user?.id, signals?.location?.lat, signals?.location?.lng]);

  // On user load: immediately fetch all pending offers
  useEffect(() => {
    if (!user?.id) return;
    fetchOffers(user.id);
  }, [user?.id]);

  // Once signals arrive, generate AI offer if no offers exist
  useEffect(() => {
    if (!signals || !user?.id || offers.length > 0 || generatingAI) return;
    if (!loadingOffers) generateAIOffer();
  }, [signals, user?.id, loadingOffers]); // eslint-disable-line react-hooks/exhaustive-deps

  // Poll every 12s for new merchant offers
  useEffect(() => {
    if (!user?.id) return;
    const interval = setInterval(async () => {
      const res = await fetch("/api/check-notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id })
      });
      const data = await res.json();
      if (data.all?.length) {
        const newIds = data.all.map((o: Offer) => o.id);
        const currentIds = offers.map(o => o.id);
        const hasNew = newIds.some((id: string) => !currentIds.includes(id));
        if (hasNew) {
          setOffers(data.all);
          toast.success("📬 A new offer just arrived!");
        }
      }
    }, 12000);
    return () => clearInterval(interval);
  }, [user?.id, offers]); // eslint-disable-line react-hooks/exhaustive-deps

  const generateAIOffer = async () => {
    if (!signals || !user?.id) return;
    setGeneratingAI(true);
    try {
      const res = await fetch("/api/generate-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, contextSignals: signals })
      });
      const data = await res.json();
      if (!data.error) {
        setOffers(prev => [{ ...data.offer, merchants: data.merchant }, ...prev]);
      }
    } catch { toast.error("Failed to generate offer"); }
    setGeneratingAI(false);
  };

  const claimOffer = (offer: Offer) => {
    router.push(`/redeem/${offer.id}?token=${offer.token}`);
  };

  const declineOffer = async (offerId: string) => {
    await supabase.from("offers").update({ status: "declined" }).eq("id", offerId);
    setOffers(prev => prev.filter(o => o.id !== offerId));
    toast.success("Offer dismissed.");
  };

  const signalPills = signals ? [
    { icon: Thermometer, label: `${signals.weather.temp}°C · ${signals.weather.description}`, warn: false },
    { icon: Footprints, label: signals.motion, warn: false },
    { icon: Battery, label: `${(signals.battery.level * 100).toFixed(0)}%`, warn: signals.battery.low },
    { icon: Clock3, label: signals.timeBlock, warn: false },
    { icon: Wifi, label: signals.network.effectiveType, warn: false },
  ] : [];

  if (!user) {
    return (
      <div className="space-y-4 pt-8">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 rounded-3xl bg-white/5 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <AuthGuard>
      <PageTransition>
        <main className="max-w-2xl mx-auto space-y-8 pb-16 pt-4">

          {/* Greeting */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-black">
                Hey, {user.name.split(" ")[0]} 👋
              </h1>
              <p className="text-white/50 mt-1 text-sm">
                {offers.length > 0
                  ? `You have ${offers.length} active offer${offers.length > 1 ? "s" : ""} waiting.`
                  : "Your AI is scanning for the perfect deal right now."}
              </p>
            </div>
          </div>

          {/* Live context signals */}
          {signals && (
            <div className="flex flex-wrap gap-2">
              {signalPills.map((pill, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.06 }}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium backdrop-blur-md
                    ${pill.warn
                      ? "border-red-400/30 bg-red-500/10 text-red-300"
                      : "border-white/8 bg-white/5 text-white/70"
                    }`}
                >
                  <pill.icon size={13} />
                  {pill.label}
                </motion.div>
              ))}

              {/* Event pill */}
              {signals.nearbyEvent && (() => {
                const ev = signals.nearbyEvent!;
                const colorMap: Record<string, string> = {
                  music:    "bg-rose-500/20 border-rose-500/30 text-rose-300",
                  festival: "bg-rose-500/20 border-rose-500/30 text-rose-300",
                  sports:   "bg-orange-500/20 border-orange-500/30 text-orange-300",
                  food:     "bg-emerald-500/20 border-emerald-500/30 text-emerald-300",
                  conference:"bg-blue-500/20 border-blue-500/30 text-blue-300",
                  other:    "bg-violet-500/20 border-violet-500/30 text-violet-300",
                };
                const emojiMap: Record<string, string> = {
                  music: "🎵", festival: "🎭", sports: "🏟️", food: "🍽️", conference: "💼", other: "📅"
                };
                const cls = colorMap[ev.category] ?? colorMap.other;
                return (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.35 }}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium whitespace-nowrap ${cls}`}
                  >
                    <span>{emojiMap[ev.category] ?? "📅"}</span>
                    <span>{ev.name.length > 22 ? ev.name.slice(0, 22) + "…" : ev.name}</span>
                    <span className="opacity-50">·</span>
                    <span>{ev.distanceMeters}m</span>
                  </motion.div>
                );
              })()}
            </div>
          )}

          {/* Generate AI Offer button */}
          <button
            onClick={generateAIOffer}
            disabled={!signals || generatingAI}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-violet-500/30 bg-violet-500/10 py-3.5 text-sm font-bold text-violet-300 hover:bg-violet-500/20 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {generatingAI ? (
              <><Loader2 size={16} className="animate-spin" /> Generating your offer...</>
            ) : (
              <><Sparkles size={16} /> Generate AI Offer for this moment</>
            )}
          </button>

          {/* Offers section */}
          <section>
            <div className="flex items-center gap-3 mb-5">
              <Zap size={18} className="text-amber-400" />
              <h2 className="text-lg font-black">Your Live Offers</h2>
              {offers.length > 0 && (
                <span className="ml-auto text-xs font-bold bg-violet-500/20 text-violet-300 border border-violet-500/20 px-2.5 py-1 rounded-full">
                  {offers.length} active
                </span>
              )}
            </div>

            {loadingOffers ? (
              <div className="space-y-4">
                {[1, 2].map(i => (
                  <div key={i} className="h-72 rounded-3xl bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : offers.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-3xl border border-white/8 bg-white/3 p-12 text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mx-auto mb-4">
                  <Sparkles size={28} className="text-violet-400" />
                </div>
                <h3 className="font-black text-lg mb-2">No active offers yet</h3>
                <p className="text-white/50 text-sm max-w-xs mx-auto">
                  Hit "Generate AI Offer" above, or wait for a nearby business to send you a direct deal.
                </p>
              </motion.div>
            ) : (
              <div className="space-y-5">
                <AnimatePresence mode="popLayout">
                  {offers.map((offer, i) => (
                    <OfferCard
                      key={offer.id}
                      offer={offer}
                      onClaim={() => claimOffer(offer)}
                      onDecline={() => declineOffer(offer.id)}
                      userLat={signals?.location?.lat ?? null}
                      userLng={signals?.location?.lng ?? null}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </section>

          {/* Context AI chain */}
          {signals?.logicChains?.[0] && signals.logicChains[0] !== "BASELINE_CONTEXTUAL_MATCH" && (
            <div className="rounded-2xl border border-white/8 bg-white/3 p-4">
              <p className="text-xs uppercase tracking-widest text-white/40 mb-3 font-bold">Live context signal</p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {[
                  signals.weather.temp < 10 ? "Cold weather" : "Mild weather",
                  signals.motion,
                  signals.battery.low ? "Low battery" : "Battery ok"
                ].map((node, i) => (
                  <div key={i} className="flex items-center gap-2">
                    {i > 0 && <span className="text-violet-400/60">→</span>}
                    <span className="rounded-lg bg-white/8 px-3 py-1.5 text-white/70 font-medium">{node}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </main>
      </PageTransition>
    </AuthGuard>
  );
}
