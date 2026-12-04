"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Eye,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Plus,
  Minus,
  Check,
  Sparkles,
  Loader2,
} from "lucide-react";

export default function ComponentPreviewPage() {
  const [selectedSize, setSelectedSize] = useState("L");
  const [selectedColor, setSelectedColor] = useState("navy");
  const [activeTab, setActiveTab] = useState("all");
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const colors = [
    { id: "navy", name: "Xanh Đen", hex: "#18263E" },
    { id: "grey", name: "Xám Tiêu", hex: "#6B7280" },
    { id: "black", name: "Đen Tuyền", hex: "#111111" },
    { id: "beige", name: "Be Sáng", hex: "#D9D0BE" },
  ];

  const sizes = [
    { label: "S", inStock: true },
    { label: "M", inStock: true },
    { label: "L", inStock: true },
    { label: "XL", inStock: true },
    { label: "2XL", inStock: false },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-10 pb-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] text-xs font-bold bg-[#0A1F44] text-white mb-2">
              <Sparkles className="h-3 w-3 text-amber-400" />
              <span>STUKI DESIGN SYSTEM & UI PREVIEW</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-900">
              Thư Viện Nút & Thành Phần Giao Diện
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Định hướng thiết kế nam tính, sắc nét (Modern Urban & TechDenim): bo góc vừa phải [4px - 6px], không bo tròn mềm (no rounded-full).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-[#1E4FD8] bg-white border border-slate-200 px-3.5 py-2 rounded-[6px] shadow-2xs hover:border-slate-300 transition-all"
            >
              <span>← Trang chủ</span>
            </Link>
            <Link
              href="/products/ao-khoac-ni-nam-belvar-form-regular"
              className="inline-flex items-center gap-1 text-xs font-bold text-white bg-[#1E4FD8] hover:bg-[#163eb0] px-3.5 py-2 rounded-[6px] shadow-xs transition-all"
            >
              <span>Chi tiết sản phẩm →</span>
            </Link>
          </div>
        </div>

        <div className="space-y-10">
          {/* 1. NÚT CHÍNH (PRIMARY CTA BUTTONS) */}
          <section className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs">
            <div className="mb-5 pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900">
                  1. Nút Hành Động Chính (Bo góc 6px - Hiện đại & Nam tính)
                </h2>
                <p className="text-xs text-slate-500">Nút thêm giỏ hàng, mua ngay, đăng nhập, nộp form</p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-400">rounded-[6px]</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Nút Thêm vào giỏ */}
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/60 flex flex-col justify-between gap-3">
                <span className="text-xs font-bold text-slate-600">Thêm Vào Giỏ Hàng (PDP)</span>
                <button
                  type="button"
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-[6px] border-2 border-[#0B2A6F] text-[#0B2A6F] text-xs sm:text-sm font-black uppercase tracking-widest hover:bg-[#0B2A6F] hover:text-white transition-all shadow-xs cursor-pointer active:scale-98"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>THÊM VÀO GIỎ HÀNG</span>
                </button>
              </div>

              {/* Nút Mua ngay */}
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/60 flex flex-col justify-between gap-3">
                <span className="text-xs font-bold text-slate-600">Mua Ngay (High Impact)</span>
                <button
                  type="button"
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-[6px] bg-[#0B2A6F] text-white text-xs sm:text-sm font-black uppercase tracking-widest hover:bg-[#1E4FD8] transition-all shadow-md hover:shadow-lg cursor-pointer active:scale-98"
                >
                  <span>MUA NGAY (FREESHIP)</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Nút Auth / Submit */}
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/60 flex flex-col justify-between gap-3">
                <span className="text-xs font-bold text-slate-600">Nút Đăng Nhập / Đăng Ký</span>
                <button
                  type="button"
                  onClick={() => {
                    setIsLoading(true);
                    setTimeout(() => setIsLoading(false), 1500);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-[6px] bg-[#1E4FD8] hover:bg-[#163eb0] text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer active:scale-98"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>ĐANG XỬ LÝ...</span>
                    </>
                  ) : (
                    <span>ĐĂNG NHẬP NGAY</span>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* 2. NÚT ĐIỀU HƯỚNG CAROUSEL & QUICK ACTION (PRODUCT CARD BUTTONS) */}
          <section className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs">
            <div className="mb-5 pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900">
                  2. Nút Điều Hướng Trượt & Thao Tác Thẻ Sản Phẩm
                </h2>
                <p className="text-xs text-slate-500">Nút mũi tên &lt; &gt; chuyển thành góc vuông bo nhẹ [6px] thay vì hình tròn</p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-400">rounded-[6px]</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Nút mũi tên Carousel */}
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/60 flex flex-col justify-between gap-3">
                <span className="text-xs font-bold text-slate-600">Cặp Nút Trượt Carousel (&lt; &gt;)</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Previous"
                    className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-[6px] bg-white text-zinc-800 shadow-md border border-zinc-200 hover:bg-[#0B4DBB] hover:text-white transition-all cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5 stroke-[2.5]" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next"
                    className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-[6px] bg-white text-zinc-800 shadow-md border border-zinc-200 hover:bg-[#0B4DBB] hover:text-white transition-all cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5 stroke-[2.5]" />
                  </button>
                  <span className="text-xs text-slate-500 font-medium">Bo góc 6px sắc sảo</span>
                </div>
              </div>

              {/* Nút Xem nhanh / Mua nhanh trên thẻ sản phẩm */}
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/60 flex flex-col justify-between gap-3">
                <span className="text-xs font-bold text-slate-600">Hộp Thao Tác Hover Thẻ Sản Phẩm</span>
                <div className="inline-flex items-center gap-2 rounded-[6px] bg-white/95 px-3 py-1.5 shadow-md border border-zinc-200/80 backdrop-blur-xs w-fit">
                  <button
                    type="button"
                    title="Thêm vào giỏ"
                    className="p-1.5 rounded-[4px] text-zinc-800 hover:text-[#0B4DBB] hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    <ShoppingCart className="h-4 w-4" />
                  </button>
                  <div className="h-3.5 w-px bg-zinc-300" />
                  <button
                    type="button"
                    title="Xem nhanh"
                    className="p-1.5 rounded-[4px] text-zinc-800 hover:text-[#0B4DBB] hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Nút Xem tất cả dạng Outline */}
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/60 flex flex-col justify-between gap-3">
                <span className="text-xs font-bold text-slate-600">Nút &quot;Xem tất cả&quot; Đáy Section</span>
                <button
                  type="button"
                  className="w-fit rounded-[3px] border border-[#0b2b68] bg-transparent px-8 py-2 text-xs font-bold uppercase tracking-widest text-[#0b2b68] transition-colors hover:bg-[#0b2b68] hover:text-white cursor-pointer"
                >
                  XEM TẤT CẢ
                </button>
              </div>
            </div>
          </section>

          {/* 3. NÚT CHỌN BIẾN THỂ (SIZE & COLOR SWATCHES) */}
          <section className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs">
            <div className="mb-5 pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900">
                  3. Nút Chọn Kích Thước (Size) & Màu Sắc (Color)
                </h2>
                <p className="text-xs text-slate-500">Nút size bo góc nhẹ 4px vuông vức, nam tính</p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-400">rounded-[4px]</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Bộ chọn Size */}
              <div className="p-5 rounded-lg bg-slate-50 border border-slate-200/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Kích thước đang chọn: <strong className="text-[#0B2A6F]">{selectedSize}</strong>
                  </span>
                  <span className="text-[11px] text-slate-400">2XL là size hết hàng mẫu</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {sizes.map((s) => {
                    const isSelected = selectedSize === s.label;
                    if (!s.inStock) {
                      return (
                        <button
                          key={s.label}
                          type="button"
                          disabled
                          className="h-10 min-w-10 px-3.5 rounded-[4px] border border-dashed border-zinc-300 text-zinc-400 text-xs font-bold relative opacity-60 cursor-not-allowed overflow-hidden flex items-center justify-center"
                        >
                          <span>{s.label}</span>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-full h-px bg-zinc-400 rotate-45" />
                          </div>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => setSelectedSize(s.label)}
                        className={`h-10 min-w-10 px-3.5 rounded-[4px] text-xs font-black transition-all cursor-pointer flex items-center justify-center ${
                          isSelected
                            ? "bg-[#0B2A6F] text-white shadow-xs scale-102"
                            : "bg-white text-zinc-800 border border-zinc-300 hover:border-zinc-500"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bộ chọn Màu (Swatches) */}
              <div className="p-5 rounded-lg bg-slate-50 border border-slate-200/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Màu sắc đang chọn:{" "}
                    <strong className="text-[#0B2A6F]">
                      {colors.find((c) => c.id === selectedColor)?.name}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {colors.map((c) => {
                    const isSelected = selectedColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedColor(c.id)}
                        title={c.name}
                        className={`relative h-9 w-9 rounded-[6px] transition-all cursor-pointer flex items-center justify-center ${
                          isSelected
                            ? "ring-2 ring-[#0B2A6F] ring-offset-2 scale-105"
                            : "hover:scale-105 opacity-85 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {isSelected && <Check className="h-4 w-4 text-white drop-shadow-sm" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 4. TABS & BỘ ĐẾM SỐ LƯỢNG */}
          <section className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs">
            <div className="mb-5 pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900">
                  4. Nút Tab Danh Mục (Chuyển từ bo tròn sang bo nhẹ 4px)
                </h2>
                <p className="text-xs text-slate-500">Các nút tab phân loại sắc nét chuẩn thời trang nam</p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-400">rounded-[4px]</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              {/* Nút Tab phân loại */}
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/60 space-y-3">
                <span className="text-xs font-bold text-slate-600">Tab Phân Loại (Khối bo nhẹ)</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "all", label: "TẤT CẢ JEANS" },
                    { id: "cool", label: "SIÊU MÁT" },
                    { id: "light", label: "SIÊU NHẸ" },
                    { id: "stretch", label: "SIÊU CO GIÃN" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`rounded-[4px] px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        activeTab === t.id
                          ? "bg-[#0b2b68] text-white shadow-xs"
                          : "bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-100"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bộ Tăng Giảm Số Lượng */}
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/60 space-y-3">
                <span className="text-xs font-bold text-slate-600">Bộ Đếm Số Lượng (+ / -)</span>
                <div className="inline-flex items-center rounded-[6px] border border-zinc-300 bg-white shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="flex h-10 w-10 items-center justify-center text-zinc-600 hover:text-black hover:bg-zinc-100 rounded-l-[5px] transition-colors cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-12 text-center text-sm font-bold text-zinc-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    className="flex h-10 w-10 items-center justify-center text-zinc-600 hover:text-black hover:bg-zinc-100 rounded-r-[5px] transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 5. HUY HIỆU & BADGES */}
          <section className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs">
            <div className="mb-5 pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900">
                  5. Các Nhãn Khuyến Mãi & Badge Trạng Thái
                </h2>
                <p className="text-xs text-slate-500">Badge góc vát sắc nét hoặc bo viền 4px</p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-400">rounded-[4px] / Skew</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-block px-3 py-1 bg-[#E60012] text-white text-[11px] font-black uppercase tracking-wider skew-x-[-8deg] shadow-xs">
                SALE -18%
              </span>
              <span className="inline-block px-3 py-1 bg-amber-500 text-white text-[11px] font-black uppercase tracking-wider skew-x-[-8deg] shadow-xs">
                HÀNG MỚI
              </span>
              <span className="inline-block px-3 py-1 bg-[#0B2A6F] text-white text-[11px] font-black uppercase tracking-wider skew-x-[-8deg] shadow-xs">
                HOT
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Còn hàng (In Stock)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] text-xs font-bold bg-zinc-100 text-zinc-500 border border-zinc-200">
                <span>Hết hàng (Out of Stock)</span>
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-[4px] text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                <Sparkles className="h-3 w-3 text-amber-500" />
                <span>Hội viên Vàng VIP</span>
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
