"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
  AlertTriangle,
} from "lucide-react";
import { OrderResponse } from "@/types/order";
import { cancelOrder, fetchOrderByCode } from "@/lib/orders-api";
import {
  canCancelOrder,
  canPaySepayOrder,
  getOrderStatusMeta,
  getPaymentStatusLabel,
} from "@/lib/order-status";

interface OrderDetailViewProps {
  orderCode: string;
}

function getProgressStepIndex(order: OrderResponse): number {
  if (order.order_status === "delivered" || order.shipping_status === "delivered") {
    return 3;
  }
  if (order.order_status === "shipping" || order.shipping_status === "shipping") {
    return 2;
  }
  if (order.order_status === "confirmed" || order.payment_status === "paid") {
    return 1;
  }
  return 0;
}

const PROGRESS_STEPS = [
  { label: "Đặt hàng", icon: Package },
  { label: "Xác nhận", icon: CheckCircle2 },
  { label: "Đang giao", icon: Truck },
  { label: "Hoàn thành", icon: Check },
];

export default function OrderDetailView({ orderCode }: OrderDetailViewProps) {
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // SePay QR modal & countdown
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [copiedTransfer, setCopiedTransfer] = useState(false);
  const [countdownText, setCountdownText] = useState<string>("");
  const serverOffsetMsRef = useRef<number>(0);
  const expiredRefreshTriggeredRef = useRef<boolean>(false);

  // Cancel confirmation modal
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const data = await fetchOrderByCode(orderCode);
      if (data.server_time) {
        serverOffsetMsRef.current =
          new Date(data.server_time).getTime() - Date.now();
      }
      setOrder(data);
      setNotFound(false);
      return data;
    } catch {
      setNotFound(true);
      setOrder(null);
      return null;
    }
  }, [orderCode]);

  useEffect(() => {
    let mounted = true;
    expiredRefreshTriggeredRef.current = false;

    fetchOrderByCode(orderCode)
      .then((data) => {
        if (!mounted) return;
        if (data.server_time) {
          serverOffsetMsRef.current =
            new Date(data.server_time).getTime() - Date.now();
        }
        setOrder(data);
        setNotFound(false);
      })
      .catch(() => {
        if (!mounted) return;
        setNotFound(true);
        setOrder(null);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [orderCode]);

  // Server-synced countdown for pending SePay order; when it hits 0, reload from server and hide QR
  useEffect(() => {
    if (!order || !canPaySepayOrder(order) || !order.payment_expires_at) {
      return;
    }

    const expiresAtMs = new Date(order.payment_expires_at).getTime();

    const tick = () => {
      const estimatedServerNow = Date.now() + serverOffsetMsRef.current;
      const diffMs = expiresAtMs - estimatedServerNow;
      if (diffMs <= 0) {
        setCountdownText("00:00");
        setQrModalOpen(false);
        if (!expiredRefreshTriggeredRef.current) {
          expiredRefreshTriggeredRef.current = true;
          void loadOrder();
        }
        return;
      }
      const totalSec = Math.floor(diffMs / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      setCountdownText(
        `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
      );
    };

    const initTimeoutId = setTimeout(tick, 0);
    const timerId = setInterval(tick, 1000);
    return () => {
      clearTimeout(initTimeoutId);
      clearInterval(timerId);
    };
  }, [order, loadOrder]);

  // Poll server every 5s while QR modal is open for unpaid SePay order
  useEffect(() => {
    if (!qrModalOpen || !order || !canPaySepayOrder(order)) {
      return;
    }
    const pollId = setInterval(() => {
      void loadOrder();
    }, 5000);
    return () => clearInterval(pollId);
  }, [qrModalOpen, order, loadOrder]);

  const handleCopyTransferContent = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedTransfer(true);
    setTimeout(() => setCopiedTransfer(false), 2000);
  };

  const handleConfirmCancel = async () => {
    if (!order) return;
    setActionError(null);
    setIsCancelling(true);
    try {
      const updated = await cancelOrder(order.order_code);
      setOrder(updated);
      setCancelModalOpen(false);
      setQrModalOpen(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Không thể hủy đơn hàng."
      );
      setCancelModalOpen(false);
    } finally {
      setIsCancelling(false);
    }
  };

  const formatVnd = (val: number) => `${val.toLocaleString("vi-VN")}₫`;

  const formatDateTime = (iso: string) =>
    new Date(iso).toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  if (isLoading) {
    return (
      <div className="w-full bg-[#f8fafc] min-h-[calc(100vh-64px)] py-14 px-4 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-[#0A1F44]" />
        <span className="text-sm font-medium">Đang tải thông tin đơn hàng...</span>
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="w-full bg-[#f8fafc] min-h-[calc(100vh-64px)] py-14 px-4">
        <div className="mx-auto max-w-lg rounded-[8px] bg-white border border-slate-200 p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[6px] bg-slate-100 text-slate-400">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">
            Không tìm thấy đơn hàng
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
            Đơn hàng <span className="font-mono font-medium text-slate-700">#{orderCode}</span>{" "}
            không tồn tại hoặc bạn không có quyền xem đơn hàng này.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <Link
              href="/profile?tab=order-history"
              className="w-full sm:w-auto px-5 py-2.5 rounded-[6px] bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 transition-colors"
            >
              Về lịch sử mua hàng
            </Link>
            <Link
              href="/products"
              className="w-full sm:w-auto px-5 py-2.5 rounded-[6px] bg-[#0A1F44] hover:bg-[#1E4FD8] text-xs font-semibold text-white transition-colors"
            >
              Khám phá sản phẩm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const statusMeta = getOrderStatusMeta(order);
  const isCancelled = order.order_status === "cancelled";
  const showSepayPayBox = canPaySepayOrder(order) && countdownText !== "00:00";
  const allowCancel = canCancelOrder(order);
  const activeStep = getProgressStepIndex(order);
  const progressWidthPercent = (activeStep / (PROGRESS_STEPS.length - 1)) * 100;
  const firstProductSlug = order.items.find((i) => i.product_slug)?.product_slug;
  const reorderHref = firstProductSlug
    ? `/products/${encodeURIComponent(firstProductSlug)}`
    : "/products";

  return (
    <div className="w-full bg-[#f8fafc] min-h-[calc(100vh-64px)] py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/profile?tab=order-history"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#0A1F44] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại lịch sử mua hàng</span>
          </Link>
          <span className="text-xs text-slate-500">
            Đặt lúc {formatDateTime(order.created_at)}
          </span>
        </div>

        {/* Header + Progress / Cancelled Banner */}
        <div className="rounded-[8px] bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
            <div>
              <span className="text-xs text-slate-500 block">Mã đơn hàng</span>
              <h1 className="font-mono text-lg sm:text-xl font-semibold text-slate-900 mt-0.5">
                #{order.order_code}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-xs font-semibold ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
              {allowCancel && (
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-[6px] border border-rose-300 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-700 transition-colors cursor-pointer"
                >
                  Hủy đơn hàng
                </button>
              )}
            </div>
          </div>

          {actionError && (
            <div className="rounded-[6px] border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {actionError}
            </div>
          )}

          {/* Progress Stepper OR Cancelled Callout */}
          {isCancelled ? (
            <div className="rounded-[8px] border border-slate-200 bg-white p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
              {/* Left Status Block (inline on mobile, vertical with right divider on desktop) */}
              <div className="flex sm:flex-col items-baseline sm:items-start gap-2.5 sm:gap-0.5 pb-3.5 sm:pb-0 border-b sm:border-b-0 sm:border-r border-slate-200 sm:pr-6 shrink-0">
                <span className="text-2xl font-bold tracking-tight text-rose-700 tabular-nums leading-none">
                  {order.payment_status === "expired" ? "00:00" : "Đã hủy"}
                </span>
                <span className="text-xs text-slate-500 sm:mt-1.5">
                  {order.payment_status === "expired"
                    ? "Hết hạn thanh toán"
                    : order.payment_status === "refund_pending"
                      ? "Đang chờ hoàn tiền"
                      : order.payment_status === "refunded"
                        ? "Đã hoàn tiền"
                        : "Đơn hàng đã hủy"}
                </span>
              </div>

              {/* Middle Message */}
              <div className="flex-1 min-w-0 space-y-1">
                <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                  {order.payment_status === "refund_pending"
                    ? "Đơn hàng đã bị hủy — đang chờ hoàn tiền"
                    : order.payment_status === "refunded"
                      ? "Đơn hàng đã bị hủy — đã hoàn tiền"
                      : "Đơn hàng đã bị hủy"}
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                  {order.payment_status === "expired"
                    ? "Quá 15 phút chưa thanh toán nên hệ thống đã tự động hủy đơn. Sản phẩm đã được trả về kho, bạn có thể đặt lại nếu vẫn muốn mua."
                    : order.payment_status === "refund_pending"
                      ? "Đơn hàng đã thanh toán này đã được hủy và đang chờ bộ phận hỗ trợ xử lý hoàn tiền cho bạn."
                      : order.payment_status === "refunded"
                        ? "Đơn hàng đã bị hủy và khoản thanh toán của bạn đã được ghi nhận hoàn tiền."
                        : "Đơn hàng đã được hủy và hoàn trả số lượng sản phẩm về kho. Bạn có thể đặt lại nếu vẫn muốn mua."}
                </p>
              </div>

              {/* Right CTA */}
              <Link
                href={reorderHref}
                className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center rounded-[6px] bg-slate-900 hover:bg-[#0A1F44] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors"
              >
                Đặt hàng lại
              </Link>
            </div>
          ) : (
            <div className="pt-2 pb-1">
              <div className="relative">
                {/* Connecting Track */}
                <div className="absolute top-4.5 sm:top-5 left-[12.5%] right-[12.5%] h-0.5 bg-slate-200">
                  <div
                    className="h-full bg-[#0A1F44] transition-all duration-300"
                    style={{ width: `${progressWidthPercent}%` }}
                  />
                </div>

                <div className="relative grid grid-cols-4 gap-2 sm:gap-4">
                  {PROGRESS_STEPS.map((step, idx) => {
                    const StepIcon = step.icon;
                    const completed = idx <= activeStep;
                    const isCurrent = idx === activeStep;
                    return (
                      <div key={step.label} className="flex flex-col items-center text-center">
                        <div
                          className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border-2 transition-colors ${
                            completed
                              ? "border-[#0A1F44] bg-[#0A1F44] text-white"
                              : "border-slate-200 bg-white text-slate-400"
                          } ${isCurrent ? "ring-4 ring-[#0A1F44]/10" : ""}`}
                        >
                          <StepIcon className="h-4 w-4" />
                        </div>
                        <span
                          className={`mt-2 text-[11px] sm:text-xs font-medium leading-tight ${
                            completed ? "text-slate-900" : "text-slate-400"
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SePay Pending Banner */}
          {showSepayPayBox && (
            <div className="rounded-[6px] border border-blue-200 bg-blue-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#0B4DBB] px-2 py-0.5 text-[11px] font-semibold text-white">
                    <QrCode className="h-3.5 w-3.5" />
                    SePay VietQR
                  </span>
                  {countdownText && (
                    <span className="inline-flex items-center gap-1 rounded-[4px] bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      Còn {countdownText}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-700">
                  Vui lòng chuyển khoản{" "}
                  <strong className="font-semibold text-[#0B4DBB]">
                    {formatVnd(order.total_amount)}
                  </strong>{" "}
                  với nội dung{" "}
                  <strong className="font-mono font-semibold text-slate-900">
                    {order.order_code}
                  </strong>
                  .
                </p>
              </div>

              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#0B4DBB] hover:bg-[#0A1F44] px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <QrCode className="h-4 w-4" />
                <span>Mở lại mã QR</span>
              </button>
            </div>
          )}
        </div>

        {/* 2-Column Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Products (7 cols) */}
          <div className="lg:col-span-7 rounded-[8px] bg-white border border-slate-200 p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Sản phẩm trong đơn ({order.items.length})
            </h2>
            <div className="divide-y divide-slate-200/70 border-t border-slate-200/80">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="py-4 first:pt-4 last:pb-0 flex items-start gap-3.5"
                >
                  {item.product_slug ? (
                    <Link
                      href={`/products/${encodeURIComponent(item.product_slug)}`}
                      className="relative h-20 w-16 shrink-0 rounded-[6px] overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center hover:opacity-90 transition-opacity"
                    >
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.product_name}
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
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.product_name}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <ShoppingBag className="h-5 w-5 text-slate-400" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    {item.product_slug ? (
                      <Link
                        href={`/products/${encodeURIComponent(item.product_slug)}`}
                        className="text-sm font-medium text-slate-900 hover:text-[#1E4FD8] transition-colors line-clamp-2 inline-block"
                      >
                        {item.product_name}
                      </Link>
                    ) : (
                      <p className="text-sm font-medium text-slate-900 line-clamp-2">
                        {item.product_name}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                      <span className="rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5">
                        Màu: {item.color_name}
                      </span>
                      <span className="rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5">
                        Size: {item.size}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {formatVnd(item.unit_price)} × {item.quantity}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-semibold text-slate-900 tabular-nums">
                      {formatVnd(item.line_total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Unified Order Receipt Panel (5 cols) */}
          <div className="lg:col-span-5 rounded-[8px] bg-white border border-slate-200 divide-y divide-slate-200/80">
            <div className="p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <MapPin className="h-4 w-4 text-[#0A1F44]" />
                <span>Địa chỉ nhận hàng</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 pt-1">
                {order.recipient_name} • {order.phone}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {order.address_line}, {order.ward_name}, {order.province_name}
              </p>
              <p className="text-xs text-slate-500 pt-1">
                Ghi chú:{" "}
                <span className="text-slate-700">
                  {order.note ? order.note : "Không có"}
                </span>
              </p>
            </div>

            <div className="p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <CreditCard className="h-4 w-4 text-[#0A1F44]" />
                <span>Thanh toán & Vận chuyển</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 pt-1">
                {order.payment_method === "sepay"
                  ? "Chuyển khoản SePay (VietQR)"
                  : "Thanh toán khi nhận hàng (COD)"}
              </p>
              <p className="text-xs text-slate-600">
                Trạng thái:{" "}
                <strong className="font-semibold text-slate-900">
                  {getPaymentStatusLabel(order)}
                </strong>
              </p>
              {order.paid_at && (
                <p className="text-xs text-emerald-700">
                  Đã thanh toán lúc {formatDateTime(order.paid_at)}
                </p>
              )}
              {order.tracking_code && (
                <p className="text-xs text-slate-600">
                  Mã vận đơn:{" "}
                  <strong className="font-mono font-semibold text-slate-900">
                    {order.tracking_code}
                  </strong>
                </p>
              )}
            </div>

            <div className="p-5 space-y-2.5 text-xs sm:text-sm bg-slate-50/40">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {formatVnd(order.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Phí vận chuyển</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {order.shipping_fee === 0 ? "Miễn phí" : formatVnd(order.shipping_fee)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Giảm giá</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {formatVnd(order.discount_amount)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-slate-200/80 text-sm sm:text-base font-semibold text-slate-900">
                <span>Tổng thanh toán</span>
                <span className="text-base sm:text-lg font-semibold text-[#1E4FD8] tabular-nums">
                  {formatVnd(order.total_amount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SePay QR Modal */}
      {qrModalOpen && order && canPaySepayOrder(order) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setQrModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md max-h-[90vh] overflow-y-auto no-scrollbar rounded-[8px] bg-white p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrModalOpen(false)}
              className="absolute right-4 top-4 rounded-[4px] p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#0B4DBB] px-2.5 py-1 text-xs font-semibold text-white">
                <QrCode className="h-4 w-4" />
                SePay VietQR
              </span>
              <span className="text-xs font-medium text-emerald-700 flex items-center gap-1">
                <ShieldCheck className="h-4 w-4" />
                Đối soát tự động 24/7
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                Quét mã QR để thanh toán
              </h3>
              {countdownText && (
                <span className="inline-flex items-center gap-1 rounded-[4px] bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-800 tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  {countdownText}
                </span>
              )}
            </div>

            <div className="mt-4 rounded-[6px] border border-slate-200 bg-slate-50 p-4 text-center">
              {order.sepay_qr?.qr_url ? (
                <div className="mx-auto inline-block rounded-[6px] border border-slate-200 bg-white p-2">
                  <Image
                    src={order.sepay_qr.qr_url}
                    alt={`VietQR ${order.order_code}`}
                    width={176}
                    height={176}
                    unoptimized
                    className="h-44 w-44 object-contain"
                  />
                </div>
              ) : (
                <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-[6px] border-2 border-dashed border-[#0B4DBB]/40 bg-white">
                  <QrCode className="h-24 w-24 text-[#0A1F44]" strokeWidth={1.5} />
                </div>
              )}

              {order.sepay_qr && (
                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  {order.sepay_qr.bank_code && (
                    <div>
                      Ngân hàng:{" "}
                      <strong className="font-semibold text-slate-900">
                        {order.sepay_qr.bank_code}
                      </strong>
                    </div>
                  )}
                  {order.sepay_qr.account_number && (
                    <div>
                      Số tài khoản:{" "}
                      <strong className="font-mono font-semibold text-slate-900">
                        {order.sepay_qr.account_number}
                      </strong>
                    </div>
                  )}
                  {order.sepay_qr.account_name && (
                    <div>
                      Chủ tài khoản:{" "}
                      <strong className="font-semibold text-slate-900">
                        {order.sepay_qr.account_name}
                      </strong>
                    </div>
                  )}
                </div>
              )}

              <p className="mt-2.5 text-xs font-medium text-slate-700">
                Số tiền:{" "}
                <span className="text-base font-semibold text-[#0B4DBB] tabular-nums">
                  {formatVnd(order.total_amount)}
                </span>
              </p>

              <div className="mt-2 inline-flex items-center gap-2 rounded-[4px] bg-white border border-slate-200 px-3 py-1.5 text-xs">
                <span className="text-slate-500">Nội dung CK:</span>
                <strong className="font-mono font-semibold text-slate-900">
                  {order.sepay_qr?.transfer_content || order.order_code}
                </strong>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyTransferContent(
                      order.sepay_qr?.transfer_content || order.order_code
                    )
                  }
                  className="text-[#0B4DBB] hover:text-[#0A1F44] cursor-pointer"
                  title="Sao chép nội dung"
                >
                  {copiedTransfer ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setQrModalOpen(false)}
              className="mt-5 w-full h-10 rounded-[6px] bg-[#0A1F44] hover:bg-[#1E4FD8] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Cancel Order Confirmation Modal */}
      {cancelModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => !isCancelling && setCancelModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-[8px] bg-white p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 mb-2">
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
              <h3 className="text-base font-semibold text-slate-900">
                Xác nhận hủy đơn hàng #{order.order_code}?
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Sau khi hủy, đơn hàng sẽ không thể khôi phục và sản phẩm sẽ được hoàn lại vào kho.
            </p>

            {order.payment_method === "sepay" && (
              <div className="mt-3 rounded-[6px] border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900 leading-relaxed">
                Lưu ý: Nếu bạn đã chuyển khoản cho đơn hàng này, vui lòng{" "}
                <span className="underline font-semibold">KHÔNG hủy đơn</span> mà hãy chờ hệ thống xác nhận hoặc liên hệ hỗ trợ.
              </div>
            )}

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancelModalOpen(false)}
                className="w-1/2 h-10 rounded-[6px] bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                Giữ lại đơn
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => void handleConfirmCancel()}
                className="w-1/2 h-10 rounded-[6px] bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isCancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{isCancelling ? "Đang hủy..." : "Xác nhận hủy"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
