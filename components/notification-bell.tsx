"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Store, X, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

export function NotificationBell() {
  const [userId, setUserId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [hasNew, setHasNew] = useState(false);
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);

  const poll = async (uid: string) => {
    try {
      const res = await fetch("/api/check-notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: uid })
      });
      const data = await res.json();
      if (data.all?.length) {
        setNotifications(data.all);
        setHasNew(true);
      }
    } catch {}
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const uid = localStorage.getItem("citywallet-user-id");
    if (!uid) return;
    setUserId(uid);
    poll(uid);
    const interval = setInterval(() => poll(uid), 15000); // poll every 15s
    return () => clearInterval(interval);
  }, []);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  if (!userId) return null;

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => { setOpen(o => !o); setHasNew(false); }}
        className="relative flex items-center justify-center w-10 h-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {notifications.length > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className={`absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black text-white ${hasNew ? "bg-violet-500 animate-pulse" : "bg-violet-600"}`}
          >
            {notifications.length}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-12 z-50 w-80 rounded-3xl border border-white/10 bg-[#0d0d14]/95 backdrop-blur-xl shadow-2xl shadow-violet-500/10 overflow-hidden"
          >
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h3 className="font-bold text-sm">Offers for you</h3>
              <button onClick={() => setOpen(false)} className="text-white/40 hover:text-white transition">
                <X size={16} />
              </button>
            </div>

            {notifications.length === 0 ? (
              <div className="p-6 text-center text-white/40 text-sm">No active offers right now.</div>
            ) : (
              <div className="divide-y divide-white/5 max-h-80 overflow-y-auto">
                {notifications.map((offer) => (
                  <motion.button
                    key={offer.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    onClick={() => {
                      setOpen(false);
                      router.push("/dashboard");
                    }}
                    className="w-full text-left p-4 hover:bg-white/5 transition group"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center ${offer.context_used?.matched_by === "merchant_trigger" ? "bg-amber-500/20 text-amber-400" : "bg-violet-500/20 text-violet-400"}`}>
                        <Store size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-white truncate">{offer.headline}</p>
                        <p className="text-xs text-white/50 mt-0.5 truncate">{offer.body}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                            {offer.discount_percent}% OFF
                          </span>
                          {offer.context_used?.matched_by === "merchant_trigger" && (
                            <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                              Direct offer
                            </span>
                          )}
                        </div>
                      </div>
                      <ArrowRight size={14} className="text-white/20 group-hover:text-white/60 transition mt-2 flex-shrink-0" />
                    </div>
                  </motion.button>
                ))}
              </div>
            )}

            <div className="p-3 border-t border-white/10">
              <button
                onClick={() => { setOpen(false); router.push("/dashboard"); }}
                className="w-full text-center text-xs text-violet-400 hover:text-violet-300 font-bold transition py-1"
              >
                View all on Dashboard →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
