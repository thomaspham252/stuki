"use client";

import React from "react";
import { ProductItem } from "@/types/product";
import ProductCard from "@/components/product-card";

interface CatalogProductCardProps {
  product: ProductItem;
}

export default function CatalogProductCard({ product }: CatalogProductCardProps) {
  return <ProductCard product={product} />;
}
