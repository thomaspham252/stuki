"use client";

import React from "react";
import { PasswordStrengthResult } from "@/types/auth";

interface PasswordStrengthProps {
  strength: PasswordStrengthResult;
  showTips?: boolean;
}

export default function PasswordStrength({
  strength,
  showTips = false,
}: PasswordStrengthProps) {
  const { score, label } = strength;

  return (
    <div className="w-full space-y-1.5 pt-1" aria-live="polite">
      {/* 4 Thanh đo độ mạnh tối giản & hiện đại */}
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4].map((step) => {
          let barColor = "bg-slate-200/80";

          if (score >= step) {
            if (score === 1) barColor = "bg-rose-500";
            else if (score === 2) barColor = "bg-amber-500";
            else if (score === 3) barColor = "bg-sky-500";
            else if (score === 4) barColor = "bg-emerald-500";
          }

          return (
            <div
              key={step}
              className={`h-1 flex-1 rounded-full transition-all duration-300 ${barColor}`}
            />
          );
        })}
      </div>

      {/* Nhãn trạng thái */}
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-500 font-medium">Độ mạnh mật khẩu:</span>
        <span
          className={`font-bold px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider ${
            score === 1
              ? "bg-rose-50 text-rose-600 border border-rose-200/60"
              : score === 2
              ? "bg-amber-50 text-amber-700 border border-amber-200/60"
              : score === 3
              ? "bg-sky-50 text-sky-700 border border-sky-200/60"
              : score === 4
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {label}
        </span>
      </div>

      {/* Gợi ý nếu mật khẩu chưa mạnh */}
      {showTips && strength.tips.length > 0 && score < 4 && (
        <p className="text-[11px] text-slate-400">
          Gợi ý: {strength.tips.join(", ")}
        </p>
      )}
    </div>
  );
}
