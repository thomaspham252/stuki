"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Loader2,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
} from "lucide-react";
import { fetchOrders } from "@/lib/orders-api";
import { OrderResponse } from "@/types/order";
import { getOrderStatusMeta, getPaymentStatusLabel } from "@/lib/order-status";

export default function GuestOrdersView() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchOrders();
      setOrders(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể tải danh sách đơn hàng."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders()
      .then((data) => {
        setOrders(data);
        setError(null);
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách đơn hàng."
        );
      })
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="min-h-[70vh] bg-[#F8FAFC] py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              Đơn hàng của bạn
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Danh sách đơn hàng đã đặt trên trình duyệt này (không cần đăng nhập).
            </p>
          </div>
          <Link
            href="/orders/lookup"
            className="inline-flex items-center gap-2 self-start rounded-lg bg-[#0B2A6F] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#092259] transition-colors"
          >
            <Search className="h-3.5 w-3.5" />
            Tra cứu bằng mã đơn &amp; SĐT
          </Link>
        </div>

        {isLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#0B2A6F]" />
            <p className="mt-3 text-sm text-slate-600">Đang tải đơn hàng...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 bg-white p-10 text-center space-y-3">
            <AlertTriangle className="mx-auto h-8 w-8 text-rose-600" />
            <p className="text-sm font-medium text-rose-700">{error}</p>
            <button
              type="button"
              onClick={loadOrders}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B2A6F] px-4 py-2 text-xs font-bold text-white hover:bg-[#092259] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Thử lại
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 sm:p-12 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Chưa có đơn hàng nào trên trình duyệt này
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                Nếu bạn đặt hàng trên thiết bị khác hoặc đã xóa cookie, hãy dùng
                tính năng tra cứu bằng mã đơn và số điện thoại.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <Link
                href="/orders/lookup"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B2A6F] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#092259]"
              >
                <Search className="h-3.5 w-3.5" />
                Tra cứu đơn hàng
              </Link>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const meta = getOrderStatusMeta(order);
              const totalQty = order.items.reduce(
                (acc, item) => acc + item.quantity,
                0
              );
              const firstItem = order.items[0];
              return (
                <div
                  key={order.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-sm font-extrabold text-[#0B2A6F] tabular-nums">
                        #{order.order_code}
                      </span>
                      <span className="ml-2.5 text-xs text-slate-500 tabular-nums">
                        {new Date(order.created_at).toLocaleString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {getPaymentStatusLabel(order)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-sm text-slate-700">
                      <p className="font-semibold text-slate-900">
                        {firstItem ? firstItem.product_name : "Đơn hàng STUKI"}
                        {order.items.length > 1
                          ? ` và ${order.items.length - 1} sản phẩm khác`
                          : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {totalQty} sản phẩm ·{" "}
                        {order.payment_method === "sepay"
                          ? "Chuyển khoản SePay"
                          : "Thanh toán COD"}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="text-right">
                        <span className="block text-[11px] text-slate-500">
                          Tổng thanh toán
                        </span>
                        <span className="text-base font-extrabold text-slate-900 tabular-nums">
                          {order.total_amount.toLocaleString("vi-VN")}₫
                        </span>
                      </div>
                      <Link
                        href={`/profile/orders/${order.order_code}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0B2A6F] hover:border-[#0B2A6F] hover:bg-slate-50 transition-colors"
                      >
                        Xem chi tiết
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
