"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Truck,
  CheckCircle2,
  ChevronRight,
  ShoppingBag,
  Clock,
  XCircle,
  Loader2,
  QrCode,
  Search,
  X,
} from "lucide-react";
import { OrderResponse } from "@/types/order";
import { fetchOrders } from "@/lib/orders-api";
import {
  ORDER_FILTER_TABS,
  OrderFilterTab,
  getOrderStatusMeta,
  getOrderTab,
  getPaymentStatusLabel,
} from "@/lib/order-status";

function StatusIcon({ tab }: { tab: Exclude<OrderFilterTab, "all"> }) {
  if (tab === "cancelled") return <XCircle className="h-3.5 w-3.5" />;
  if (tab === "delivered") return <CheckCircle2 className="h-3.5 w-3.5" />;
  if (tab === "shipping") return <Truck className="h-3.5 w-3.5" />;
  if (tab === "awaiting_payment") return <QrCode className="h-3.5 w-3.5" />;
  return <Clock className="h-3.5 w-3.5" />;
}

export default function OrderHistorySection() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [activeFilter, setActiveFilter] = useState<OrderFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchOrders()
      .then((list) => {
        if (!mounted) return;
        setOrders(list);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(
          err instanceof Error ? err.message : "Không thể tải lịch sử đơn hàng."
        );
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const tabCounts = useMemo(() => {
    const counts: Record<OrderFilterTab, number> = {
      all: orders.length,
      awaiting_payment: 0,
      processing: 0,
      shipping: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      counts[getOrderTab(o)] += 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, "");
    return orders.filter((o) => {
      if (activeFilter !== "all" && getOrderTab(o) !== activeFilter) {
        return false;
      }
      if (!q) return true;
      if (o.order_code.toLowerCase().includes(q)) return true;
      if (o.recipient_name.toLowerCase().includes(q)) return true;
      if (o.phone.toLowerCase().includes(q)) return true;
      return o.items.some(
        (item) =>
          item.product_name.toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q)
      );
    });
  }, [orders, activeFilter, searchQuery]);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  return (
    <div className="w-full space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900">
              Lịch sử mua hàng
            </h2>
            <span className="shrink-0 rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
              {orders.length} đơn hàng
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Theo dõi trạng thái, thanh toán và chi tiết từng đơn hàng của bạn.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm mã đơn, tên sản phẩm..."
            aria-label="Tìm kiếm đơn hàng"
            className="w-full h-9 pl-9 pr-8 rounded-[6px] border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0A1F44] focus:ring-1 focus:ring-[#0A1F44] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[4px] p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Natural Underline Filter Tabs */}
      <div className="flex flex-wrap lg:flex-nowrap items-center gap-x-5 gap-y-2 border-b border-slate-200">
        {ORDER_FILTER_TABS.map((tab) => {
          const isActive = activeFilter === tab.key;
          const count = tabCounts[tab.key];
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFilter(tab.key)}
              className={`whitespace-nowrap relative -mb-px inline-flex items-center gap-1.5 border-b-2 pb-2.5 pt-1 text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? "border-[#0A1F44] text-[#0A1F44] font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-[4px] px-1.5 py-0.5 text-[11px] leading-none tabular-nums ${
                  isActive
                    ? "bg-[#0A1F44] text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="rounded-[8px] border border-slate-200 bg-slate-50/40 py-14 flex flex-col items-center justify-center gap-2.5 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-[#0A1F44]" />
          <span className="text-xs font-medium">Đang tải đơn hàng...</span>
        </div>
      ) : error ? (
        <div className="rounded-[8px] border border-rose-200 bg-rose-50 p-6 text-center text-xs font-medium text-rose-700">
          {error}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-[8px] border border-dashed border-slate-300 bg-slate-50/50 p-8 sm:p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-[6px] bg-white border border-slate-200 text-slate-400">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-slate-800">
            {orders.length === 0
              ? "Bạn chưa có đơn hàng nào"
              : searchQuery.trim()
                ? "Không tìm thấy đơn hàng phù hợp"
                : "Không có đơn hàng nào ở trạng thái này"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {orders.length === 0
              ? "Các đơn hàng sau khi đặt mua sẽ được đồng bộ và hiển thị tại đây."
              : searchQuery.trim()
                ? "Thử tìm với mã đơn hàng, tên sản phẩm hoặc số điện thoại khác."
                : "Chọn trạng thái khác hoặc quay lại danh sách tất cả đơn hàng."}
          </p>
          {orders.length === 0 ? (
            <Link
              href="/products"
              className="mt-4 inline-flex items-center justify-center rounded-[6px] bg-[#0A1F44] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E4FD8] transition-colors"
            >
              Khám phá sản phẩm
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActiveFilter("all");
                setSearchQuery("");
              }}
              className="mt-4 inline-flex items-center justify-center rounded-[6px] bg-[#0A1F44] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E4FD8] transition-colors cursor-pointer"
            >
              {searchQuery.trim() ? "Xóa tìm kiếm" : "Xem tất cả đơn hàng"}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const meta = getOrderStatusMeta(order);
            const firstItem = order.items[0];
            const extraItemsCount = Math.max(0, order.items.length - 1);

            return (
              <div
                key={order.id}
                className="rounded-[8px] bg-white border border-slate-200 hover:border-slate-300 transition-colors overflow-hidden"
              >
                {/* Top Meta Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2.5 bg-slate-50/80 border-b border-slate-200/70">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono text-xs sm:text-sm font-semibold text-slate-900">
                      #{order.order_code}
                    </span>
                    <span className="text-slate-300">|</span>
                    <span>{formatDate(order.created_at)}</span>
                    <span className="text-slate-300">|</span>
                    <span className="font-medium text-slate-700">
                      {order.payment_method === "sepay" ? "SePay VietQR" : "COD"}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] text-[11px] font-semibold ${meta.badgeClass}`}
                  >
                    <StatusIcon tab={meta.tab} />
                    <span>{meta.label}</span>
                  </span>
                </div>

                {/* Card Body */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    {firstItem?.product_slug ? (
                      <Link
                        href={`/products/${encodeURIComponent(firstItem.product_slug)}`}
                        className="relative h-20 w-16 shrink-0 rounded-[6px] overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center hover:opacity-90 transition-opacity"
                      >
                        {firstItem?.image ? (
                          <Image
                            src={firstItem.image}
                            alt={firstItem.product_name}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          <ShoppingBag className="h-5 w-5 text-slate-400" />
                        )}
                      </Link>
                    ) : (
                      <div className="relative h-20 w-16 shrink-0 rounded-[6px] overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                        {firstItem?.image ? (
                          <Image
                            src={firstItem.image}
                            alt={firstItem.product_name}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          <ShoppingBag className="h-5 w-5 text-slate-400" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      {firstItem?.product_slug ? (
                        <Link
                          href={`/products/${encodeURIComponent(firstItem.product_slug)}`}
                          className="text-sm font-medium text-slate-900 hover:text-[#1E4FD8] transition-colors line-clamp-2 inline-block"
                        >
                          {firstItem.product_name}
                        </Link>
                      ) : (
                        <p className="text-sm font-medium text-slate-900 line-clamp-2">
                          {firstItem?.product_name || "Sản phẩm đơn hàng"}
                        </p>
                      )}

                      {firstItem && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                          <span className="rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5">
                            Màu: {firstItem.color_name}
                          </span>
                          <span className="rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5">
                            Size: {firstItem.size}
                          </span>
                          <span className="rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5 tabular-nums">
                            SL: {firstItem.quantity}
                          </span>
                          {extraItemsCount > 0 && (
                            <span className="text-slate-500 font-medium pl-0.5">
                              +{extraItemsCount} sản phẩm khác
                            </span>
                          )}
                        </div>
                      )}

                      <p className="text-xs text-slate-500">
                        {getPaymentStatusLabel(order)}
                      </p>
                    </div>
                  </div>

                  {/* Right: Total & CTA */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                    <div className="text-left sm:text-right">
                      <span className="text-[11px] text-slate-500 block">
                        Tổng thanh toán
                      </span>
                      <span className="text-sm sm:text-base font-semibold text-[#1E4FD8] tabular-nums">
                        {order.total_amount.toLocaleString("vi-VN")}₫
                      </span>
                    </div>

                    <Link
                      href={`/profile/orders/${encodeURIComponent(order.order_code)}`}
                      className="inline-flex items-center gap-1 rounded-[6px] border border-slate-300 bg-white hover:border-[#0A1F44] hover:bg-[#0A1F44] hover:text-white px-3.5 py-2 text-xs font-semibold text-[#0A1F44] transition-colors"
                    >
                      <span>Xem chi tiết</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
