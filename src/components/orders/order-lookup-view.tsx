"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  MapPin,
  Package,
  Phone,
  Search,
  ShieldCheck,
} from "lucide-react";
import { lookupGuestOrder } from "@/lib/orders-api";
import { GuestOrderLookupResult, OrderResponse } from "@/types/order";
import { getOrderStatusMeta, getPaymentStatusLabel } from "@/lib/order-status";

export default function OrderLookupView() {
  const [orderCode, setOrderCode] = useState("");
  const [phone, setPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GuestOrderLookupResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = orderCode.trim();
    const cleanedPhone = phone.trim();
    if (!cleanedCode || !cleanedPhone) {
      setError("Vui lòng nhập đầy đủ mã đơn hàng và số điện thoại.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setResult(null);
    try {
      const data = await lookupGuestOrder({
        order_code: cleanedCode,
        phone: cleanedPhone,
      });
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không tìm thấy đơn hàng khớp với mã đơn và số điện thoại đã nhập."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusMeta = result
    ? getOrderStatusMeta({
        ...result,
        shipping_status: result.shipping_status ?? null,
        sepay_qr: null,
      } as unknown as OrderResponse)
    : null;

  return (
    <div className="min-h-[70vh] bg-[#F8FAFC] py-8 sm:py-12">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#0B2A6F]"
          >
            <ArrowLeft className="h-4 w-4" />
            Đơn hàng trên trình duyệt
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-5">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              Tra cứu tiến độ đơn hàng
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Nhập mã đơn hàng và số điện thoại đặt hàng để kiểm tra trạng thái xử lý.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Mã đơn hàng
                </label>
                <input
                  type="text"
                  required
                  value={orderCode}
                  disabled={isSubmitting}
                  onChange={(e) => setOrderCode(e.target.value)}
                  placeholder="Ví dụ: STK261205..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B2A6F] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Số điện thoại nhận hàng
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  disabled={isSubmitting}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ví dụ: 0912345678"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B2A6F] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-medium text-rose-700"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#0B2A6F] px-6 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#092259] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Tra cứu đơn hàng
            </button>
          </form>

          <div className="flex items-center gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0B2A6F]" />
            Thông tin liên hệ và địa chỉ được ẩn bớt để bảo vệ quyền riêng tư của khách hàng.
          </div>
        </div>

        {result && statusMeta && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs text-slate-500 block">Mã đơn hàng</span>
                <h2 className="text-lg font-extrabold text-[#0B2A6F] tabular-nums">
                  #{result.order_code}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
                >
                  {statusMeta.label}
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                  {getPaymentStatusLabel(result)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-slate-50 border border-slate-200/70 p-4 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>
                  SĐT:{" "}
                  <strong className="text-slate-900 tabular-nums">
                    {result.masked_phone}
                  </strong>
                </span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  Khu vực:{" "}
                  <strong className="text-slate-900">
                    {result.masked_address}
                  </strong>
                </span>
              </div>
              {result.tracking_code && (
                <div className="sm:col-span-2 flex items-center gap-2">
                  <Package className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>
                    Mã vận đơn:{" "}
                    <strong className="text-slate-900 tabular-nums">
                      {result.tracking_code}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Sản phẩm trong đơn ({result.items.length})
              </h3>
              <div className="divide-y divide-slate-100 border-y border-slate-100">
                {result.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 py-3">
                    <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-md bg-slate-100 border border-slate-200">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.product_name}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.product_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.color_name} / {item.size} · SL: {item.quantity}
                      </p>
                    </div>
                    <div className="text-sm font-bold text-slate-900 tabular-nums">
                      {item.line_total.toLocaleString("vi-VN")}₫
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính</span>
                <span className="tabular-nums">
                  {result.subtotal.toLocaleString("vi-VN")}₫
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Phí vận chuyển</span>
                <span className="tabular-nums">
                  {result.shipping_fee === 0
                    ? "Miễn phí"
                    : `${result.shipping_fee.toLocaleString("vi-VN")}₫`}
                </span>
              </div>
              {result.discount_amount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Giảm giá</span>
                  <span className="tabular-nums">
                    -{result.discount_amount.toLocaleString("vi-VN")}₫
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
                <span>Tổng tiền</span>
                <span className="text-[#0B2A6F] tabular-nums">
                  {result.total_amount.toLocaleString("vi-VN")}₫
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
