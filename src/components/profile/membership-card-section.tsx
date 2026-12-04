"use client";

import React from "react";
import { UserProfileData } from "@/types/profile";
import { Award, Gem, ShieldCheck, Sparkles } from "lucide-react";

interface MembershipCardSectionProps {
  user: UserProfileData;
}

export default function MembershipCardSection({
  user,
}: MembershipCardSectionProps) {
  // Tính tỷ lệ phần trăm tiến độ tiêu chi tiêu từ mốc Vàng (3tr) đến Kim Cương (10tr)
  // Tổng khoảng cần đạt: 10tr - 3tr = 7tr
  // Đã tiêu: 8.5tr -> Trong khoảng này là: 8.5tr - 3tr = 5.5tr -> ~78.5%
  const progressPercent = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        ((user.currentSpend - 3000000) / (user.nextTierSpend - 3000000)) * 100
      )
    )
  );

  return (
    <div className="w-full mt-8 sm:mt-10 pt-6 sm:pt-8 border-t border-slate-100">
      {/* Tiêu đề mục */}
      <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900 mb-6">
        THẺ THÀNH VIÊN TÍCH ĐIỂM
      </h2>

      {/* ========================================================
          1. ĐỒ HỌA THẺ VIP MEMBER (XANH NAVY + GOLD LUXURY)
          ======================================================== */}
      <div className="flex justify-center mb-8">
        <div className="w-full max-w-[420px] aspect-[1.62/1] rounded-2xl bg-gradient-to-br from-[#07193b] via-[#0A1F44] to-[#122b5e] p-5 sm:p-6 text-white relative overflow-hidden shadow-xl border border-amber-500/30 flex flex-col justify-between select-none">
          {/* Họa tiết dải lụa vàng ánh kim chéo góc (Gold luxury ribbon) */}
          <div
            className="absolute -right-12 -bottom-16 w-64 h-64 pointer-events-none opacity-80"
            aria-hidden="true"
          >
            <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
              <defs>
                <linearGradient id="goldRibbon1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fde68a" />
                  <stop offset="50%" stopColor="#d97706" />
                  <stop offset="100%" stopColor="#78350f" />
                </linearGradient>
                <linearGradient id="goldRibbon2" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#fef3c7" />
                  <stop offset="60%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
              </defs>
              <path
                d="M 40 200 L 140 200 L 200 60 L 160 40 Z"
                fill="url(#goldRibbon1)"
                opacity="0.85"
              />
              <path
                d="M 80 200 L 170 200 L 200 110 L 170 90 Z"
                fill="url(#goldRibbon2)"
                opacity="0.9"
              />
              <line
                x1="20"
                y1="200"
                x2="200"
                y2="20"
                stroke="#fef08a"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                opacity="0.7"
              />
            </svg>
          </div>

          {/* Ánh kim lấp lánh chìm phía sau */}
          <div className="absolute top-0 right-0 w-44 h-44 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />

          {/* Thẻ Header: Logo STUKI & MEMBER */}
          <div className="relative z-10">
            <div className="text-xl sm:text-2xl font-black tracking-widest text-[#f5db99] leading-none uppercase">
              STUKI
            </div>
            <div className="text-[10px] font-bold tracking-[0.25em] text-[#e8c679]/85 uppercase mt-0.5">
              M E M B E R
            </div>
          </div>

          {/* Thẻ Body: Tên khách hàng & Mã số thẻ */}
          <div className="relative z-10 my-auto pt-2">
            <div className="text-base sm:text-lg font-bold tracking-tight text-white uppercase drop-shadow-xs">
              {user.name}
            </div>
            <div className="text-xs font-mono tracking-wider text-slate-300 mt-0.5">
              Mã số thẻ: {user.memberId}
            </div>
          </div>

          {/* Thẻ Footer: Hạng thẻ */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="inline-block px-3 py-1 rounded-md text-[11px] sm:text-xs font-bold uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/40 backdrop-blur-xs">
              HẠNG VÀNG (GOLD)
            </div>

            <div className="flex items-center gap-1 text-[11px] text-amber-200/80 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>VIP Privilege</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          2. STEPPER HẠNG THÀNH VIÊN (BẠC -> VÀNG -> KIM CƯƠNG)
          ======================================================== */}
      <div className="mb-6 px-2 sm:px-6">
        <div className="relative flex items-center justify-between">
          {/* Thanh nối các mốc */}
          <div className="absolute top-1/2 left-6 right-6 -translate-y-1/2 h-1.5 bg-slate-200 rounded-full z-0">
            {/* Phần đã đạt đến hạng Vàng */}
            <div className="h-full bg-[#1E4FD8] rounded-full w-1/2" />
          </div>

          {/* Mốc 1: Thành viên Bạc */}
          <div className="relative z-10 flex flex-col items-center">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-slate-300 border-2 border-white shadow-xs flex items-center justify-center text-slate-700">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold text-slate-700 mt-1.5 text-center">
              Thành viên Bạc
            </span>
            <span className="text-[10px] text-slate-400">(0đ)</span>
          </div>

          {/* Mốc 2: Thành viên Vàng (Current) */}
          <div className="relative z-10 flex flex-col items-center">
            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 border-2 border-white shadow-md flex items-center justify-center text-amber-950 ring-2 ring-amber-400/40">
              <Award className="h-5 w-5" />
            </div>
            <span className="text-[11px] sm:text-xs font-bold text-amber-700 mt-1.5 text-center">
              Thành viên Vàng
            </span>
            <span className="text-[10px] text-amber-600 font-medium">
              (3.000.000đ)
            </span>
          </div>

          {/* Mốc 3: Thành viên Kim Cương */}
          <div className="relative z-10 flex flex-col items-center">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-slate-200 border-2 border-white shadow-xs flex items-center justify-center text-slate-500">
              <Gem className="h-4 w-4" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 mt-1.5 text-center">
              Thành viên Kim Cương
            </span>
            <span className="text-[10px] text-slate-400">(10.000.000đ)</span>
          </div>
        </div>
      </div>

      {/* ========================================================
          3. THÔNG BÁO ĐỘNG LỰC THĂNG HẠNG (CALLOUT)
          ======================================================== */}
      <div className="my-6 text-center px-4">
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          Bạn còn thiếu{" "}
          <strong className="text-slate-900 font-extrabold text-sm sm:text-base">
            1.500.000đ
          </strong>{" "}
          để thăng hạng{" "}
          <strong className="text-[#1E4FD8] font-bold">Kim Cương</strong> và
          nhận ưu đãi{" "}
          <strong className="text-rose-600 font-bold">giảm 15%</strong> cho mọi
          đơn hàng
        </p>
      </div>

      {/* ========================================================
          4. THANH TIẾN ĐỘ CHI TIÊU THỰC TẾ
          ======================================================== */}
      <div className="mb-6 px-2 sm:px-4">
        {/* Progress Bar Container */}
        <div className="relative h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/60 shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-[#1E4FD8] via-amber-400 to-amber-500 rounded-full transition-all duration-700"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Labels dưới thanh tiến độ */}
        <div className="flex justify-between items-center text-[10px] sm:text-[11px] text-slate-500 mt-2">
          <span>0đ (Bạc)</span>
          <span className="font-semibold text-amber-700">3.000.000đ (Vàng)</span>
          <span className="font-semibold text-slate-700">10.000.000đ (Kim Cương)</span>
        </div>
      </div>

      {/* ========================================================
          5. BANNER ĐIỂM TÍCH LŨY HIỆN TẠI
          ======================================================== */}
      <div className="rounded-xl bg-slate-100/85 sm:bg-slate-50 border border-slate-200/90 py-3 px-4 text-center text-xs sm:text-sm text-slate-800 shadow-2xs">
        <span>Điểm tích lũy hiện tại: </span>
        <strong className="text-[#1E4FD8] font-black text-sm sm:text-base">
          1.500 điểm
        </strong>
        <span className="text-slate-500 font-medium">
          {" "}
          (Tương đương 150.000đ)
        </span>
      </div>
    </div>
  );
}
