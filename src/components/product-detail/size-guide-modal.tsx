"use client";

import React from "react";
import { X, Check } from "lucide-react";

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSize: string;
  onSelectSize: (size: string) => void;
}

const SIZE_ROWS = [
  { size: "S", height: "1m60 - 1m67", weight: "50 - 58 kg", chest: "92 - 96 cm", length: "66 cm" },
  { size: "M", height: "1m68 - 1m73", weight: "59 - 66 kg", chest: "96 - 100 cm", length: "68 cm" },
  { size: "L", height: "1m74 - 1m78", weight: "67 - 75 kg", chest: "100 - 104 cm", length: "70 cm" },
  { size: "XL", height: "1m79 - 1m85", weight: "76 - 85 kg", chest: "104 - 110 cm", length: "72 cm" },
];

export default function SizeGuideModal({
  isOpen,
  onClose,
  selectedSize,
  onSelectSize,
}: SizeGuideModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl overflow-hidden rounded-[8px] border border-slate-200 bg-white p-5 sm:p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-slate-900">
              Bảng hướng dẫn chọn size
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Thông số tham khảo theo form Regular Fit cho nam giới Việt Nam
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng size"
            className="rounded-[4px] p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Size Table */}
        <div className="mt-4 overflow-x-auto no-scrollbar rounded-[6px] border border-slate-200">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="py-2.5 px-3 font-semibold text-[#0A1F44]">Size</th>
                <th className="py-2.5 px-3 font-medium">Chiều cao</th>
                <th className="py-2.5 px-3 font-medium">Cân nặng</th>
                <th className="py-2.5 px-3 font-medium">Vòng ngực</th>
                <th className="py-2.5 px-3 font-medium text-right">Chọn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 tabular-nums">
              {SIZE_ROWS.map((row) => {
                const isCurrent = row.size === selectedSize;
                return (
                  <tr
                    key={row.size}
                    className={`transition-colors ${
                      isCurrent ? "bg-slate-50/90 text-slate-900" : "hover:bg-slate-50/50"
                    }`}
                  >
                    <td className="py-3 px-3 font-semibold text-[#0A1F44]">
                      {row.size}
                    </td>
                    <td className="py-3 px-3">{row.height}</td>
                    <td className="py-3 px-3">{row.weight}</td>
                    <td className="py-3 px-3">{row.chest}</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSize(row.size);
                          onClose();
                        }}
                        className={`inline-flex items-center justify-center rounded-[4px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          isCurrent
                            ? "bg-[#0A1F44] text-white"
                            : "border border-slate-300 bg-white text-slate-700 hover:border-[#0A1F44] hover:text-[#0A1F44]"
                        }`}
                      >
                        {isCurrent ? <Check className="h-3.5 w-3.5" /> : "Chọn"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Quiet Footnote + Footer */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500 leading-relaxed">
            Lưu ý: Nếu số đo nằm giữa 2 size, nên chọn{" "}
            <strong className="font-medium text-slate-700">size lớn hơn</strong> để mặc
            thoải mái hơn.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-[6px] border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
