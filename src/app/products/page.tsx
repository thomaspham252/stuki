import React from "react";
import type { Metadata } from "next";
import CatalogView from "@/components/catalog/catalog-view";
import { getProductsCatalog } from "@/lib/products-api";

export const instant = false;

export const metadata: Metadata = {
  title: "Tất Cả Sản Phẩm | STUKI Modern Urban & TechDenim",
  description:
    "Khám phá toàn bộ bộ sưu tập thời trang nam STUKI: Áo khoác, Áo thun, Áo polo len, Quần jeans TechUrban, Quần khaki, Quần short và phụ kiện cao cấp.",
};

interface ProductsPageProps {
  searchParams?: Promise<{
    category?: string;
    sort?: string;
    page?: string;
    q?: string;
  }>;
}

export default async function ProductsIndexPage({ searchParams }: ProductsPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const page = resolvedParams.page ? parseInt(resolvedParams.page, 10) : 1;
  const category = resolvedParams.category;
  const sort = resolvedParams.sort || "newest";
  const searchQuery = resolvedParams.q || "";

  const catalog = await getProductsCatalog({
    page: 1,
    pageSize: 100,
    sort,
  });

  return (
    <CatalogView
      key={`${category || "all"}-${searchQuery}`}
      initialProducts={catalog.items}
      total={catalog.total}
      initialPage={Number.isFinite(page) && page > 0 ? page : 1}
      totalPages={catalog.totalPages}
      initialCategory={category}
      initialSearch={searchQuery}
    />
  );
}
