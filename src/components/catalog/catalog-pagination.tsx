"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CatalogPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function CatalogPagination({
  currentPage,
  totalPages,
  onPageChange,
}: CatalogPaginationProps) {
  if (totalPages <= 1) return null;

  const pages: (number | string)[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push("...");
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (currentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  return (
    <nav
      role="navigation"
      aria-label="Phân trang sản phẩm"
      className="mt-10 mb-6 flex items-center justify-center gap-1 sm:gap-1.5"
    >
      {/* Prev */}
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-900 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
        aria-label="Trang trước"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Trước</span>
      </button>

      {/* Page Numbers */}
      <div className="flex items-center gap-1 px-1">
        {pages.map((p, idx) => {
          if (p === "...") {
            return (
              <span
                key={`ellipsis-${idx}`}
                className="flex h-9 w-7 items-center justify-center text-xs text-slate-400 select-none"
              >
                …
              </span>
            );
          }

          const isCurrent = p === currentPage;
          return (
            <button
              key={`page-${p}`}
              type="button"
              onClick={() => onPageChange(Number(p))}
              aria-current={isCurrent ? "page" : undefined}
              className={`flex h-9 min-w-[36px] px-2 items-center justify-center rounded-[6px] text-xs sm:text-[13px] tabular-nums transition-colors cursor-pointer ${
                isCurrent
                  ? "bg-[#0A1F44] font-semibold text-white"
                  : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {p}
            </button>
          );
        })}
      </div>

      {/* Next */}
      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-900 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
        aria-label="Trang sau"
      >
        <span className="hidden sm:inline">Sau</span>
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </nav>
  );
}
