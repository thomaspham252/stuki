import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailView from "@/components/product-detail/product-detail-view";
import { getProductDetail, getBestsellers } from "@/lib/products-api";

// Cho phép route chờ dữ liệu động ở runtime trong Next.js 16 Cache Components
export const instant = false;

interface Props {
  params: Promise<{ id: string }> | { id: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const product = await getProductDetail(resolvedParams.id);
  if (!product) {
    return {
      title: "Không tìm thấy sản phẩm | STUKI",
      description: "Sản phẩm bạn đang tìm kiếm không tồn tại hoặc đã ngừng kinh doanh.",
    };
  }
  return {
    title: `${product.name} - ${product.sku} | STUKI`,
    description: `Mua ngay ${product.name} chính hãng tại STUKI. Chất liệu vải cao cấp, kiểu dáng chuẩn hiện đại, ưu đãi freeship.`,
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const resolvedParams = await params;
  const [product, relatedProducts] = await Promise.all([
    getProductDetail(resolvedParams.id),
    getBestsellers(8),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <ProductDetailView
      product={product}
      relatedProducts={relatedProducts}
    />
  );
}
