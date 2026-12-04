"use client";

import React, { useState } from "react";
import { Copy, Check, Sparkles, Gift } from "lucide-react";
import { ProfileVoucher } from "@/types/profile";

interface VouchersSectionProps {
  vouchers?: ProfileVoucher[];
}

export default function VouchersSection({ vouchers = [] }: VouchersSectionProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900">
          ƯU ĐÃI CỦA TÔI
        </h2>
        <span className="text-xs text-slate-500">
          {vouchers.length} mã khả dụng
        </span>
      </div>

      {vouchers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 sm:p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Gift className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            Hiện chưa có mã ưu đãi khả dụng
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Các mã giảm giá và đặc quyền thành viên từ hệ thống sẽ xuất hiện tại đây.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {vouchers.map((v) => {
            const isCopied = copiedCode === v.code;
            return (
              <div
                key={v.id}
                className="p-4 rounded-2xl bg-gradient-to-br from-white to-slate-50 border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all relative overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-md">
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      {v.type === "percent" ? "Đặc quyền VIP" : "Khuyến mãi"}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      HSD: {v.expiryDate}
                    </span>
                  </div>

                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    {v.title}
                  </h3>
                  <p className="text-xs font-black text-rose-600 mt-1">
                    {v.discount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Áp dụng: {v.minSpend}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-dashed border-slate-200 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded">
                    {v.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(v.code)}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      isCopied
                        ? "bg-emerald-600 text-white"
                        : "bg-[#0A1F44] hover:bg-[#1E4FD8] text-white"
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Sao chép</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
