"use client";

import React, { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import { ProductItem } from "@/types/product";
import CatalogHero from "./catalog-hero";
import CatalogFilterBar, { CATALOG_CATEGORIES } from "./catalog-filter-bar";
import CatalogProductCard from "./catalog-product-card";
import CatalogPagination from "./catalog-pagination";
import CatalogSeoSection from "./catalog-seo-section";
import { Loader2 } from "lucide-react";

interface CatalogViewProps {
  initialProducts: ProductItem[];
  total: number;
  initialPage: number;
  totalPages: number;
  initialCategory?: string;
  initialSearch?: string;
}

const ITEMS_PER_PAGE = 20; // 4 rows x 5 columns on desktop

function normalizeCategoryParam(raw?: string): string {
  if (!raw) return "all";
  const c = raw.toLowerCase().trim();
  if (CATALOG_CATEGORIES.some((cat) => cat.id === c)) return c;
  if (c === "do-thu" || c === "ao-khoac" || c === "ao-ni-len" || c === "hoodie") {
    return "do-thu";
  }
  if (c.startsWith("ao") || c === "tank-top") return "ao";
  if (c.startsWith("quan")) return "quan";
  if (
    c === "phu-kien" ||
    c === "giay-dep" ||
    c === "balo-tui-vi" ||
    c === "non" ||
    c === "that-lung" ||
    c === "vo" ||
    c === "mat-kinh"
  ) {
    return "phu-kien";
  }
  return "all";
}

export default function CatalogView({
  initialProducts,
  total,
  initialPage,
  initialCategory,
  initialSearch = "",
}: CatalogViewProps) {
  const [activeCategory, setActiveCategory] = useState<string>(() =>
    normalizeCategoryParam(initialCategory)
  );
  const [activeSort, setActiveSort] = useState<string>("newest");
  const [searchTerm, setSearchTerm] = useState<string>(initialSearch);
  const [currentPage, setCurrentPage] = useState<number>(initialPage || 1);
  const [isPending, startTransition] = useTransition();

  // Filter & Sort products locally (or via refetch)
  const filteredAndSortedProducts = useMemo(() => {
    let list = [...initialProducts];

    const q = searchTerm.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    // Filter by category
    if (activeCategory !== "all") {
      if (activeCategory === "do-thu") {
        list = list.filter((p) => {
          const cat = p.category.toLowerCase();
          const name = p.name.toLowerCase();
          return (
            cat.includes("thu đông") ||
            cat.includes("đồ thu") ||
            cat.includes("khoác") ||
            name.includes("khoác") ||
            name.includes("nỉ") ||
            name.includes("len") ||
            name.includes("hoodie")
          );
        });
      } else if (activeCategory === "ao") {
        list = list.filter(
          (p) =>
            p.category.toLowerCase().includes("áo") ||
            p.name.toLowerCase().includes("áo")
        );
      } else if (activeCategory === "quan") {
        list = list.filter(
          (p) =>
            p.category.toLowerCase().includes("quần") ||
            p.name.toLowerCase().includes("quần") ||
            p.name.toLowerCase().includes("jeans") ||
            p.name.toLowerCase().includes("khaki") ||
            p.name.toLowerCase().includes("short")
        );
      } else if (activeCategory === "phu-kien") {
        list = list.filter(
          (p) =>
            p.category.toLowerCase().includes("phụ kiện") ||
            p.name.toLowerCase().includes("dây nịt") ||
            p.name.toLowerCase().includes("thắt lưng") ||
            p.name.toLowerCase().includes("vớ") ||
            p.name.toLowerCase().includes("nón") ||
            p.name.toLowerCase().includes("túi")
        );
      }
    }

    // Sort products
    if (activeSort === "price_asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (activeSort === "price_desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (activeSort === "bestseller") {
      list.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    } else {
      // newest
      list.sort((a, b) => (b.badge === "HÀNG MỚI" ? 1 : 0) - (a.badge === "HÀNG MỚI" ? 1 : 0));
    }

    return list;
  }, [initialProducts, activeCategory, activeSort, searchTerm]);

  const computedTotalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedProducts.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(Math.max(1, currentPage), computedTotalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredAndSortedProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredAndSortedProducts, safePage]);

  // Handle Category Change
  const handleSelectCategory = (catId: string) => {
    startTransition(() => {
      setActiveCategory(catId);
      setCurrentPage(1);
    });
  };

  // Handle Sort Change
  const handleSelectSort = (sortVal: string) => {
    startTransition(() => {
      setActiveSort(sortVal);
    });
  };

  // Handle Page Change
  const handlePageChange = (page: number) => {
    startTransition(() => {
      setCurrentPage(page);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 380, behavior: "smooth" });
      }
    });
  };

  const currentCategoryLabel =
    CATALOG_CATEGORIES.find((c) => c.id === activeCategory)?.label || "Tất cả sản phẩm";

  return (
    <div className="w-full min-h-screen bg-white">
      {/* 
        ============================================================
        1. BREADCRUMB
        ============================================================
      */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 text-xs text-slate-500">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5">
          <Link href="/" className="hover:text-slate-900 transition-colors">
            Trang chủ
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-800">
            {activeCategory === "all" ? "Tất cả sản phẩm" : currentCategoryLabel}
          </span>
        </nav>
      </div>

      {/* 
        ============================================================
        2. HERO CATEGORY BANNER (3 MODELS LOOKBOOK)
        ============================================================
      */}
      <CatalogHero
        title="TẤT CẢ&#10;SẢN PHẨM"
        subtitle="ALL ITEMS"
        imageSrc="/images/all-products-hero.jpg"
      />

      {/* 
        ============================================================
        3. CATEGORY TABS & SORT CONTROLS
        ============================================================
      */}
      <CatalogFilterBar
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
        activeSort={activeSort}
        onSelectSort={handleSelectSort}
        totalCount={filteredAndSortedProducts.length || total}
      />

      {/* 
        ============================================================
        4. 5-COLUMN PRODUCT GRID (290x480 CARD PROPORTIONS)
        ============================================================
      */}
      <div className="mx-auto max-w-[1520px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {searchTerm.trim() && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-[6px] border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
            <span className="text-slate-600">
              Kết quả tìm kiếm cho:{" "}
              <strong className="font-semibold text-slate-900">
                &ldquo;{searchTerm.trim()}&rdquo;
              </strong>{" "}
              ({filteredAndSortedProducts.length} sản phẩm)
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setCurrentPage(1);
              }}
              className="font-semibold text-[#0A1F44] hover:underline cursor-pointer"
            >
              Xóa tìm kiếm
            </button>
          </div>
        )}

        {isPending ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#0A1B39]" />
          </div>
        ) : filteredAndSortedProducts.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-sm font-semibold text-slate-500">
              Không tìm thấy sản phẩm nào trong danh mục này.
            </p>
            <button
              onClick={() => setActiveCategory("all")}
              className="mt-4 inline-flex px-4 py-2 rounded-[4px] bg-[#0A1B39] text-white text-xs font-bold uppercase tracking-wider"
            >
              Xem tất cả sản phẩm
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-4.5">
            {paginatedProducts.map((product) => (
              <CatalogProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* 
          ============================================================
          5. PAGINATION
          ============================================================
        */}
        <CatalogPagination
          currentPage={safePage}
          totalPages={computedTotalPages}
          onPageChange={handlePageChange}
        />
      </div>

      {/* 
        ============================================================
        6. SEO BRAND STORY ACCORDION
        ============================================================
      */}
      <CatalogSeoSection />
    </div>
  );
}
