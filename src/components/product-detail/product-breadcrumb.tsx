"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface ProductBreadcrumbProps {
  category: string;
  categorySlug: string;
  productName: string;
}

export default function ProductBreadcrumb({
  category,
  categorySlug,
  productName,
}: ProductBreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="w-full border-b border-zinc-100 bg-[#FAFAFA] py-2.5 sm:py-3"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ol className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-zinc-500 font-medium">
          <li>
            <Link
              href="/"
              className="text-[#0B4DBB] hover:text-[#0B2A6F] transition-colors"
            >
              Trang chủ
            </Link>
          </li>
          <li aria-hidden="true">
            <span className="text-zinc-400">/</span>
          </li>
          <li>
            <Link
              href="/#ao-thun"
              className="text-[#0B4DBB] hover:text-[#0B2A6F] transition-colors"
            >
              Danh mục
            </Link>
          </li>
          <li aria-hidden="true">
            <span className="text-zinc-400">/</span>
          </li>
          <li>
            <Link
              href="/#do-thu"
              className="text-[#0B4DBB] hover:text-[#0B2A6F] transition-colors"
            >
              Tất cả sản phẩm
            </Link>
          </li>
          <li aria-hidden="true">
            <span className="text-zinc-400">/</span>
          </li>
          <li className="truncate max-w-[200px] sm:max-w-md text-zinc-800 font-semibold">
            <span aria-current="page">{productName}</span>
          </li>
        </ol>
      </div>
    </nav>
  );
}

