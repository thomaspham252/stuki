"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ProductDetailType } from "@/types/product";
import { useCartStore } from "@/stores/use-cart-store";
import SizeGuideModal from "./size-guide-modal";
import {
  Ruler,
  ShoppingCart,
  Truck,
  Award,
  CreditCard,
  RotateCcw,
  Check,
  Tag,
} from "lucide-react";

interface ProductInfoProps {
  product: ProductDetailType;
  selectedColorIndex: number;
  onSelectColor: (index: number) => void;
}

export default function ProductInfo({
  product,
  selectedColorIndex,
  onSelectColor,
}: ProductInfoProps) {
  const [selectedSize, setSelectedSize] = useState(() => {
    const firstColor = product.colors[0]?.name;
    const colorVars = (product.variants || []).filter((v) => v.colorName === firstColor);
    const firstInStock = colorVars.find((v) => v.inStock && v.stock > 0);
    return firstInStock?.size || product.sizes[0] || "";
  });
  const [quantity, setQuantity] = useState(1);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [copiedVoucher, setCopiedVoucher] = useState<string | null>(null);
  const [addedToast, setAddedToast] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);

  const { addItem, openCart, pendingVariantId } = useCartStore();

  const currentColor = product.colors[selectedColorIndex] || product.colors[0];
  const variants = product.variants || [];
  const selectedVariant = variants.find(
    (v) => v.colorName === currentColor?.name && v.size === selectedSize
  );

  const formatVnd = (val: number) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(val);

  // Giảm số lượng
  const handleDecrease = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  // Tăng số lượng
  const handleIncrease = () => {
    setQuantity((prev) => prev + 1);
  };

  // Sao chép hoặc chọn voucher
  const handleSelectVoucher = (code: string) => {
    setCopiedVoucher(code);
    setTimeout(() => {
      setCopiedVoucher(null);
    }, 2500);
  };

  // Thêm vào giỏ
  const handleAddToCart = async () => {
    setCartError(null);
    if (!selectedVariant) {
      setCartError("Vui lòng chọn màu sắc và kích thước hợp lệ.");
      return;
    }
    if (!selectedVariant.inStock || selectedVariant.stock <= 0) {
      setCartError("Biến thể này hiện đã hết hàng.");
      return;
    }

    const res = await addItem(selectedVariant.id, quantity);
    if (res.success) {
      setAddedToast(true);
      setTimeout(() => {
        setAddedToast(false);
      }, 3000);
    } else if (res.error) {
      setCartError(res.error);
    }
  };

  // Mua ngay
  const handleBuyNow = async () => {
    await handleAddToCart();
    openCart();
  };

  return (
    <div className="flex flex-col w-full text-zinc-900">
      {/* 1. TÊN SẢN PHẨM & TRẠNG THÁI */}
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 leading-snug">
            {product.name}
          </h1>
          {/* Nhãn trạng thái kho */}
          <span className="shrink-0 inline-flex items-center rounded-[4px] bg-[#22C55E] px-2 py-0.5 text-[11px] font-semibold text-white leading-tight">
            {product.status}
          </span>
        </div>

        {/* 2. MÃ SẢN PHẨM (SKU) */}
        <div className="flex items-center gap-3 text-xs text-zinc-500">
          <span>
            Mã sản phẩm: <strong className="font-semibold text-zinc-700">{product.sku}</strong>
          </span>
          <span className="text-zinc-300">|</span>
          <span>
            Danh mục: <strong className="font-semibold text-zinc-700">{product.category}</strong>
          </span>
        </div>
      </div>

      {/* 3. GIÁ BÁN */}
      <div className="mt-4 flex items-baseline gap-3">
        <span className="text-2xl sm:text-3xl font-black text-[#0B2A6F] tracking-tight">
          {formatVnd(product.price)}
        </span>
        {product.originalPrice && (
          <span className="text-sm sm:text-base font-medium text-zinc-400 line-through">
            {formatVnd(product.originalPrice)}
          </span>
        )}
        {product.discountPercent && (
          <span className="rounded-full bg-[#E60012] px-2 py-0.5 text-xs font-black text-white">
            -{product.discountPercent}%
          </span>
        )}
      </div>

      {/* 4. CÁC VOUCHER GIẢM GIÁ */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {product.vouchers.map((v) => {
          const isCopied = copiedVoucher === v.code;
          return (
            <button
              key={v.code}
              type="button"
              onClick={() => handleSelectVoucher(v.code)}
              title={v.description}
              className={`group relative flex items-center gap-1 rounded-[3px] border border-dashed px-2.5 py-1 text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${isCopied
                ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                : "border-[#0B2A6F]/40 bg-blue-50/50 text-[#0B2A6F] hover:bg-[#0B2A6F] hover:text-white hover:border-solid"
                }`}
            >
              <Tag className="h-3 w-3" />
              <span>{v.label}</span>
              {isCopied && <Check className="h-3 w-3 text-emerald-600" />}
            </button>
          );
        })}
      </div>

      {copiedVoucher && (
        <div className="mt-1 text-[11px] font-semibold text-emerald-700 animate-in fade-in">
          ✓ Đã lưu mã voucher vào bộ nhớ tạm!
        </div>
      )}

      <hr className="my-5 border-zinc-200/80" />

      {/* 5. MÀU SẮC & HÌNH ĐẠI DIỆN MÀU */}
      <div>
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="text-zinc-600">
            Màu sắc:{" "}
            <strong className="font-bold text-zinc-950 uppercase">{currentColor.name}</strong>
          </span>
        </div>

        <div className="mt-2.5 flex items-center gap-3">
          {product.colors.map((color, idx) => {
            const isSelected = idx === selectedColorIndex;
            return (
              <button
                key={color.name}
                type="button"
                onClick={() => onSelectColor(idx)}
                title={color.name}
                className={`group relative flex items-center gap-2 rounded-full p-0.5 transition-all cursor-pointer ${isSelected
                  ? "ring-2 ring-[#0B2A6F] ring-offset-2 scale-105"
                  : "border border-zinc-300 hover:border-zinc-500 opacity-80 hover:opacity-100"
                  }`}
              >
                <div className="relative h-10 w-10 overflow-hidden rounded-full border border-white">
                  <Image
                    src={color.thumbnail}
                    alt={color.name}
                    fill
                    sizes="40px"
                    className="object-cover object-center"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. KÍCH THƯỚC & HƯỚNG DẪN CHỌN SIZE */}
      <div className="mt-5">
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="text-zinc-600">
            Kích thước:{" "}
            <strong className="font-bold text-zinc-950">{selectedSize}</strong>
          </span>
          <button
            type="button"
            onClick={() => setIsSizeGuideOpen(true)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B4DBB] hover:text-[#0B2A6F] transition-colors cursor-pointer"
          >
            <Ruler className="h-3.5 w-3.5" />
            <span>Hướng dẫn chọn size</span>
          </button>
        </div>

        {/* Các nút size: S, M, L, XL */}
        <div className="mt-2.5 flex items-center gap-2.5">
          {product.sizes.map((sz) => {
            const variantForSize = variants.find(
              (v) => v.colorName === currentColor?.name && v.size === sz
            );
            const isOut = variantForSize ? !variantForSize.inStock || variantForSize.stock <= 0 : false;
            const isSelected = sz === selectedSize;
            return (
              <button
                key={sz}
                type="button"
                disabled={isOut}
                onClick={() => {
                  setSelectedSize(sz);
                  setCartError(null);
                }}
                className={`flex h-10 w-12 sm:h-11 sm:w-14 items-center justify-center rounded-[4px] text-xs sm:text-sm font-bold uppercase transition-all ${
                  isOut
                    ? "border border-dashed border-zinc-300 bg-zinc-50 text-zinc-400 line-through cursor-not-allowed opacity-60"
                    : isSelected
                    ? "bg-[#0B2A6F] text-white shadow-xs cursor-pointer"
                    : "border border-zinc-300 bg-white text-zinc-800 hover:border-zinc-500 hover:bg-zinc-50 cursor-pointer"
                  }`}
              >
                {sz}
              </button>
            );
          })}
        </div>
      </div>

      {/* 7. ĐIỀU CHỈNH SỐ LƯỢNG & NÚT THÊM VÀO GIỎ */}
      <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {/* Khung điều chỉnh số lượng */}
        <div className="flex items-center rounded-md border border-zinc-300 bg-white h-11 sm:h-12 w-full sm:w-32 shrink-0">
          <button
            type="button"
            onClick={handleDecrease}
            className="flex h-full w-10 items-center justify-center text-zinc-600 hover:bg-zinc-100 transition-colors text-base font-bold cursor-pointer"
            aria-label="Giảm số lượng"
          >
            -
          </button>
          <span className="flex-1 text-center font-bold text-sm text-zinc-900 select-none">
            {quantity}
          </span>
          <button
            type="button"
            onClick={handleIncrease}
            className="flex h-full w-10 items-center justify-center text-zinc-600 hover:bg-zinc-100 transition-colors text-base font-bold cursor-pointer"
            aria-label="Tăng số lượng"
          >
            +
          </button>
        </div>

        {/* Nút THÊM VÀO GIỎ */}
        <button
          type="button"
          disabled={pendingVariantId !== null || !selectedVariant || !selectedVariant.inStock}
          onClick={() => void handleAddToCart()}
          className="flex-1 flex items-center justify-center gap-2 h-11 sm:h-12 rounded-md border-2 border-[#0B2A6F] bg-white text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0B2A6F] transition-all hover:bg-blue-50/70 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-xs"
        >
          <ShoppingCart className="h-4 w-4 stroke-[2.2]" />
          <span>{pendingVariantId !== null ? "ĐANG THÊM..." : "THÊM VÀO GIỎ"}</span>
        </button>
      </div>

      {/* 8. NÚT MUA NGAY (Full-width Navy) */}
      <button
        type="button"
        disabled={pendingVariantId !== null || !selectedVariant || !selectedVariant.inStock}
        onClick={() => void handleBuyNow()}
        className="mt-3 flex items-center justify-center gap-2 w-full h-11 sm:h-12 rounded-md bg-[#0B2A6F] text-xs sm:text-sm font-black uppercase tracking-wider text-white transition-all hover:bg-[#071E52] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-md"
      >
        <span>MUA NGAY</span>
      </button>

      {cartError && (
        <div className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs font-semibold text-rose-700 border border-rose-200">
          {cartError}
        </div>
      )}

      {/* Thông báo thêm giỏ hàng thành công */}
      {addedToast && (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-xs font-semibold text-emerald-800 border border-emerald-200 animate-in fade-in">
          <Check className="h-4 w-4 text-emerald-600" />
          <span>Đã thêm <strong>{quantity} {product.name} ({currentColor.name} - Size {selectedSize})</strong> vào giỏ hàng!</span>
        </div>
      )}

      {/* 10. CÁC LỢI ÍCH MUA HÀNG (4 icons) */}
      <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-zinc-200/90 bg-[#F8FAFC] p-4 text-xs">
        {/* Freeship */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#0B2A6F] border border-blue-100">
            <Truck className="h-4 w-4" />
          </div>
          <div>
            <p className="font-bold text-zinc-900 leading-tight">Giao hàng nhanh</p>
            <p className="text-[11px] text-zinc-500">Toàn quốc từ 399K</p>
          </div>
        </div>

        {/* Membership */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#0B2A6F] border border-blue-100">
            <Award className="h-4 w-4" />
          </div>
          <div>
            <p className="font-bold text-zinc-900 leading-tight">Cộng dồn điểm</p>
            <p className="text-[11px] text-zinc-500">Membership đến 10%</p>
          </div>
        </div>

        {/* COD */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#0B2A6F] border border-blue-100">
            <CreditCard className="h-4 w-4" />
          </div>
          <div>
            <p className="font-bold text-zinc-900 leading-tight">Thanh toán COD</p>
            <p className="text-[11px] text-zinc-500">Kiểm tra khi nhận</p>
          </div>
        </div>

        {/* Đổi trả */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#0B2A6F] border border-blue-100">
            <RotateCcw className="h-4 w-4" />
          </div>
          <div>
            <p className="font-bold text-zinc-900 leading-tight">Đổi hàng 30 ngày</p>
            <p className="text-[11px] text-zinc-500">Miễn phí đổi size/mẫu</p>
          </div>
        </div>
      </div>

      {/* Modal Bảng Hướng Dẫn Chọn Size */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        selectedSize={selectedSize}
        onSelectSize={(sz) => setSelectedSize(sz)}
      />
    </div>
  );
}

