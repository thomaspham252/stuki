"use client";

import React from "react";
import Image from "next/image";

interface CatalogHeroProps {
  title?: string;
  subtitle?: string;
  imageSrc?: string;
}

export default function CatalogHero({
  title = "TẤT CẢ\nSẢN PHẨM",
  subtitle = "ALL ITEMS",
  imageSrc = "/images/all-products-hero.jpg",
}: CatalogHeroProps) {
  return (
    <div className="relative w-full overflow-hidden bg-gradient-to-r from-[#edf2f8] via-[#f5f8fc] to-[#e8eef6] border-b border-slate-200/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 items-center min-h-[220px] sm:min-h-[260px] lg:min-h-[300px]">
          {/* Cột trái: Typography Tiêu Đề */}
          <div className="md:col-span-5 py-8 md:py-12 z-10 text-left">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[54px] font-black uppercase tracking-tight text-[#0A1B39] leading-[1.08] whitespace-pre-line font-sans">
              {title}
            </h1>
            <p className="mt-2 text-xs sm:text-sm md:text-base font-extrabold uppercase tracking-[0.2em] text-[#2563EB]">
              {subtitle}
            </p>
          </div>

          {/* Cột phải: Ảnh nhóm 3 model BST */}
          <div className="md:col-span-7 relative h-[220px] sm:h-[260px] lg:h-[320px] w-full flex items-end justify-center md:justify-end overflow-hidden">
            <div className="relative w-full h-full max-w-[580px] lg:max-w-[680px]">
              <Image
                src={imageSrc}
                alt="STUKI Modern Urban - All Products"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 58vw"
                className="object-cover object-center md:object-right-bottom select-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
