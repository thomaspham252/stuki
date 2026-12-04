"use client";

import React, { useState } from "react";
import ProductBreadcrumb from "./product-breadcrumb";
import ProductGallery from "./product-gallery";
import ProductInfo from "./product-info";
import ProductTabs from "./product-tabs";
import ProductOverview from "./product-overview";
import ProductMaterial from "./product-material";
import BestSellersCarousel from "./best-sellers-carousel";
import { ProductDetailType, ProductItem } from "@/types/product";

interface ProductDetailViewProps {
  product: ProductDetailType;
  relatedProducts?: ProductItem[];
}

export default function ProductDetailView({
  product,
  relatedProducts = [],
}: ProductDetailViewProps) {
  // State quản lý biến thể màu sắc đang chọn
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);

  // Gallery ảnh thay đổi linh hoạt theo màu đang chọn
  const currentColor = product.colors[selectedColorIndex] || product.colors[0];
  const activeGallery = currentColor.gallery.length > 0 ? currentColor.gallery : [currentColor.thumbnail];

  return (
    <div className="w-full bg-white pb-20">
      {/* 1. BREADCRUMB */}
      <ProductBreadcrumb
        category={product.category}
        categorySlug={product.categorySlug}
        productName={product.name}
      />

      {/* 2. KHU VỰC THÔNG TIN SẢN PHẨM CHÍNH (2 CỘT) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* CỘT TRÁI: GALLERY HÌNH ẢNH (Chiếm 7/12 cột trên Desktop) */}
          <div className="lg:col-span-7 w-full sticky top-20">
            <ProductGallery
              images={activeGallery}
              productName={product.name}
            />
          </div>

          {/* CỘT PHẢI: THÔNG TIN MUA HÀNG (Chiếm 5/12 cột trên Desktop) */}
          <div className="lg:col-span-5 w-full">
            <ProductInfo
              product={product}
              selectedColorIndex={selectedColorIndex}
              onSelectColor={setSelectedColorIndex}
            />
          </div>
        </div>

        {/* 3. TAB THÔNG TIN SẢN PHẨM (Mô tả, Giao hàng, Đổi hàng) */}
        <ProductTabs product={product} />

        {/* 4. SECTION 1: TỔNG QUAN SẢN PHẨM (Ảnh mẫu + Tiêu đề + 3 Icon + Specs) */}
        <ProductOverview overview={product.overview} />

        {/* 5. SECTION 2: CHẤT LIỆU VẢI (4 Icon: Mềm mại, Dày vừa, Ấm áp, Dễ chịu) */}
        <ProductMaterial material={product.material} />

        {/* 6. SECTION: SẢN PHẨM BÁN CHẠY (Carousel ngang tái sử dụng ProductCard) */}
        <BestSellersCarousel products={relatedProducts} />
      </section>
    </div>
  );
}

