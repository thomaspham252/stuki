"use client";

import React from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { AUTH_BRAND_CONTENT } from "@/data/auth-content";

interface AuthBannerProps {
  mode?: "login" | "register";
}

export default function AuthBanner({ mode }: AuthBannerProps) {
  const isLogin = mode === "login";
  const tagline = isLogin
    ? AUTH_BRAND_CONTENT.tagline
    : "Tham gia ICONDENIM Membership ngay hôm nay để tích điểm thăng hạng và tận hưởng mọi đặc quyền mua sắm.";
  return (
    <div className="relative w-full h-full min-h-[580px] lg:min-h-full flex flex-col justify-between p-6 sm:p-7 lg:p-8 text-white overflow-hidden select-none bg-[#08101E]">
      {/* 
        ============================================================
        1. BACKGROUND IMAGE (High-res Model with seamless dark gradient)
        ============================================================
      */}
      <Image
        src="/images/auth-banner-clean-bg.jpg"
        alt="ICONDENIM FW26 Collection - The Chiller. The Cheerier."
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 42vw"
        className="object-cover object-top -z-10"
      />

      {/* Subtle vignette layer to ensure text contrast while preserving photo clarity */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-[#08101E]/95 pointer-events-none -z-10"
        aria-hidden="true"
      />

      {/* 
        ============================================================
        2. TOP HEADER ROW: FW26 BADGE + BRAND TECHURBAN JEANS
        ============================================================
      */}
      <div className="relative z-10 flex items-center justify-between w-full pt-1">
        {/* White Pill Badge */}
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-white text-zinc-950 text-[10px] sm:text-[11px] font-black uppercase tracking-wider shadow-md">
          {AUTH_BRAND_CONTENT.collectionBadge}
        </span>

        {/* Right Label */}
        <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-white/95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
          {AUTH_BRAND_CONTENT.collectionSublabel}
        </span>
      </div>

      {/* 
        ============================================================
        3. BOTTOM CONTENT SECTION: TYPOGRAPHY & MEMBERSHIP PRIVILEGES CARD
        ============================================================
      */}
      <div className="relative z-10 mt-auto pt-12 sm:pt-16">
        {/* Eyebrow */}
        <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-zinc-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
          {AUTH_BRAND_CONTENT.membershipEyebrow}
        </p>

        {/* Bold 2-Line Headline */}
        <h2 className="mt-1 text-2xl sm:text-3xl lg:text-[34px] font-black uppercase tracking-tight text-white leading-[1.08] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          {AUTH_BRAND_CONTENT.sloganLines[0]}
          <br />
          {AUTH_BRAND_CONTENT.sloganLines[1]}
        </h2>

        {/* Subtitle Paragraph */}
        <p className="mt-2 text-xs sm:text-[12.5px] text-zinc-200 leading-relaxed font-normal max-w-sm drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          {tagline}
        </p>

        {/* 
          ============================================================
          4. DARK GLASSMORPHIC BENEFIT CARD
          ============================================================
        */}
        <div className="mt-4 p-3.5 sm:p-4 rounded-[8px] bg-[#0A1628]/85 backdrop-blur-md border border-white/10 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.6)]">
          <p className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-white mb-2.5">
            {AUTH_BRAND_CONTENT.benefitsTitle}
          </p>
          <ul className="space-y-1.5 text-[11px] sm:text-xs text-zinc-200">
            {AUTH_BRAND_CONTENT.benefits.map((benefit, index) => (
              <li key={index} className="flex items-start gap-2">
                <Check
                  className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5"
                  strokeWidth={2.5}
                />
                <span className="leading-snug">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
