"use client";

import React, { useRef, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import ProductCard from "@/components/product-card";
import { ProductItem } from "@/types/product";
import { Check, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

interface DoubleDealSectionProps {
  products?: ProductItem[];
}

export default function DoubleDealSection({ products = [] }: DoubleDealSectionProps) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // Cập nhật trạng thái hiển thị của nút <> theo vị trí trượt thực tế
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

  // Trượt sang trái mượt mà (smooth slide)
  const handlePrev = () => {
    if (carouselRef.current) {
      const amount = carouselRef.current.clientWidth;
      carouselRef.current.scrollBy({ left: -amount, behavior: "smooth" });
    }
  };

  // Trượt sang phải mượt mà (smooth slide)
  const handleNext = () => {
    if (carouselRef.current) {
      const amount = carouselRef.current.clientWidth;
      carouselRef.current.scrollBy({ left: amount, behavior: "smooth" });
    }
  };

  return (
    <section id="double-deal" className="w-full py-6 sm:py-8 bg-white overflow-hidden">
      <div className="mx-auto max-w-[1520px] px-4 sm:px-6 lg:px-8">
        {/* Banner STUKI New Season Offer - dùng Next/Image trực tiếp tránh lỗi ảnh SVG bị chặn */}
        <div className="mb-6 sm:mb-8 w-full overflow-hidden rounded-2xl border border-sky-200 bg-gradient-to-br from-[#F0F7FF] via-[#E1EFFD] to-[#D2E6FA] shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center p-5 sm:p-8 lg:p-10">
            {/* Left: Model Photo */}
            <div className="lg:col-span-4">
              <div className="relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-[4/5] w-full overflow-hidden rounded-xl border-4 border-white shadow-md bg-slate-200">
                <Image
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=800&auto=format&fit=crop"
                  alt="STUKI Men Collection"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 360px"
                  className="object-cover object-top"
                />
                <div className="absolute bottom-3 left-3 rounded-full bg-[#0B2A6F]/90 px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
                  STUKI MEN COLLECTION
                </div>
              </div>
            </div>

            {/* Center: Offer Copy */}
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B2A6F] px-3.5 py-1.5 text-[11px] font-black uppercase tracking-widest text-white">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                STUKI COLLECTION
              </span>

              <div>
                <p className="text-3xl sm:text-5xl font-black tracking-tight text-[#0B2A6F] uppercase leading-none">
                  ƯU ĐÃI MÙA MỚI
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="rounded-md bg-[#E60012] px-3 py-1 text-xs font-black uppercase tracking-wider text-white">
                    SALE UP TO
                  </span>
                  <span className="text-3xl sm:text-4xl font-black text-[#0B2A6F] tracking-tight">
                    +50%
                  </span>
                </div>
              </div>

              <p className="text-sm font-medium text-slate-600">
                Ưu đãi dành riêng cho bộ sưu tập áo thun, sơ mi, áo khoác và quần jeans STUKI.
              </p>

              <ul className="space-y-2 text-xs sm:text-sm font-semibold text-slate-800">
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0B2A6F] text-white">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  Miễn phí giao hàng toàn quốc đơn từ 399K
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0B2A6F] text-white">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  Đổi trả miễn phí tận nhà trong 30 ngày
                </li>
              </ul>
            </div>

            {/* Right: CTA Card */}
            <div className="lg:col-span-3">
              <div className="rounded-2xl bg-white p-5 sm:p-6 shadow-md border border-sky-100 space-y-4">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  ƯU ĐÃI THÀNH VIÊN STUKI
                </div>
                <div className="rounded-xl border border-dashed border-[#0B2A6F]/30 bg-sky-50/70 p-3.5">
                  <div className="text-lg font-black text-[#0B2A6F]">FREESHIP 399K</div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    Áp dụng tự động tại bước thanh toán
                  </div>
                </div>
                <Link
                  href="/collections/all"
                  className="flex w-full items-center justify-center rounded-xl bg-[#0B2A6F] px-5 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-[#092259] transition-colors"
                >
                  KHÁM PHÁ NGAY
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Khu vực Carousel sản phẩm có hiệu ứng trượt ngang mượt mà (Smooth Slide) */}
        <div className="relative">
          {/* Nút điều hướng Carousel Trái */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Sản phẩm trước"
            disabled={!canScrollLeft}
            className="absolute -left-2.5 sm:-left-4 md:-left-5 top-1/2 z-30 -translate-y-1/2 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-[6px] bg-white text-zinc-800 shadow-md border border-zinc-200 hover:bg-[#0B4DBB] hover:text-white transition-all disabled:opacity-20 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </button>

          {/* Nút điều hướng Carousel Phải */}
          <button
            type="button"
            onClick={handleNext}
            aria-label="Sản phẩm tiếp theo"
            disabled={!canScrollRight}
            className="absolute -right-2.5 sm:-right-4 md:-right-5 top-1/2 z-30 -translate-y-1/2 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-[6px] bg-white text-zinc-800 shadow-md border border-zinc-200 hover:bg-[#0B4DBB] hover:text-white transition-all disabled:opacity-20 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </button>

          {/* Dải sản phẩm trượt ngang (Slide animation):
              - Trên điện thoại (Mobile): Hiện đúng 2 sản phẩm trên 1 khung nhìn (w-[calc(50%-6px)])
              - Trên máy tính bảng (Tablet): Hiện 3 sản phẩm (sm:w-[calc((100%-32px)/3)])
              - Trên máy tính (Desktop): Hiện 5 sản phẩm (lg:w-[calc((100%-64px)/5)])
              - Có hiệu ứng trượt lướt mượt mà, không bị giật/reload, hỗ trợ cả vuốt ngón tay trên điện thoại
          */}
          <div
            ref={carouselRef}
            onScroll={updateScrollButtons}
            className="flex gap-3 sm:gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory py-2 scrollbar-none [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {products.map((product) => (
              <div
                key={product.id}
                className="shrink-0 snap-start w-[calc(50%-6px)] sm:w-[calc((100%-32px)/3)] lg:w-[calc((100%-64px)/5)]"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>

        {/* Nút "Xem tất cả" căn giữa bên dưới */}
        <div className="mt-8 flex justify-center">
          <button className="rounded-[3px] border border-[#0b2b68] bg-transparent px-8 py-2 text-xs font-bold uppercase tracking-widest text-[#0b2b68] transition-colors hover:bg-[#0b2b68] hover:text-white cursor-pointer">
            Xem tất cả
          </button>
        </div>
      </div>
    </section>
  );
}
