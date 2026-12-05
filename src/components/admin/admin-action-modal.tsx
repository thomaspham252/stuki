"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, X } from "lucide-react";

export type AdminConfirmActionKind =
  | "deliver_cod"
  | "cancel"
  | "mark_refunded"
  | "return_stock";

export interface AdminConfirmActionContext {
  kind: AdminConfirmActionKind;
  orderCode: string;
  recipientName?: string;
  totalAmount?: number;
  isShipping?: boolean;
  isPaid?: boolean;
}

interface AdminActionModalProps {
  context: AdminConfirmActionContext | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (note?: string) => Promise<void> | void;
}

export default function AdminActionModal({
  context,
  isSubmitting,
  onClose,
  onConfirm,
}: AdminActionModalProps) {
  if (!context) return null;

  return (
    <AdminActionModalInner
      key={`${context.orderCode}-${context.kind}`}
      context={context}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

function AdminActionModalInner({
  context,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  context: AdminConfirmActionContext;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (note?: string) => Promise<void> | void;
}) {
  const [note, setNote] = useState("");

  let title = "";
  let description = "";
  let confirmLabel = "";
  let confirmClass = "bg-[#0B2A6F] hover:bg-[#092259] text-white";
  let isDanger = false;

  switch (context.kind) {
    case "deliver_cod":
      title = "Xác nhận hoàn thành đơn COD";
      description =
        "Đơn hàng COD sẽ chuyển sang trạng thái Hoàn thành và hệ thống sẽ tự động ghi nhận Đã thanh toán (đã thu tiền khách).";
      confirmLabel = "Xác nhận hoàn thành & đã thu tiền";
      confirmClass = "bg-emerald-700 hover:bg-emerald-800 text-white";
      break;
    case "cancel":
      isDanger = true;
      title = "Xác nhận hủy đơn hàng";
      description = context.isShipping
        ? "Đơn đang ở trạng thái Đang giao. Sau khi hủy, hệ thống sẽ KHÔNG tự hoàn kho cho đến khi bạn bấm \"Đã nhận lại hàng\"."
        : context.isPaid
        ? "Đơn hàng đã thanh toán khi hủy sẽ chuyển sang trạng thái Cần hoàn tiền và hoàn kho ngay."
        : "Đơn hàng sẽ bị hủy và hoàn lại tồn kho ngay lập tức.";
      confirmLabel = "Xác nhận hủy đơn";
      confirmClass = "bg-rose-600 hover:bg-rose-700 text-white";
      break;
    case "mark_refunded":
      title = "Xác nhận đã hoàn tiền";
      description =
        "Chỉ ghi nhận trạng thái Đã hoàn tiền trên hệ thống (không tự động chuyển khoản). Vui lòng kiểm tra đã chuyển tiền cho khách trước khi xác nhận.";
      confirmLabel = "Xác nhận đã hoàn tiền";
      confirmClass = "bg-[#0B2A6F] hover:bg-[#092259] text-white";
      break;
    case "return_stock":
      title = "Xác nhận đã nhận lại hàng";
      description =
        "Hệ thống sẽ cộng lại số lượng sản phẩm của đơn này vào tồn kho đúng 1 lần.";
      confirmLabel = "Xác nhận hoàn kho";
      confirmClass = "bg-[#0B2A6F] hover:bg-[#092259] text-white";
      break;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                isDanger
                  ? "bg-rose-50 text-rose-600"
                  : "bg-[#0B2A6F]/10 text-[#0B2A6F]"
              }`}
            >
              {isDanger ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <CheckCircle2 className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              <p className="text-xs font-semibold text-[#0B2A6F] tabular-nums">
                Đơn #{context.orderCode}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="Đóng hộp thoại"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">{description}</p>

          {(context.recipientName || typeof context.totalAmount === "number") && (
            <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-700 flex items-center justify-between gap-2">
              <span className="truncate font-medium">
                {context.recipientName || "Khách hàng"}
              </span>
              {typeof context.totalAmount === "number" && (
                <span className="font-bold text-slate-900 tabular-nums shrink-0">
                  {context.totalAmount.toLocaleString("vi-VN")}₫
                </span>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ghi chú thao tác (tùy chọn)
            </label>
            <textarea
              rows={2}
              value={note}
              disabled={isSubmitting}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Đã đối soát sao kê / Khách từ chối nhận..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B2A6F] focus:outline-none disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50 px-5 py-3.5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onConfirm(note.trim() || undefined)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer ${confirmClass}`}
          >
            {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
