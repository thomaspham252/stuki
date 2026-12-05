"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  PackageCheck,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useAuthStore } from "@/stores/use-auth-store";
import {
  cancelAdminOrder,
  fetchAdminOrderDetail,
  markAdminOrderRefunded,
  returnAdminOrderStock,
  updateAdminOrderStatus,
} from "@/lib/admin-orders-api";
import { AdminOrderDetail } from "@/types/admin-order";
import { getOrderStatusMeta, getPaymentStatusLabel } from "@/lib/order-status";
import AdminActionModal, {
  AdminConfirmActionContext,
} from "@/components/admin/admin-action-modal";

interface AdminOrderDetailViewProps {
  orderCode: string;
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  delivered: "Hoàn thành",
  cancelled: "Đã hủy",
};

export default function AdminOrderDetailView({
  orderCode,
}: AdminOrderDetailViewProps) {
  const { fetchCurrentUser } = useAuthStore();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalContext, setModalContext] =
    useState<AdminConfirmActionContext | null>(null);

  const [trackingCodeInput, setTrackingCodeInput] = useState("");
  const [actionNote, setActionNote] = useState("");

  useEffect(() => {
    let mounted = true;
    fetchCurrentUser()
      .then((u) => {
        if (!mounted) return;
        setIsAdmin(Boolean(u && u.role === "admin"));
      })
      .finally(() => {
        if (mounted) setAuthChecked(true);
      });
    return () => {
      mounted = false;
    };
  }, [fetchCurrentUser]);

  useEffect(() => {
    if (!authChecked || !isAdmin) return;
    let mounted = true;
    fetchAdminOrderDetail(orderCode)
      .then((data) => {
        if (!mounted) return;
        setOrder(data);
        setTrackingCodeInput(data.tracking_code || "");
        setError(null);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Không thể tải đơn hàng.");
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [authChecked, isAdmin, orderCode]);

  const handleTransition = async (toStatus: "confirmed" | "shipping" | "delivered") => {
    if (!order) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      const updated = await updateAdminOrderStatus(order.order_code, {
        to_status: toStatus,
        tracking_code:
          toStatus === "shipping" && trackingCodeInput.trim()
            ? trackingCodeInput.trim()
            : undefined,
        note: actionNote.trim() || undefined,
      });
      setOrder(updated);
      setActionNote("");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Không thể cập nhật trạng thái."
      );
    } finally {
      setIsSubmitting(false);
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

  if (!authChecked || (isAdmin && isLoading)) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-[#f8fafc] flex items-center justify-center p-6">
        <Loader2 className="h-7 w-7 animate-spin text-[#0A1F44]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-[#f8fafc] py-16 px-4">
        <div className="mx-auto max-w-md rounded-[8px] border border-slate-200 bg-white p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600 mb-3" />
          <h1 className="text-lg font-semibold text-slate-900">
            Không có quyền truy cập
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-500">
            Chỉ tài khoản quản trị (`admin`) mới xem được trang này.
          </p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-[#f8fafc] py-16 px-4">
        <div className="mx-auto max-w-md rounded-[8px] border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-900">
            {error || "Không tìm thấy đơn hàng."}
          </p>
          <Link
            href="/admin/orders"
            className="mt-4 inline-flex rounded-[6px] bg-[#0A1F44] px-4 py-2 text-xs font-semibold text-white"
          >
            Quay lại danh sách
          </Link>
        </div>
      </div>
    );
  }

  const meta = getOrderStatusMeta({
    ...order,
    sepay_qr: null,
  });
  const sepayUnpaid =
    order.payment_method === "sepay" && order.payment_status !== "paid";
  const nextStatus: "confirmed" | "shipping" | "delivered" | null =
    order.order_status === "pending"
      ? "confirmed"
      : order.order_status === "confirmed"
        ? "shipping"
        : order.order_status === "shipping"
          ? "delivered"
          : null;

  return (
    <div className="w-full min-h-[calc(100vh-64px)] bg-[#f8fafc] py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#0A1F44]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại danh sách đơn hàng</span>
          </Link>
          <span className="text-xs text-slate-500 tabular-nums">
            Tạo lúc {formatDateTime(order.created_at)}
          </span>
        </div>

        {/* Top Summary + Admin Actions */}
        <div className="rounded-[8px] border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
            <div>
              <span className="text-xs text-slate-500 block">Mã đơn hàng</span>
              <h1 className="font-mono text-xl font-semibold text-slate-900">
                #{order.order_code}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-[4px] text-xs font-semibold ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-[4px] border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
                {getPaymentStatusLabel(order)}
              </span>
              {order.restocked_at && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-[4px] border border-emerald-200 bg-emerald-50 text-xs font-medium text-emerald-700">
                  Đã hoàn kho
                </span>
              )}
            </div>
          </div>

          {actionError && (
            <div className="rounded-[6px] border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {actionError}
            </div>
          )}

          {actionSuccess && (
            <div className="rounded-[6px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              {actionSuccess}
            </div>
          )}

          {/* Action Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-5 space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">
                Ghi chú thao tác (lưu vào lịch sử trạng thái)
              </label>
              <input
                type="text"
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder="Nhập ghi chú nếu cần..."
                className="w-full h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#0A1F44]"
              />
            </div>

            {nextStatus === "shipping" && (
              <div className="lg:col-span-3 space-y-1.5">
                <label className="block text-xs font-medium text-slate-600">
                  Mã vận đơn (tùy chọn)
                </label>
                <input
                  type="text"
                  value={trackingCodeInput}
                  onChange={(e) => setTrackingCodeInput(e.target.value)}
                  placeholder="VD: GHN12345"
                  className="w-full h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#0A1F44]"
                />
              </div>
            )}

            <div className="lg:col-span-7 flex flex-wrap items-center gap-2.5">
              {nextStatus && (
                <button
                  type="button"
                  disabled={
                    isSubmitting ||
                    (sepayUnpaid &&
                      (nextStatus === "confirmed" || nextStatus === "shipping"))
                  }
                  onClick={() => {
                    if (nextStatus === "delivered" && order.payment_method === "cod") {
                      setActionError(null);
                      setActionSuccess(null);
                      setModalContext({
                        kind: "deliver_cod",
                        orderCode: order.order_code,
                        recipientName: order.recipient_name,
                        totalAmount: order.total_amount,
                      });
                    } else {
                      setActionSuccess(null);
                      void handleTransition(nextStatus);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[6px] bg-[#0B2A6F] hover:bg-[#092259] text-xs font-semibold text-white transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      {nextStatus === "confirmed" && <CheckCircle2 className="h-4 w-4" />}
                      {nextStatus === "shipping" && <Truck className="h-4 w-4" />}
                      {nextStatus === "delivered" && <PackageCheck className="h-4 w-4" />}
                    </>
                  )}
                  <span>
                    {nextStatus === "confirmed"
                      ? "Xác nhận đơn"
                      : nextStatus === "shipping"
                        ? "Chuyển sang đang giao"
                        : "Xác nhận hoàn thành"}
                  </span>
                </button>
              )}

              {order.order_status !== "cancelled" &&
                order.order_status !== "delivered" && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setModalContext({
                        kind: "cancel",
                        orderCode: order.order_code,
                        recipientName: order.recipient_name,
                        totalAmount: order.total_amount,
                        isShipping:
                          order.order_status === "shipping" ||
                          order.shipping_status === "shipping",
                        isPaid: order.payment_status === "paid",
                      });
                    }}
                    className="h-9 px-4 rounded-[6px] border border-rose-300 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Hủy đơn hàng
                  </button>
                )}

              {order.order_status === "cancelled" &&
                order.payment_status === "refund_pending" && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setModalContext({
                        kind: "mark_refunded",
                        orderCode: order.order_code,
                        recipientName: order.recipient_name,
                        totalAmount: order.total_amount,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[6px] bg-amber-600 hover:bg-amber-700 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>Đã hoàn tiền</span>
                  </button>
                )}

              {order.order_status === "cancelled" && order.can_return_stock && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setActionError(null);
                    setActionSuccess(null);
                    setModalContext({
                      kind: "return_stock",
                      orderCode: order.order_code,
                      recipientName: order.recipient_name,
                      totalAmount: order.total_amount,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[6px] bg-emerald-700 hover:bg-emerald-800 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Đã nhận lại hàng</span>
                </button>
              )}
            </div>
          </div>

          {sepayUnpaid && nextStatus && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-[6px] px-3.5 py-2">
              Đơn SePay chưa thanh toán nên không thể xác nhận hoặc chuyển giao hàng.
            </p>
          )}
        </div>

        {/* 2-Column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Items + Payments + Status Logs (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Items */}
            <div className="rounded-[8px] border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Sản phẩm ({order.items.length})
              </h2>
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {order.items.map((item) => (
                  <div key={item.id} className="py-3.5 flex items-start gap-3.5">
                    <div className="relative h-18 w-14 shrink-0 rounded-[6px] overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.product_name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      ) : (
                        <ShoppingBag className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-medium text-slate-900">
                        {item.product_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        SKU: {item.sku} • Màu: {item.color_name} • Size: {item.size}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {formatVnd(item.unit_price)} × {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-slate-900 tabular-nums">
                      {formatVnd(item.line_total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Payments Table */}
            <div className="rounded-[8px] border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Giao dịch thanh toán ({order.payments.length})
              </h2>
              {order.payments.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có giao dịch nào.</p>
              ) : (
                <div className="overflow-x-auto no-scrollbar rounded-[6px] border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="py-2.5 px-3 font-semibold">Cổng</th>
                        <th className="py-2.5 px-3 font-semibold">Mã GD</th>
                        <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Số tiền</th>
                        <th className="py-2.5 px-3 font-semibold">Thời gian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {order.payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 px-3 uppercase font-medium">
                            {p.provider}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-700">
                            {p.provider_tx_id || "—"}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-800">
                            {p.status}
                          </td>
                          <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                            {formatVnd(p.amount)}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 tabular-nums">
                            {formatDateTime(p.paid_at || p.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Status Logs */}
            <div className="rounded-[8px] border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Lịch sử thay đổi trạng thái ({order.status_logs.length})
              </h2>
              {order.status_logs.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có lịch sử.</p>
              ) : (
                <div className="divide-y divide-slate-100 border-t border-slate-100">
                  {order.status_logs.map((log) => (
                    <div key={log.id} className="py-3 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {log.from_status
                            ? `${STATUS_LABELS[log.from_status] || log.from_status} → ${STATUS_LABELS[log.to_status] || log.to_status}`
                            : STATUS_LABELS[log.to_status] || log.to_status}
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          {formatDateTime(log.created_at)}
                        </span>
                      </div>
                      <p className="text-slate-600">
                        Người thực hiện:{" "}
                        <strong className="font-medium text-slate-800">
                          {log.actor_name || log.actor_type}
                        </strong>
                        {log.note ? ` — ${log.note}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Address + Totals (5 cols) */}
          <div className="lg:col-span-5 rounded-[8px] border border-slate-200 bg-white divide-y divide-slate-200/80">
            <div className="p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <MapPin className="h-4 w-4 text-[#0A1F44]" />
                <span>Thông tin giao hàng</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 pt-1">
                {order.recipient_name} • {order.phone}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {order.address_line}, {order.ward_name}, {order.province_name}
              </p>
              <p className="text-xs text-slate-500 pt-1">
                Ghi chú: {order.note || "Không có"}
              </p>
              {order.tracking_code && (
                <p className="text-xs text-slate-600">
                  Mã vận đơn:{" "}
                  <strong className="font-mono text-slate-900">
                    {order.tracking_code}
                  </strong>
                </p>
              )}
            </div>

            <div className="p-5 space-y-2 text-xs sm:text-sm bg-slate-50/40">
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

      <AdminActionModal
        context={modalContext}
        isSubmitting={isSubmitting}
        onClose={() => setModalContext(null)}
        onConfirm={async (modalNote) => {
          if (!modalContext || !order) return;
          setIsSubmitting(true);
          setActionError(null);
          setActionSuccess(null);
          const effectiveNote = modalNote || actionNote.trim() || undefined;
          try {
            let updated: AdminOrderDetail;
            let msg = "";
            if (modalContext.kind === "deliver_cod") {
              updated = await updateAdminOrderStatus(order.order_code, {
                to_status: "delivered",
                note: effectiveNote,
              });
              msg = "Đã hoàn thành đơn COD và ghi nhận đã thu tiền.";
            } else if (modalContext.kind === "cancel") {
              updated = await cancelAdminOrder(order.order_code, effectiveNote);
              msg = "Đã hủy đơn hàng thành công.";
            } else if (modalContext.kind === "mark_refunded") {
              updated = await markAdminOrderRefunded(order.order_code, effectiveNote);
              msg = "Đã ghi nhận trạng thái đã hoàn tiền.";
            } else {
              updated = await returnAdminOrderStock(order.order_code, effectiveNote);
              msg = "Đã xác nhận nhận lại hàng và hoàn kho.";
            }
            setOrder(updated);
            setActionNote("");
            setActionSuccess(msg);
            setModalContext(null);
          } catch (err) {
            setActionError(
              err instanceof Error ? err.message : "Thao tác thất bại."
            );
            setModalContext(null);
          } finally {
            setIsSubmitting(false);
          }
        }}
      />
    </div>
  );
}
