"use client";

import React from "react";
import Image from "next/image";
import { Activity, Layers, Thermometer } from "lucide-react";
import { ProductDetailType } from "@/types/product";

interface ProductOverviewProps {
  overview: ProductDetailType["overview"];
}

export default function ProductOverview({ overview }: ProductOverviewProps) {
  // Render đúng icon theo key
  const renderIcon = (type: "activity" | "layers" | "thermometer") => {
    switch (type) {
      case "activity":
        return <Activity className="h-6 w-6 stroke-[2.2]" />;
      case "layers":
        return <Layers className="h-6 w-6 stroke-[2.2]" />;
      case "thermometer":
        return <Thermometer className="h-6 w-6 stroke-[2.2]" />;
    }
  };

  return (
    <section className="w-full mt-12 pt-8 border-t border-zinc-200">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* BÊN TRÁI: HÌNH ẢNH NGƯỜI MẪU MẶC SẢN PHẨM */}
        <div className="relative aspect-4/5 w-full overflow-hidden rounded-2xl bg-zinc-100 shadow-sm border border-zinc-200">
          <Image
            src={overview.modelImage}
            alt="Người mẫu mặc Áo Khoác Nỉ Nam Belvar"
            fill
            sizes="(max-width: 768px) 100vw, 550px"
            className="object-cover object-center transition-transform duration-700 hover:scale-103"
          />
        </div>

        {/* BÊN PHẢI: TIÊU ĐỀ + 3 ICON + THÔNG SỐ */}
        <div className="flex flex-col justify-center">
          {/* Tiêu đề MÔ TẢ SẢN PHẨM */}
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#0B2A6F]">
            MÔ TẢ SẢN PHẨM
          </h2>

          {/* 3 Icon khung vuông: NĂNG ĐỘNG, DỄ LAYER, GIỮ ẤM */}
          <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4 max-w-md">
            {overview.badges.map((b) => (
              <div
                key={b.label}
                className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white p-3.5 sm:p-4 text-center shadow-2xs hover:border-[#0B2A6F] hover:shadow-xs transition-all group"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-[#0B2A6F] group-hover:bg-[#0B2A6F] group-hover:text-white transition-colors">
                  {renderIcon(b.icon)}
                </div>
                <span className="mt-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-zinc-900">
                  {b.label}
                </span>
              </div>
            ))}
          </div>

          {/* Danh sách thông số: Chất liệu, Màu sắc, Kiểu dáng, Phù hợp */}
          <div className="mt-8 space-y-3.5 max-w-md text-sm sm:text-base border-t border-zinc-100 pt-6">
            {overview.specs.map((spec) => (
              <div key={spec.label} className="flex items-baseline gap-2">
                <span className="font-bold text-zinc-900 shrink-0 w-24">
                  {spec.label}
                </span>
                <span className="text-zinc-600 font-medium">{spec.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

