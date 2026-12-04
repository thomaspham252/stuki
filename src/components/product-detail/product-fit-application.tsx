"use client";

import React from "react";
import Image from "next/image";
import { ProductDetailType } from "@/types/product";

interface ProductFitApplicationProps {
  fitApplication: ProductDetailType["fitApplication"];
}

export default function ProductFitApplication({ fitApplication }: ProductFitApplicationProps) {
  return (
    <section className="w-full mt-14 pt-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* BÊN TRÁI: HÌNH ẢNH NGƯỜI MẪU */}
        <div className="relative aspect-4/5 w-full overflow-hidden rounded-2xl bg-zinc-100 shadow-sm border border-zinc-200">
          <Image
            src={fitApplication.modelImage}
            alt="Form dáng và ứng dụng thực tế"
            fill
            sizes="(max-width: 768px) 100vw, 550px"
            className="object-cover object-center transition-transform duration-700 hover:scale-103"
          />
        </div>

        {/* BÊN PHẢI: HAI KHUNG NỘI DUNG CÓ VIỀN XANH */}
        <div className="flex flex-col gap-5 justify-center">
          {/* KHUNG 1: FORM REGULAR */}
          <div className="rounded-xl border-2 border-[#93C5FD] bg-blue-50/40 p-5 sm:p-6 shadow-2xs hover:border-[#0B4DBB] transition-colors">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-[#0B2A6F]">
              {fitApplication.fitTitle}
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-zinc-700 font-medium leading-relaxed">
              {fitApplication.fitDescription}
            </p>
          </div>

          {/* KHUNG 2: ỨNG DỤNG */}
          <div className="rounded-xl border-2 border-[#93C5FD] bg-blue-50/40 p-5 sm:p-6 shadow-2xs hover:border-[#0B4DBB] transition-colors">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-[#0B2A6F]">
              {fitApplication.applicationTitle}
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-zinc-700 font-medium leading-relaxed">
              {fitApplication.applicationDescription}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

