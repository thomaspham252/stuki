"use client";

import React from "react";
import Image from "next/image";
import { ProductDetailType } from "@/types/product";

interface ProductFeaturesProps {
  features: ProductDetailType["features"];
}

export default function ProductFeatures({ features }: ProductFeaturesProps) {
  return (
    <section className="w-full mt-14 pt-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 lg:gap-8">
        {features.map((feat) => (
          <div
            key={feat.title}
            className="flex flex-col rounded-2xl bg-white overflow-hidden border border-zinc-200/90 shadow-2xs group hover:shadow-md transition-all duration-300"
          >
            {/* Ảnh chi tiết */}
            <div className="relative aspect-4/3 w-full overflow-hidden bg-zinc-100">
              <Image
                src={feat.image}
                alt={feat.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
              />
            </div>

            {/* Tiêu đề & mô tả bên dưới */}
            <div className="flex flex-col p-5 text-center">
              <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-[#0B2A6F]">
                {feat.title}
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-zinc-600 font-medium leading-relaxed">
                {feat.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

