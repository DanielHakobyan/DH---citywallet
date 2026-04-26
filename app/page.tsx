"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { PageTransition } from "@/components/page-transition";
import { Brain, MapPinned, Zap, ArrowRight } from "lucide-react";

const features = [
  { icon: Brain, title: "AI-generated offers", desc: "Groq understands your live context and writes offers no one else gets." },
  { icon: MapPinned, title: "Location-aware", desc: "Only merchants within your radius can reach you. No spam." },
  { icon: Zap, title: "One-tap redemption", desc: "Tap claim, show the code. Done in under 3 seconds." },
];

export default function HomePage() {
  return (
    <PageTransition>
      <main className="space-y-20 pb-24">

        {/* Hero */}
        <section className="pt-12 pb-4 text-center relative overflow-hidden">
          {/* ambient blobs */}
          <div className="blob w-96 h-96 bg-violet-600/20 -top-32 -left-24 opacity-60" style={{ position: "absolute" }} />
          <div className="blob w-72 h-72 bg-amber-500/15 -top-16 -right-12 opacity-50" style={{ position: "absolute", animationDelay: "4s" }} />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-w-3xl mx-auto"
          >
            <div className="pill pill-violet mx-auto mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
              AI-powered · Real-time · Hyper-local
            </div>

            <h1 className="display gradient-text mb-5">
              Offers that find<br />you, not the<br className="hidden sm:block" /> other way.
            </h1>

            <p className="text-[17px] text-white/55 max-w-xl mx-auto leading-relaxed mb-10">
              CityWallet reads your live context — weather, motion, time, location — and delivers one perfect offer from a merchant nearby.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
              <Link href="/register" className="btn btn-primary text-[15px] px-8 py-3.5 w-full sm:w-auto">
                Get started free
                <ArrowRight size={16} />
              </Link>
              <Link href="/merchant/register" className="btn btn-ghost text-[15px] px-8 py-3.5 w-full sm:w-auto">
                I have a business →
              </Link>
            </div>
          </motion.div>
        </section>

        {/* Feature cards */}
        <section className="grid sm:grid-cols-3 gap-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.1, duration: 0.5, ease: [0.22,1,0.36,1] }}
              className="glass rounded-[22px] p-6 hover-lift group"
            >
              <div className="w-10 h-10 rounded-2xl bg-violet-500/15 flex items-center justify-center mb-4 group-hover:bg-violet-500/22 transition">
                <f.icon size={19} className="text-violet-400" />
              </div>
              <h3 className="font-semibold text-white mb-2 text-[15px]">{f.title}</h3>
              <p className="text-white/45 text-[13px] leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </section>

        {/* Split CTA */}
        <section className="grid md:grid-cols-2 gap-4">
          {/* User card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.35, duration: 0.5, ease: [0.22,1,0.36,1] }}
            className="relative overflow-hidden rounded-[28px] p-8 flex flex-col gap-6 border border-violet-500/20"
            style={{ background: "linear-gradient(145deg, rgba(124,58,237,0.12) 0%, rgba(124,58,237,0.04) 100%)" }}
          >
            <div className="absolute top-0 right-0 w-56 h-56 rounded-full bg-violet-600/20 blur-[80px] pointer-events-none" />
            <div className="relative">
              <div className="pill pill-violet mb-4">For you</div>
              <h2 className="title mb-2">Get deals made<br />for this moment.</h2>
              <p className="text-white/50 text-[14px]">Tell us what you like. We read the room.</p>
            </div>
            <div className="flex flex-col gap-2.5 relative">
              <Link href="/register" className="btn btn-primary py-3.5">
                Create account <ArrowRight size={15} />
              </Link>
              <Link href="/login" className="btn btn-ghost py-3 text-[13px]">
                Already have an account
              </Link>
            </div>
          </motion.div>

          {/* Merchant card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.45, duration: 0.5, ease: [0.22,1,0.36,1] }}
            className="relative overflow-hidden rounded-[28px] p-8 flex flex-col gap-6 border border-amber-500/20"
            style={{ background: "linear-gradient(145deg, rgba(245,158,11,0.1) 0%, rgba(245,158,11,0.03) 100%)" }}
          >
            <div className="absolute top-0 right-0 w-56 h-56 rounded-full bg-amber-500/15 blur-[80px] pointer-events-none" />
            <div className="relative">
              <div className="pill pill-amber mb-4">For merchants</div>
              <h2 className="title mb-2">Fill your quiet<br />hours instantly.</h2>
              <p className="text-white/50 text-[14px]">AI finds your next customer. You just set the goal.</p>
            </div>
            <div className="flex flex-col gap-2.5 relative">
              <Link href="/merchant/register" className="btn btn-amber py-3.5">
                Register business <ArrowRight size={15} />
              </Link>
              <Link href="/merchant/login" className="btn btn-ghost py-3 text-[13px]">
                Already registered
              </Link>
            </div>
          </motion.div>
        </section>
      </main>
    </PageTransition>
  );
}
