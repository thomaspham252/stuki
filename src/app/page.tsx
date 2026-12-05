import React from "react";
import { connection } from "next/server";
import HeroSlider from "@/components/hero-slider";
import PolicyBar from "@/components/policy-bar";
import DoubleDealSection from "@/components/double-deal-section";
import JeansSection from "@/components/jeans-section";
import AutumnSection from "@/components/autumn-section";
import TshirtSection from "@/components/tshirt-section";
import TrousersSection from "@/components/trousers-section";
import MixMatchSection from "@/components/mix-match-section";
import InstagramSection from "@/components/instagram-section";
import { getBestsellers, getProductsByCategory } from "@/lib/products-api";

export const instant = false;

export default async function Home() {
  await connection();
  const [flashSaleProducts, jeansProducts, autumnProducts, tshirtProducts, trousersProducts] =
    await Promise.all([
      getBestsellers(8, { noStore: true }),
      getProductsByCategory("jeans", 5, { noStore: true }),
      getProductsByCategory("ao-khoac", 9, { noStore: true }),
      getProductsByCategory("ao-thun", 5, { noStore: true }),
      getProductsByCategory("quan-tay", 5, { noStore: true }),
    ]);

  return (
    <div className="flex flex-col w-full">
      {/* 2. HERO BANNER full width dạng slider */}
      <HeroSlider />

      {/* 3. THANH CHÍNH SÁCH gồm 4 ô ngang */}
      <PolicyBar />

      {/* 4. KHỐI DOUBLE DEAL 11.11 (nền xanh nhạt, bo góc) */}
      <DoubleDealSection products={flashSaleProducts} />

      {/* 5. KHỐI JEANS */}
      <JeansSection products={jeansProducts} />

      {/* 6. KHỐI ĐỒ THU */}
      <AutumnSection products={autumnProducts} />

      {/* 7. KHỐI ÁO THUN */}
      <TshirtSection products={tshirtProducts} />

      {/* 8. KHỐI QUẦN TÂY */}
      <TrousersSection products={trousersProducts} />

      {/* 9. "COMBO MIX & MATCH" (4 ảnh dọc, nút hotspot +) */}
      <MixMatchSection />

      {/* 10. "FOLLOW INSTAGRAM @..." (hàng 5 ảnh vuông) */}
      <InstagramSection />
    </div>
  );
}
