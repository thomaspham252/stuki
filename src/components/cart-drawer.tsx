"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/stores/use-cart-store";
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  AlertTriangle,
  Loader2,
} from "lucide-react";

const FREESHIP_THRESHOLD = 399000;

export default function CartDrawer() {
  const router = useRouter();
  const {
    items,
    totalQuantity,
    subtotal,
    hasWarnings,
    isOpen,
    isLoading,
    pendingVariantId,
    error,
    closeCart,
    clearError,
    updateQuantity,
    removeItem,
  } = useCartStore();

  const remainingForFreeship = Math.max(0, FREESHIP_THRESHOLD - subtotal);
  const freeshipProgress = Math.min(100, (subtotal / FREESHIP_THRESHOLD) * 100);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const formatVnd = (val: number) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(val);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={closeCart}
      />

      {/* Drawer Panel */}
      <div className="relative z-50 flex h-full w-full max-w-md flex-col bg-white text-zinc-900 shadow-2xl transition-transform">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#0A1F44]" />
            <h2 className="text-sm font-black tracking-wider uppercase text-zinc-900">
              Giỏ Hàng ({totalQuantity})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Đóng giỏ hàng"
            className="rounded-[6px] p-2 text-zinc-500 hover:bg-zinc-100 hover:text-black transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        <div className="border-b border-zinc-200 bg-zinc-50 px-6 py-3">
          <p className="text-xs text-zinc-600">
            {remainingForFreeship === 0 && totalQuantity > 0 ? (
              <span className="font-semibold text-emerald-600">
                Bạn đã đủ điều kiện được <b>Freeship</b> toàn quốc!
              </span>
            ) : (
              <span>
                Mua thêm{" "}
                <b className="text-zinc-900">{formatVnd(remainingForFreeship)}</b>{" "}
                để được <b>Freeship</b>
              </span>
            )}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full bg-[#0A1F44] transition-all duration-300"
              style={{ width: `${freeshipProgress}%` }}
            />
          </div>
        </div>

        {/* API Error Alert */}
        {error && (
          <div className="mx-6 mt-4 flex items-start justify-between gap-2 rounded-[6px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              className="text-rose-500 hover:text-rose-800 cursor-pointer"
              aria-label="Đóng thông báo lỗi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Inventory Warning Summary */}
        {hasWarnings && (
          <div className="mx-6 mt-3 flex items-start gap-2 rounded-[6px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <span>
              Một số sản phẩm trong giỏ đã thay đổi tồn kho hoặc ngừng bán. Vui lòng giảm số lượng hoặc xóa trước khi thanh toán.
            </span>
          </div>
        )}

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {isLoading && items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-[#0A1F44]" />
              <p className="text-xs font-medium text-zinc-500">
                Đang tải giỏ hàng của bạn...
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-12 w-12 text-zinc-300 mb-3" />
              <p className="text-sm font-semibold text-zinc-700">
                Giỏ hàng của bạn đang trống
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Hãy chọn màu sắc, kích thước và thêm sản phẩm yêu thích vào giỏ nhé.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="mt-5 rounded-[6px] bg-[#0A1F44] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1E4FD8] transition-colors cursor-pointer"
              >
                Tiếp tục mua sắm
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const isItemMutating = pendingVariantId === item.variant_id;
                const isAnyMutating = pendingVariantId !== null;
                const canIncrease =
                  item.is_available &&
                  item.quantity < item.stock &&
                  !isAnyMutating;

                return (
                  <div
                    key={item.variant_id}
                    className={`flex gap-3.5 border-b border-zinc-100 pb-4 ${
                      !item.is_available ? "bg-amber-50/40 -mx-2 px-2 py-2 rounded-[6px]" : ""
                    }`}
                  >
                    {/* Product Thumbnail */}
                    <Link
                      href={`/products/${item.product_slug}`}
                      onClick={closeCart}
                      className="relative h-24 w-20 shrink-0 rounded-[6px] overflow-hidden bg-zinc-100 border border-zinc-200/70"
                    >
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.product_name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-zinc-400">
                          <ShoppingBag className="h-6 w-6" />
                        </div>
                      )}
                    </Link>

                    {/* Details */}
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <Link
                            href={`/products/${item.product_slug}`}
                            onClick={closeCart}
                            className="text-[13px] font-semibold leading-snug text-zinc-900 hover:text-[#1E4FD8] line-clamp-2"
                          >
                            {item.product_name}
                          </Link>
                          <button
                            type="button"
                            disabled={isAnyMutating}
                            onClick={() => void removeItem(item.variant_id)}
                            aria-label={`Xóa ${item.product_name}`}
                            className="text-zinc-400 hover:text-rose-600 transition-colors shrink-0 disabled:opacity-40 cursor-pointer"
                          >
                            {isItemMutating ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </div>

                        <p className="mt-1 text-xs text-zinc-500">
                          Phân loại:{" "}
                          <span className="font-semibold text-zinc-700">
                            {item.color_name} / Size {item.size}
                          </span>
                        </p>

                        {/* Warning if item unavailable / low stock */}
                        {!item.is_available && item.warning && (
                          <div className="mt-1.5 inline-flex items-center gap-1 rounded-[4px] bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span>{item.warning}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2.5">
                        {/* Quantity Controls (allow decrease/remove even when !is_available) */}
                        <div className="flex items-center rounded-[4px] border border-zinc-200 bg-white">
                          <button
                            type="button"
                            disabled={isAnyMutating}
                            onClick={() =>
                              void updateQuantity(
                                item.variant_id,
                                item.quantity - 1
                              )
                            }
                            aria-label="Giảm số lượng"
                            className="px-2 py-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[28px] text-center text-xs font-bold text-zinc-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={!canIncrease}
                            onClick={() =>
                              void updateQuantity(
                                item.variant_id,
                                item.quantity + 1
                              )
                            }
                            aria-label="Tăng số lượng"
                            className="px-2 py-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="text-right">
                          <span className="text-sm font-bold text-[#0B2A6F]">
                            {formatVnd(item.line_total)}
                          </span>
                          {item.original_price !== null &&
                            item.original_price !== undefined &&
                            item.original_price > item.unit_price && (
                              <div className="text-[11px] text-zinc-400 line-through">
                                {formatVnd(item.original_price * item.quantity)}
                              </div>
                            )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-zinc-200 p-6 bg-white">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-zinc-600">Tạm tính:</span>
              <span className="text-lg font-black text-[#0B2A6F]">
                {formatVnd(subtotal)}
              </span>
            </div>
            <button
              type="button"
              disabled={hasWarnings || pendingVariantId !== null}
              onClick={() => {
                closeCart();
                router.push("/checkout");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0A1F44] py-3.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#1E4FD8] transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Tiến hành thanh toán</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <p className="mt-3 text-center text-[11px] text-zinc-400">
              Đổi trả miễn phí trong 15 ngày • Kiểm tra hàng trước khi thanh toán
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
