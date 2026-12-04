"use client";

import React from "react";
import { Sparkles, Layers, Thermometer, Feather } from "lucide-react";
import { ProductDetailType } from "@/types/product";

interface ProductMaterialProps {
  material: ProductDetailType["material"];
}

export default function ProductMaterial({ material }: ProductMaterialProps) {
  const renderIcon = (iconName: "sparkles" | "layers" | "thermometer" | "feather") => {
    switch (iconName) {
      case "sparkles":
        return <Sparkles className="h-6 w-6 stroke-[2.2]" />;
      case "layers":
        return <Layers className="h-6 w-6 stroke-[2.2]" />;
      case "thermometer":
        return <Thermometer className="h-6 w-6 stroke-[2.2]" />;
      case "feather":
        return <Feather className="h-6 w-6 stroke-[2.2]" />;
    }
  };

  return (
    <section className="w-full mt-16 py-10 bg-[#F8FAFC] rounded-2xl border border-zinc-200/80 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto text-center">
        {/* Tiêu đề CHẤT LIỆU VẢI */}
        <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#0B2A6F]">
          {material.title}
        </h2>

        {/* Đoạn giới thiệu chất liệu */}
        <p className="mt-3 text-xs sm:text-sm text-zinc-600 font-medium leading-relaxed max-w-xl mx-auto">
          {material.description}
        </p>

        {/* 4 Icon: Mềm mại, Dày vừa, Ấm áp, Dễ chịu */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
          {material.points.map((p) => (
            <div
              key={p.label}
              className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs group hover:border-[#0B2A6F] hover:shadow-xs transition-all"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#0B2A6F] group-hover:bg-[#0B2A6F] group-hover:text-white transition-colors">
                {renderIcon(p.icon)}
              </div>
              <span className="mt-3 text-xs sm:text-sm font-bold text-zinc-900">
                {p.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

