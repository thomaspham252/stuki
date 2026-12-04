"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import ProductCard from "@/components/product-card";
import { ProductItem } from "@/types/product";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface BestSellersCarouselProps {
  products: ProductItem[];
}

export default function BestSellersCarousel({ products }: BestSellersCarouselProps) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollButtons = () => {
    if (carouselRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
      setCanScrollLeft(scrollLeft > 6);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 6);
    }
  };

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, []);

  const handlePrev = () => {
    if (carouselRef.current) {
      const amount = carouselRef.current.clientWidth;
      carouselRef.current.scrollBy({ left: -amount, behavior: "smooth" });
    }
  };

  const handleNext = () => {
    if (carouselRef.current) {
      const amount = carouselRef.current.clientWidth;
      carouselRef.current.scrollBy({ left: amount, behavior: "smooth" });
    }
  };

  return (
    <section className="w-full mt-16 pt-8 border-t border-zinc-200">
      {/* Tiêu đề section */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-zinc-950">
            Sản phẩm bán chạy
          </h2>
          <p className="text-xs text-zinc-500 font-medium mt-0.5">
            Những thiết kế được yêu thích nhất trong mùa này
          </p>
        </div>

        {/* Nút điều hướng desktop */}
        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            disabled={!canScrollLeft}
            aria-label="Xem sản phẩm trước"
            className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-zinc-200 bg-white text-zinc-700 shadow-2xs hover:bg-[#0B2A6F] hover:text-white transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={!canScrollRight}
            aria-label="Xem sản phẩm kế tiếp"
            className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-zinc-200 bg-white text-zinc-700 shadow-2xs hover:bg-[#0B2A6F] hover:text-white transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Carousel ngang */}
      <div className="relative">
        {/* Nút điều hướng cạnh trái (floating trên mobile/tablet) */}
        <button
          type="button"
          onClick={handlePrev}
          disabled={!canScrollLeft}
          aria-label="Sản phẩm trước"
          className="sm:hidden absolute -left-2 top-1/2 -translate-y-1/2 z-20 flex h-7 w-7 items-center justify-center rounded-[6px] bg-white/95 text-zinc-800 shadow-md border border-zinc-200 disabled:opacity-20 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {/* Nút điều hướng cạnh phải (floating trên mobile/tablet) */}
        <button
          type="button"
          onClick={handleNext}
          disabled={!canScrollRight}
          aria-label="Sản phẩm tiếp theo"
          className="sm:hidden absolute -right-2 top-1/2 -translate-y-1/2 z-20 flex h-7 w-7 items-center justify-center rounded-[6px] bg-white/95 text-zinc-800 shadow-md border border-zinc-200 disabled:opacity-20 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        {/* Dải trượt thẻ sản phẩm: 2 card trên mobile, 3 trên tablet, 5 trên desktop */}
        <div
          ref={carouselRef}
          onScroll={updateScrollButtons}
          className="flex gap-3 sm:gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory py-2 scrollbar-none [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {products.map((prod) => (
            <div
              key={prod.id}
              className="shrink-0 snap-start w-[calc(50%-6px)] sm:w-[calc((100%-32px)/3)] lg:w-[calc((100%-64px)/5)]"
            >
              <ProductCard product={prod} />
            </div>
          ))}
        </div>
      </div>

      {/* Nút "Xem tất cả" (Bo tròn 3px theo quy chuẩn) */}
      <div className="mt-8 flex justify-center">
        <Link
          href="/#do-thu"
          className="rounded-[3px] border border-[#0B2A6F] bg-transparent px-8 py-2 text-xs font-bold uppercase tracking-widest text-[#0B2A6F] transition-colors hover:bg-[#0B2A6F] hover:text-white cursor-pointer"
        >
          Xem tất cả
        </Link>
      </div>
    </section>
  );
}

