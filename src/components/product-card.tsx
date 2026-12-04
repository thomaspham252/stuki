"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { ProductItem, DEFAULT_PROMO_BANNER } from "@/types/product";
import { useCartStore } from "@/stores/use-cart-store";
import { ShoppingCart, Eye, X, Loader2 } from "lucide-react";

interface ProductCardProps {
  product: ProductItem;
  className?: string;
  promoBanner?: string | null;
}

export default function ProductCard({
  product,
  className = "",
  promoBanner,
}: ProductCardProps) {
  const variants = useMemo(() => product.variants || [], [product.variants]);

  // Chỉ tự chọn khi sản phẩm chỉ có 1 màu; nếu nhiều màu thì bắt buộc người dùng chọn
  const [selectedColor, setSelectedColor] = useState<string>(
    product.colors.length === 1 ? product.colors[0].name : ""
  );

  // Tính các size khả dụng theo màu đang chọn (hoặc toàn bộ size nếu chưa chọn màu)
  const sizesForCurrentColor = useMemo(() => {
    if (variants.length === 0) return [];
    if (selectedColor) {
      return variants.filter((v) => v.colorName === selectedColor);
    }
    const seen = new Set<string>();
    return variants.filter((v) => {
      if (seen.has(v.size)) return false;
      seen.add(v.size);
      return true;
    });
  }, [variants, selectedColor]);

  const [selectedSize, setSelectedSize] = useState<string>(() => {
    if (product.colors.length === 1) {
      const colorVars = (product.variants || []).filter(
        (v) => v.colorName === product.colors[0].name
      );
      if (colorVars.length === 1 && colorVars[0].inStock) {
        return colorVars[0].size;
      }
    }
    return "";
  });

  const [activeImage, setActiveImage] = useState(product.image);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [cardMessage, setCardMessage] = useState<string | null>(null);

  const { addItem, pendingVariantId } = useCartStore();

  const selectedVariant = useMemo(() => {
    if (!selectedColor || !selectedSize) return undefined;
    return variants.find(
      (v) => v.colorName === selectedColor && v.size === selectedSize
    );
  }, [variants, selectedColor, selectedSize]);

  const promoBannerSrc =
    promoBanner !== undefined
      ? promoBanner
      : product.promoBanner !== undefined
      ? product.promoBanner
      : DEFAULT_PROMO_BANNER;

  const handleSelectColor = (colorName: string, variantImg: string) => {
    setSelectedColor(colorName);
    setCardMessage(null);
    if (variantImg) {
      setActiveImage(variantImg);
    }
    const colorVars = variants.filter((v) => v.colorName === colorName);
    if (colorVars.length === 1 && colorVars[0].inStock) {
      setSelectedSize(colorVars[0].size);
    } else {
      // Nếu size đang chọn không tồn tại hoặc hết hàng ở màu mới thì reset bắt buộc chọn lại
      const match = colorVars.find((v) => v.size === selectedSize && v.inStock);
      if (!match) {
        setSelectedSize("");
      }
    }
  };

  const handleSelectSize = (size: string) => {
    setSelectedSize(size);
    setCardMessage(null);
  };

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCardMessage(null);

    if (variants.length === 0) {
      setCardMessage("Sản phẩm chưa có biến thể để đặt mua.");
      return;
    }

    if (!selectedColor || !selectedSize || !selectedVariant) {
      setCardMessage("Vui lòng chọn màu sắc và kích thước.");
      return;
    }

    if (!selectedVariant.inStock || selectedVariant.stock <= 0) {
      setCardMessage("Biến thể này hiện đã hết hàng.");
      return;
    }

    const res = await addItem(selectedVariant.id, 1);
    if (!res.success && res.error) {
      setCardMessage(res.error);
    }
  };

  const handleOpenQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsQuickViewOpen(true);
  };

  const formatVnd = (val: number) =>
    new Intl.NumberFormat("vi-VN").format(val) + "₫";

  // Giá hiển thị khớp với biến thể (kể cả khi biến thể có price_override)
  const displayPrice =
    selectedVariant?.priceOverride !== null &&
    selectedVariant?.priceOverride !== undefined
      ? selectedVariant.priceOverride
      : product.price;

  const baseOrOrig = product.basePrice ?? product.originalPrice;
  const displayOriginalPrice =
    baseOrOrig !== undefined && baseOrOrig > displayPrice
      ? baseOrOrig
      : undefined;

  const discountVal =
    displayOriginalPrice && displayOriginalPrice > displayPrice
      ? Math.round(((displayOriginalPrice - displayPrice) / displayOriginalPrice) * 100)
      : product.discountPercent || null;

  const badgeLabel =
    product.badge === "HÀNG MỚI"
      ? "HÀNG MỚI"
      : product.badge === "HOT"
      ? "HOT"
      : "SALE";
  const shouldShowBadge = Boolean(product.badge || discountVal);
  const isSubmitting = pendingVariantId !== null;
  const isSelectedOutOfStock = Boolean(
    selectedVariant && (!selectedVariant.inStock || selectedVariant.stock <= 0)
  );

  return (
    <>
      <div
        className={`group relative flex flex-col w-full h-full rounded-[20px] bg-[#BFDDF5] p-[5px] transition-all duration-300 hover:shadow-lg ${className}`}
        style={{ margin: 0, borderWidth: 0 }}
      >
        {shouldShowBadge && (
          <div
            className="absolute -top-1 right-0 z-30 select-none bg-[#E60012] pl-4 pr-3 py-0.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-white shadow-xs"
            style={{
              clipPath: "polygon(7px 0%, 100% 0%, 100% 100%, 0% 100%)",
            }}
          >
            {badgeLabel}
          </div>
        )}

        <div className="relative flex flex-1 flex-col overflow-hidden rounded-[14px] bg-white">
          <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-100">
            <Link href={`/products/${product.id}`} className="block h-full w-full">
              <Image
                src={activeImage}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                priority={false}
              />
            </Link>

            {promoBannerSrc && (
              <div className="absolute bottom-0 inset-x-0 z-10 h-9 sm:h-10 w-full overflow-hidden select-none pointer-events-none">
                <Image
                  src={promoBannerSrc}
                  alt="Chương trình khuyến mãi"
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                  className="object-fill w-full h-full"
                  unoptimized={promoBannerSrc.endsWith(".svg")}
                  priority={false}
                />
              </div>
            )}

            <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 transition-all duration-200 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
              <Link
                href={`/products/${product.id}`}
                title="Xem chi tiết sản phẩm"
                aria-label="Xem chi tiết sản phẩm"
                className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-white/95 text-zinc-900 shadow-md transition-colors hover:bg-[#0B4DBB] hover:text-white"
              >
                <ShoppingCart className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleOpenQuickView}
                title="Xem nhanh"
                aria-label="Xem nhanh"
                className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-white/95 text-zinc-900 shadow-md transition-colors hover:bg-[#0B4DBB] hover:text-white cursor-pointer"
              >
                <Eye className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between pl-[15px] pr-[10px] pt-2.5 pb-2">
            <div>
              <Link href={`/products/${product.id}`} className="block group/link">
                <h3
                  title={product.name}
                  className="text-[14px] font-normal text-[#000000] truncate leading-snug group-hover/link:text-[#0B4DBB] transition-colors"
                >
                  {product.name}
                </h3>
              </Link>

              <div className="mt-1 flex items-center gap-1.5 flex-nowrap whitespace-nowrap overflow-hidden h-5">
                <span className="text-[14px] font-bold text-[#0B2A6F] tracking-tight shrink-0">
                  {formatVnd(displayPrice)}
                </span>

                {displayOriginalPrice && (
                  <span className="text-[11px] font-medium text-zinc-400 line-through shrink-0">
                    {formatVnd(displayOriginalPrice)}
                  </span>
                )}

                {discountVal ? (
                  <span className="rounded-full bg-[#E60012] px-1.5 py-0.5 text-[10px] font-black text-white leading-none shrink-0">
                    -{discountVal}%
                  </span>
                ) : null}
              </div>
            </div>

            {/* Chọn màu sắc & kích thước gọn gàng chuẩn chiều cao 480px */}
            <div className="mt-1.5 flex items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-none px-1 py-1 flex-1">
                {product.colors.map((color, index) => {
                  const isSelected = selectedColor === color.name;
                  const swatchThumb =
                    color.image ||
                    (index === 1 && product.hoverImage
                      ? product.hoverImage
                      : product.image);

                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        handleSelectColor(color.name, swatchThumb);
                      }}
                      title={color.name}
                      className={`relative h-[28px] w-[28px] shrink-0 rounded-full overflow-hidden transition-all cursor-pointer ${
                        isSelected
                          ? "ring-2 ring-[#0B2A6F] ring-offset-1 border border-white scale-105"
                          : "border border-zinc-200 hover:border-zinc-400"
                      }`}
                    >
                      <div className="relative h-full w-full bg-[#F2F2F2]">
                        <Image
                          src={swatchThumb}
                          alt={color.name}
                          fill
                          sizes="28px"
                          className="object-cover object-center"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK VIEW MODAL */}
      {isQuickViewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setIsQuickViewOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white p-5 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsQuickViewOpen(false)}
              className="absolute right-4 top-4 z-10 rounded-[6px] bg-zinc-100 p-2 text-zinc-600 hover:bg-zinc-200 hover:text-black transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-zinc-100">
                <Image
                  src={activeImage}
                  alt={product.name}
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 640px) 100vw, 350px"
                />
              </div>

              <div className="flex flex-col justify-between">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-zinc-900 leading-snug">
                    {product.name}
                  </h2>

                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-xl sm:text-2xl font-black text-[#0B2A6F]">
                      {formatVnd(displayPrice)}
                    </span>
                    {displayOriginalPrice && (
                      <span className="text-sm font-medium text-zinc-400 line-through">
                        {formatVnd(displayOriginalPrice)}
                      </span>
                    )}
                    {discountVal ? (
                      <span className="rounded-full bg-[#E60012] px-2 py-0.5 text-xs font-black text-white">
                        -{discountVal}%
                      </span>
                    ) : null}
                  </div>

                  {/* Màu sắc */}
                  <div className="mt-4">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      Màu sắc:{" "}
                      <span className="text-zinc-900 font-bold">
                        {selectedColor || "Chưa chọn"}
                      </span>
                    </label>
                    <div className="mt-2 flex items-center gap-2">
                      {product.colors.map((color, index) => {
                        const isSelected = selectedColor === color.name;
                        const swatchThumb =
                          color.image ||
                          (index === 1 && product.hoverImage
                            ? product.hoverImage
                            : product.image);
                        return (
                          <button
                            key={color.name}
                            type="button"
                            onClick={() => handleSelectColor(color.name, swatchThumb)}
                            className={`relative h-9 w-9 rounded-full overflow-hidden border-2 transition-all cursor-pointer ${
                              isSelected
                                ? "ring-2 ring-zinc-900 ring-offset-1 border-white scale-105"
                                : "border-zinc-200 hover:border-zinc-400"
                            }`}
                          >
                            <Image
                              src={swatchThumb}
                              alt={color.name}
                              fill
                              sizes="36px"
                              className="object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Kích thước */}
                  <div className="mt-4">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      Kích thước:{" "}
                      <span className="text-zinc-900 font-bold">
                        {selectedSize || "Chưa chọn"}
                      </span>
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {sizesForCurrentColor.map((v) => {
                        const isOut = !v.inStock || v.stock <= 0;
                        const isSelected = selectedSize === v.size;
                        return (
                          <button
                            key={`qv-${v.colorName}-${v.size}`}
                            type="button"
                            disabled={isOut}
                            onClick={() => handleSelectSize(v.size)}
                            className={`rounded-[4px] px-3 py-1.5 text-xs font-bold transition-all ${
                              isOut
                                ? "border border-dashed border-zinc-300 bg-zinc-50 text-zinc-400 line-through cursor-not-allowed"
                                : isSelected
                                ? "bg-zinc-900 text-white shadow-xs cursor-pointer"
                                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 cursor-pointer"
                            }`}
                          >
                            {v.size}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {cardMessage && (
                    <p className="mt-3 text-xs font-semibold text-rose-600">
                      {cardMessage}
                    </p>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-100">
                  <button
                    type="button"
                    disabled={isSubmitting || isSelectedOutOfStock}
                    onClick={async (e) => {
                      await handleAddToCart(e);
                      if (selectedVariant && selectedVariant.inStock) {
                        setIsQuickViewOpen(false);
                      }
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0B4DBB] py-3 text-sm font-bold text-white shadow-md hover:bg-[#093d94] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmitting && pendingVariantId === selectedVariant?.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ShoppingCart className="h-4 w-4" />
                    )}
                    <span>Thêm vào giỏ hàng</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
