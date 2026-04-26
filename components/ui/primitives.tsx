import * as React from "react";
import { cn } from "@/lib/utils";

export function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={cn("rounded-xl px-4 py-2 font-semibold transition hover:opacity-90 disabled:opacity-50", props.className)} />;
}

export function Card(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("rounded-2xl border border-white/10 bg-white/5 backdrop-blur", props.className)} />;
}

export function Badge(props: React.HTMLAttributes<HTMLSpanElement>) {
  return <span {...props} className={cn("rounded-full border border-white/20 px-3 py-1 text-xs", props.className)} />;
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn("w-full rounded-xl border border-white/20 bg-black/20 px-3 py-2 outline-none focus:border-sky-400", props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn("w-full rounded-xl border border-white/20 bg-black/20 px-3 py-2 outline-none focus:border-sky-400", props.className)} />;
}
