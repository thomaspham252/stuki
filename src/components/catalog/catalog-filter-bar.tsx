"use client";

import React from "react";
import { LayoutGrid, Shirt, Watch, ChevronDown } from "lucide-react";

function JacketIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M9 4h6l4 3 2 7-3 1-1-4v9H7v-9l-1 4-3-1 2-7 4-3Z" />
      <path d="M12 4v16" />
      <path d="M9 4l3 3 3-3" />
    </svg>
  );
}

function TrousersIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M6 3h12l1.5 18h-5l-2.5-10-2.5 10h-5L6 3Z" />
      <path d="M6 7h12" />
    </svg>
  );
}

export interface CategoryOption {
  id: string;
  label: string;
  slug?: string;
  icon: React.ReactNode;
}

export const CATALOG_CATEGORIES: CategoryOption[] = [
  {
    id: "all",
    label: "Tất Cả",
    slug: undefined,
    icon: <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.85} />,
  },
  {
    id: "do-thu",
    label: "Đồ Thu Đông",
    slug: "do-thu",
    icon: <JacketIcon />,
  },
  {
    id: "ao",
    label: "Áo",
    slug: "ao-nam",
    icon: <Shirt className="h-3.5 w-3.5" strokeWidth={1.85} />,
  },
  {
    id: "quan",
    label: "Quần",
    slug: "quan-nam",
    icon: <TrousersIcon />,
  },
  {
    id: "phu-kien",
    label: "Phụ Kiện",
    slug: "phu-kien",
    icon: <Watch className="h-3.5 w-3.5" strokeWidth={1.85} />,
  },
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Mới nhất" },
  { value: "bestseller", label: "Bán chạy nhất" },
  { value: "price_asc", label: "Giá tăng dần" },
  { value: "price_desc", label: "Giá giảm dần" },
];

interface CatalogFilterBarProps {
  activeCategory: string;
  onSelectCategory: (catId: string, slug?: string) => void;
  activeSort: string;
  onSelectSort: (sortVal: string) => void;
  totalCount: number;
}

export default function CatalogFilterBar({
  activeCategory,
  onSelectCategory,
  activeSort,
  onSelectSort,
  totalCount,
}: CatalogFilterBarProps) {
  return (
    <div className="w-full py-4 sm:py-5 border-b border-slate-200/90 bg-white sticky top-16 z-30 transition-shadow">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        {/* Quick Filter Pills (Left) */}
        <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto scrollbar-none py-0.5">
          {CATALOG_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id, cat.slug)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-[13px] font-bold rounded-[6px] transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-[#0A1B39] text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200/80 hover:text-slate-900 border border-slate-200/60"
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Sort & Count Controls (Right) */}
        <div className="flex items-center justify-between md:justify-end gap-3 text-xs sm:text-[13px]">
          <span className="text-slate-400 font-medium hidden sm:inline">
            <strong className="text-slate-700 font-bold">{totalCount}</strong> sản phẩm
          </span>

          <div className="relative inline-flex items-center gap-1.5 text-slate-700">
            <span className="text-slate-500 font-medium">Xem theo:</span>
            <div className="relative">
              <select
                value={activeSort}
                onChange={(e) => onSelectSort(e.target.value)}
                className="appearance-none bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-[6px] pl-3 pr-8 py-1.5 text-xs sm:text-[13px] font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0A1B39]/20 cursor-pointer transition-colors"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
