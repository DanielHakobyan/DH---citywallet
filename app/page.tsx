"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { PageTransition } from "@/components/page-transition";
import { Sparkles, BrainCircuit, MapPinned } from "lucide-react";

export default function HomePage() {
  return (
    <PageTransition>
      <main className="relative flex min-h-[80vh] flex-col md:flex-row overflow-hidden rounded-3xl border border-white/10 mt-8">
        {/* Left Side - User */}
        <div className="relative flex-1 p-8 md:p-16 flex flex-col justify-center bg-violet-950/20 hover:bg-violet-900/20 transition group">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-violet-600/10 to-transparent opacity-0 group-hover:opacity-100 transition duration-500 pointer-events-none" />
          <div className="relative z-10 space-y-6 max-w-sm mx-auto text-center md:text-left">
            <div className="inline-flex rounded-full bg-violet-500/20 px-3 py-1 text-sm font-semibold text-violet-300 mx-auto md:mx-0">I want deals</div>
            <h1 className="text-4xl md:text-5xl font-black leading-tight text-white">Get offers made for this moment.</h1>
            <p className="text-white/70 text-lg">Tell us what you like. We do the rest.</p>
            <div className="pt-4 flex flex-col gap-3">
              <Link href="/register" className="rounded-2xl bg-violet-600 px-6 py-4 text-center font-bold text-white shadow-lg shadow-violet-600/30 hover:bg-violet-500 transition">Join as a User</Link>
              <Link href="/login" className="rounded-2xl border border-white/10 bg-black/40 px-6 py-4 text-center font-bold text-white/80 hover:bg-white/5 hover:text-white transition">Already have an account? Login</Link>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="h-[1px] w-full md:h-auto md:w-[1px] bg-gradient-to-r md:bg-gradient-to-b from-transparent via-white/20 to-transparent relative z-20 shadow-[0_0_15px_rgba(255,255,255,0.5)]" />

        {/* Right Side - Merchant */}
        <div className="relative flex-1 p-8 md:p-16 flex flex-col justify-center bg-amber-950/20 hover:bg-amber-900/20 transition group">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-amber-500/10 to-transparent opacity-0 group-hover:opacity-100 transition duration-500 pointer-events-none" />
          <div className="relative z-10 space-y-6 max-w-sm mx-auto text-center md:text-left">
            <div className="inline-flex rounded-full bg-amber-500/20 px-3 py-1 text-sm font-semibold text-amber-300 mx-auto md:mx-0">I have a business</div>
            <h1 className="text-4xl md:text-5xl font-black leading-tight text-white">Fill your quiet hours.</h1>
            <p className="text-white/70 text-lg">Tell us your goal. AI finds your next customer.</p>
            <div className="pt-4 flex flex-col gap-3">
              <Link href="/merchant/register" className="rounded-2xl bg-amber-600 px-6 py-4 text-center font-bold text-white shadow-lg shadow-amber-600/30 hover:bg-amber-500 transition">Register my Business</Link>
              <Link href="/merchant/login" className="rounded-2xl border border-white/10 bg-black/40 px-6 py-4 text-center font-bold text-white/80 hover:bg-white/5 hover:text-white transition">Already registered? Login</Link>
            </div>
          </div>
        </div>
      </main>
    </PageTransition>
  );
}
