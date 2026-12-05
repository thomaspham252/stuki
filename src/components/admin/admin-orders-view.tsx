"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Loader2,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { useAuthStore } from "@/stores/use-auth-store";
import {
  cancelAdminOrder,
  fetchAdminOrderSummary,
  fetchAdminOrders,
  fetchAdminPaymentIssues,
  markAdminOrderRefunded,
  returnAdminOrderStock,
  updateAdminOrderStatus,
} from "@/lib/admin-orders-api";
import {
  AdminOrderSummary,
  AdminOrderSummaryCounts,
  PaymentRecordResponse,
} from "@/types/admin-order";
import { OrderResponse } from "@/types/order";
import { getOrderStatusMeta, getPaymentStatusLabel } from "@/lib/order-status";
import AdminActionModal, {
  AdminConfirmActionContext,
} from "@/components/admin/admin-action-modal";

const ADMIN_STATUS_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "processing", label: "Cần xử lý" },
  { key: "awaiting_payment", label: "Chờ thanh toán" },
  { key: "shipping", label: "Đang giao" },
  { key: "delivered", label: "Hoàn thành" },
  { key: "cancelled", label: "Đã hủy" },
  { key: "refund_pending", label: "Cần hoàn tiền" },
  { key: "return_pending", label: "Chờ nhận lại hàng" },
];

const PAYMENT_ISSUE_LABELS: Record<string, { label: string; cls: string }> = {
  underpaid: {
    label: "Chuyển thiếu",
    cls: "bg-amber-50 text-amber-800 border border-amber-200",
  },
  overpaid: {
    label: "Chuyển thừa",
    cls: "bg-blue-50 text-[#0B2A6F] border border-blue-200",
  },
  expired_late: {
    label: "Chuyển trễ / sau hủy",
    cls: "bg-rose-50 text-rose-700 border border-rose-200",
  },
  unmatched: {
    label: "Không khớp mã đơn",
    cls: "bg-slate-100 text-slate-700 border border-slate-200",
  },
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type NextStepDescriptor =
  | {
      kind: "direct_status";
      label: string;
      toStatus: "confirmed" | "shipping" | "delivered";
    }
  | {
      kind: "modal";
      label: string;
      modalKind: "deliver_cod" | "mark_refunded" | "return_stock";
    };

function getNextStepForOrder(order: AdminOrderSummary): NextStepDescriptor | null {
  const isSepayUnpaid =
    order.payment_method === "sepay" && order.payment_status !== "paid";

  if (order.order_status === "pending" && !isSepayUnpaid) {
    return { kind: "direct_status", label: "Xác nhận đơn", toStatus: "confirmed" };
  }
  if (order.order_status === "confirmed" && !isSepayUnpaid) {
    return { kind: "direct_status", label: "Giao hàng", toStatus: "shipping" };
  }
  if (order.order_status === "shipping") {
    if (order.payment_method === "cod") {
      return {
        kind: "modal",
        label: "Hoàn thành",
        modalKind: "deliver_cod",
      };
    }
    return { kind: "direct_status", label: "Hoàn thành", toStatus: "delivered" };
  }
  if (order.order_status === "cancelled" && order.payment_status === "refund_pending") {
    return {
      kind: "modal",
      label: "Đã hoàn tiền",
      modalKind: "mark_refunded",
    };
  }
  if (order.order_status === "cancelled" && order.can_return_stock) {
    return {
      kind: "modal",
      label: "Đã nhận lại hàng",
      modalKind: "return_stock",
    };
  }
  return null;
}

export default function AdminOrdersView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sectionMode: "orders" | "issues" =
    searchParams.get("tab") === "issues" ? "issues" : "orders";

  const { fetchCurrentUser } = useAuthStore();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [summary, setSummary] = useState<AdminOrderSummaryCounts | null>(null);
  const [orders, setOrders] = useState<AdminOrderSummary[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [issues, setIssues] = useState<PaymentRecordResponse[]>([]);
  const [issuesPage, setIssuesPage] = useState(1);
  const [issuesTotalPages, setIssuesTotalPages] = useState(1);
  const [issuesTotal, setIssuesTotal] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [submittingCode, setSubmittingCode] = useState<string | null>(null);
  const [modalContext, setModalContext] =
    useState<AdminConfirmActionContext | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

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

  const loadSummary = useCallback(async () => {
    try {
      const counts = await fetchAdminOrderSummary();
      setSummary(counts);
    } catch {
      // Keep previous summary if summary fetch fails transiently
    }
  }, []);

  const loadCurrentList = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (sectionMode === "orders") {
        const res = await fetchAdminOrders({
          q: appliedSearch,
          status: statusFilter,
          page,
          pageSize: 15,
        });
        setOrders(res.items);
        setTotalOrders(res.total);
        setTotalPages(res.total_pages);
      } else {
        const res = await fetchAdminPaymentIssues(issuesPage, 15);
        setIssues(res.items);
        setIssuesTotal(res.total);
        setIssuesTotalPages(res.total_pages);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể tải dữ liệu đơn hàng."
      );
    } finally {
      setIsLoading(false);
    }
  }, [sectionMode, appliedSearch, statusFilter, page, issuesPage]);

  useEffect(() => {
    if (!authChecked || !isAdmin) return;
    let mounted = true;
    fetchAdminOrderSummary()
      .then((counts) => {
        if (mounted) setSummary(counts);
      })
      .catch(() => null);
    return () => {
      mounted = false;
    };
  }, [authChecked, isAdmin]);

  useEffect(() => {
    if (!authChecked || !isAdmin) return;
    let mounted = true;
    if (sectionMode === "orders") {
      fetchAdminOrders({
        q: appliedSearch,
        status: statusFilter,
        page,
        pageSize: 15,
      })
        .then((res) => {
          if (!mounted) return;
          setOrders(res.items);
          setTotalOrders(res.total);
          setTotalPages(res.total_pages);
          setError(null);
        })
        .catch((err) => {
          if (!mounted) return;
          setError(
            err instanceof Error ? err.message : "Không thể tải dữ liệu đơn hàng."
          );
        })
        .finally(() => {
          if (mounted) setIsLoading(false);
        });
    } else {
      fetchAdminPaymentIssues(issuesPage, 15)
        .then((res) => {
          if (!mounted) return;
          setIssues(res.items);
          setIssuesTotal(res.total);
          setIssuesTotalPages(res.total_pages);
          setError(null);
        })
        .catch((err) => {
          if (!mounted) return;
          setError(
            err instanceof Error
              ? err.message
              : "Không thể tải danh sách giao dịch bất thường."
          );
        })
        .finally(() => {
          if (mounted) setIsLoading(false);
        });
    }
    return () => {
      mounted = false;
    };
  }, [authChecked, isAdmin, sectionMode, appliedSearch, statusFilter, page, issuesPage]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleSelectSummaryCard = (key: string) => {
    setFeedback(null);
    setIsLoading(true);
    if (key === "issues") {
      setIssuesPage(1);
      if (sectionMode !== "issues") {
        router.push("/admin/orders?tab=issues");
      }
      return;
    }
    setStatusFilter(key);
    setPage(1);
    if (sectionMode === "issues") {
      router.push("/admin/orders");
    }
  };

  const handleDirectNextStep = async (
    order: AdminOrderSummary,
    toStatus: "confirmed" | "shipping" | "delivered",
    label: string
  ) => {
    setSubmittingCode(order.order_code);
    setFeedback(null);
    try {
      await updateAdminOrderStatus(order.order_code, { to_status: toStatus });
      setFeedback({
        type: "success",
        message: `Đã cập nhật đơn #${order.order_code}: ${label}.`,
      });
      await Promise.all([loadCurrentList(), loadSummary()]);
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : `Không thể cập nhật đơn #${order.order_code}.`,
      });
    } finally {
      setSubmittingCode(null);
    }
  };

  const handleModalConfirm = async (note?: string) => {
    if (!modalContext) return;
    const { kind, orderCode } = modalContext;
    setSubmittingCode(orderCode);
    setFeedback(null);
    try {
      let successMsg = "";
      if (kind === "deliver_cod") {
        await updateAdminOrderStatus(orderCode, {
          to_status: "delivered",
          note,
        });
        successMsg = `Đơn #${orderCode} đã hoàn thành và ghi nhận đã thu tiền COD.`;
      } else if (kind === "cancel") {
        await cancelAdminOrder(orderCode, note);
        successMsg = `Đã hủy đơn #${orderCode}.`;
      } else if (kind === "mark_refunded") {
        await markAdminOrderRefunded(orderCode, note);
        successMsg = `Đã ghi nhận hoàn tiền cho đơn #${orderCode}.`;
      } else if (kind === "return_stock") {
        await returnAdminOrderStock(orderCode, note);
        successMsg = `Đã xác nhận nhận lại hàng và hoàn kho cho đơn #${orderCode}.`;
      }
      setModalContext(null);
      setFeedback({ type: "success", message: successMsg });
      await Promise.all([loadCurrentList(), loadSummary()]);
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : `Thao tác trên đơn #${orderCode} thất bại.`,
      });
      setModalContext(null);
    } finally {
      setSubmittingCode(null);
    }
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0B2A6F]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="mt-4 text-lg font-bold text-slate-900">
            Không có quyền truy cập trang quản trị
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Chỉ tài khoản quản trị viên (admin) mới được phép xem và xử lý đơn
            hàng STUKI.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-[#0B2A6F] px-4 py-2 text-xs font-bold text-white hover:bg-[#092259]"
            >
              Đăng nhập
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Về trang bán hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const summaryCards = [
    {
      key: "processing",
      label: "Cần xử lý",
      count: summary?.processing ?? 0,
      icon: PackageCheck,
      active: sectionMode === "orders" && statusFilter === "processing",
      accent: "text-[#0B2A6F] bg-[#0B2A6F]/10",
    },
    {
      key: "awaiting_payment",
      label: "Chờ thanh toán",
      count: summary?.awaiting_payment ?? 0,
      icon: Clock,
      active: sectionMode === "orders" && statusFilter === "awaiting_payment",
      accent: "text-amber-700 bg-amber-50",
    },
    {
      key: "shipping",
      label: "Đang giao",
      count: summary?.shipping ?? 0,
      icon: Truck,
      active: sectionMode === "orders" && statusFilter === "shipping",
      accent: "text-sky-700 bg-sky-50",
    },
    {
      key: "refund_pending",
      label: "Cần hoàn tiền",
      count: summary?.refund_pending ?? 0,
      icon: Wallet,
      active: sectionMode === "orders" && statusFilter === "refund_pending",
      accent: "text-rose-700 bg-rose-50",
    },
    {
      key: "return_pending",
      label: "Chờ nhận lại hàng",
      count: summary?.return_pending ?? 0,
      icon: RotateCcw,
      active: sectionMode === "orders" && statusFilter === "return_pending",
      accent: "text-orange-700 bg-orange-50",
    },
    {
      key: "issues",
      label: "Đối soát SePay",
      count: summary?.payment_issues ?? 0,
      icon: AlertTriangle,
      active: sectionMode === "issues",
      accent: "text-amber-700 bg-amber-50",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
            Quản lý đơn hàng
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Theo dõi xử lý đơn, xác nhận giao hàng và đối soát thanh toán SePay.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            loadCurrentList();
            loadSummary();
          }}
          disabled={isLoading}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B2A6F] hover:text-[#0B2A6F] disabled:opacity-50 transition-colors cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
          />
          Làm mới dữ liệu
        </button>
      </div>

      {/* Summary Counter Cards (server-side counts, click to filter) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => handleSelectSummaryCard(card.key)}
              className={`group rounded-xl border p-4 text-left transition-all cursor-pointer ${
                card.active
                  ? "border-[#0B2A6F] bg-white ring-2 ring-[#0B2A6F]/15 shadow-xs"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 group-hover:text-slate-900">
                  {card.label}
                </span>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.accent}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {summary ? card.count : "—"}
              </div>
            </button>
          );
        })}
      </div>

      {/* Action Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-1 hover:bg-black/5"
            aria-label="Đóng thông báo"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search & Status Filter Bar (Orders mode) */}
      {sectionMode === "orders" ? (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-1 max-w-md items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm theo mã đơn (STK...) hoặc SĐT..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B2A6F] focus:bg-white focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setAppliedSearch("");
                      setPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Xóa tìm kiếm"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#0B2A6F] px-4 py-2 text-xs font-bold text-white hover:bg-[#092259] transition-colors cursor-pointer"
              >
                Tìm
              </button>
            </form>

            <div className="text-xs font-medium text-slate-500 tabular-nums">
              Hiển thị <span className="font-bold text-slate-900">{orders.length}</span> /{" "}
              <span className="font-bold text-slate-900">{totalOrders}</span> đơn
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
            {ADMIN_STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0B2A6F] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Giao dịch bất thường ({issuesTotal})
          </div>
          <button
            type="button"
            onClick={() => {
              router.push("/admin/orders");
              setStatusFilter("all");
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0B2A6F] hover:text-[#0B2A6F] cursor-pointer"
          >
            Quay lại danh sách đơn
          </button>
        </div>
      )}

      {/* Main Content States: Loading / Error / Empty / Data */}
      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#0B2A6F]" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            Đang tải dữ liệu...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-white p-10 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-rose-600" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">
            Không thể tải dữ liệu
          </h2>
          <p className="mt-1 text-sm text-rose-700">{error}</p>
          <button
            type="button"
            onClick={loadCurrentList}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0B2A6F] px-4 py-2 text-xs font-bold text-white hover:bg-[#092259] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Thử lại
          </button>
        </div>
      ) : sectionMode === "orders" ? (
        orders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              Không có đơn hàng nào phù hợp với bộ lọc hiện tại.
            </p>
            {(statusFilter !== "all" || appliedSearch) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSearchInput("");
                  setAppliedSearch("");
                  setPage(1);
                }}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0B2A6F] hover:bg-slate-50 cursor-pointer"
              >
                Xem tất cả đơn hàng
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Mã đơn</th>
                      <th className="px-4 py-3">Khách hàng</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3">Thanh toán</th>
                      <th className="px-4 py-3 text-right">Tổng tiền</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {orders.map((order) => {
                      const meta = getOrderStatusMeta({
                        ...order,
                        sepay_qr: null,
                      } as unknown as OrderResponse);
                      const nextStep = getNextStepForOrder(order);
                      const canCancel =
                        order.order_status !== "cancelled" &&
                        order.order_status !== "delivered";
                      const isRowSubmitting =
                        submittingCode === order.order_code;

                      return (
                        <tr
                          key={order.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="px-4 py-3.5 align-top">
                            <Link
                              href={`/admin/orders/${order.order_code}`}
                              className="font-bold text-[#0B2A6F] hover:underline tabular-nums"
                            >
                              #{order.order_code}
                            </Link>
                            <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                              {formatDateTime(order.created_at)}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <div className="font-semibold text-slate-900">
                              {order.recipient_name}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                              {order.phone} · {order.items_count} SP
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <span
                              className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            {order.tracking_code && (
                              <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                                VĐ: {order.tracking_code}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <div className="text-xs font-bold uppercase text-slate-800">
                              {order.payment_method}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-600">
                              {getPaymentStatusLabel(order)}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-top text-right font-bold text-slate-900 tabular-nums">
                            {order.total_amount.toLocaleString("vi-VN")}₫
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <div className="flex items-center justify-end gap-2">
                              {nextStep && (
                                <button
                                  type="button"
                                  disabled={isRowSubmitting}
                                  onClick={() => {
                                    if (nextStep.kind === "direct_status") {
                                      handleDirectNextStep(
                                        order,
                                        nextStep.toStatus,
                                        nextStep.label
                                      );
                                    } else {
                                      setModalContext({
                                        kind: nextStep.modalKind,
                                        orderCode: order.order_code,
                                        recipientName: order.recipient_name,
                                        totalAmount: order.total_amount,
                                      });
                                    }
                                  }}
                                  className="inline-flex w-[136px] items-center justify-center gap-1.5 rounded-lg bg-[#0B2A6F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#092259] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  {isRowSubmitting && (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  )}
                                  {nextStep.label}
                                </button>
                              )}

                              {canCancel && (
                                <button
                                  type="button"
                                  disabled={isRowSubmitting}
                                  onClick={() =>
                                    setModalContext({
                                      kind: "cancel",
                                      orderCode: order.order_code,
                                      recipientName: order.recipient_name,
                                      totalAmount: order.total_amount,
                                      isShipping:
                                        order.order_status === "shipping" ||
                                        order.shipping_status === "shipping",
                                      isPaid: order.payment_status === "paid",
                                    })
                                  }
                                  className="inline-flex w-[52px] items-center justify-center rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Hủy
                                </button>
                              )}

                              <Link
                                href={`/admin/orders/${order.order_code}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0B2A6F] hover:text-[#0B2A6F] transition-colors"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Chi tiết
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {orders.map((order) => {
                const meta = getOrderStatusMeta({
                  ...order,
                  sepay_qr: null,
                } as unknown as OrderResponse);
                const nextStep = getNextStepForOrder(order);
                const canCancel =
                  order.order_status !== "cancelled" &&
                  order.order_status !== "delivered";
                const isRowSubmitting = submittingCode === order.order_code;

                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/admin/orders/${order.order_code}`}
                          className="text-sm font-extrabold text-[#0B2A6F] tabular-nums"
                        >
                          #{order.order_code}
                        </Link>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          {formatDateTime(order.created_at)}
                        </p>
                      </div>
                      <span
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-y border-slate-100 py-2.5 text-xs">
                      <div>
                        <p className="text-slate-500">Khách hàng</p>
                        <p className="font-semibold text-slate-900 truncate">
                          {order.recipient_name}
                        </p>
                        <p className="text-slate-600 tabular-nums">
                          {order.phone}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-slate-500">
                          {order.payment_method.toUpperCase()} ·{" "}
                          {getPaymentStatusLabel(order)}
                        </p>
                        <p className="mt-1 text-sm font-extrabold text-slate-900 tabular-nums">
                          {order.total_amount.toLocaleString("vi-VN")}₫
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {nextStep && (
                        <button
                          type="button"
                          disabled={isRowSubmitting}
                          onClick={() => {
                            if (nextStep.kind === "direct_status") {
                              handleDirectNextStep(
                                order,
                                nextStep.toStatus,
                                nextStep.label
                              );
                            } else {
                              setModalContext({
                                kind: nextStep.modalKind,
                                orderCode: order.order_code,
                                recipientName: order.recipient_name,
                                totalAmount: order.total_amount,
                              });
                            }
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B2A6F] px-3 py-2 text-xs font-bold text-white hover:bg-[#092259] disabled:opacity-50"
                        >
                          {isRowSubmitting && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          )}
                          {nextStep.label}
                        </button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          disabled={isRowSubmitting}
                          onClick={() =>
                            setModalContext({
                              kind: "cancel",
                              orderCode: order.order_code,
                              recipientName: order.recipient_name,
                              totalAmount: order.total_amount,
                              isShipping:
                                order.order_status === "shipping" ||
                                order.shipping_status === "shipping",
                              isPaid: order.payment_status === "paid",
                            })
                          }
                          className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        >
                          Hủy
                        </button>
                      )}
                      <Link
                        href={`/admin/orders/${order.order_code}`}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        Chi tiết
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-slate-500 tabular-nums">
                  Trang {page} / {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    Sau
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )
      ) : issues.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
          Không có giao dịch thiếu, thừa, trễ hay không khớp nào.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Loại đối soát</th>
                  <th className="px-4 py-3">Mã giao dịch</th>
                  <th className="px-4 py-3">Đơn hàng</th>
                  <th className="px-4 py-3">Thời gian</th>
                  <th className="px-4 py-3 text-right">Số tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {issues.map((p) => {
                  const badge = PAYMENT_ISSUE_LABELS[p.status] || {
                    label: p.status,
                    cls: "bg-slate-100 text-slate-700",
                  };
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700 tabular-nums">
                        {p.provider_tx_id || "—"}
                      </td>
                      <td className="px-4 py-3.5">
                        {p.order_code ? (
                          <Link
                            href={`/admin/orders/${p.order_code}`}
                            className="font-bold text-[#0B2A6F] hover:underline tabular-nums"
                          >
                            #{p.order_code}
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-500">
                            Không khớp đơn
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums">
                        {formatDateTime(p.created_at)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-slate-900 tabular-nums">
                        {p.amount.toLocaleString("vi-VN")}₫
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {issues.map((p) => {
              const badge = PAYMENT_ISSUE_LABELS[p.status] || {
                label: p.status,
                cls: "bg-slate-100 text-slate-700",
              };
              return (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                    <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                      {p.amount.toLocaleString("vi-VN")}₫
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 tabular-nums">
                    TX: {p.provider_tx_id || "—"} · {formatDateTime(p.created_at)}
                  </div>
                  {p.order_code && (
                    <Link
                      href={`/admin/orders/${p.order_code}`}
                      className="inline-block text-xs font-bold text-[#0B2A6F] hover:underline"
                    >
                      Xem đơn #{p.order_code}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          {issuesTotalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500 tabular-nums">
                Trang {issuesPage} / {issuesTotalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={issuesPage <= 1}
                  onClick={() => setIssuesPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Trước
                </button>
                <button
                  type="button"
                  disabled={issuesPage >= issuesTotalPages}
                  onClick={() =>
                    setIssuesPage((p) => Math.min(issuesTotalPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
                >
                  Sau
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal */}
      <AdminActionModal
        context={modalContext}
        isSubmitting={Boolean(submittingCode)}
        onClose={() => setModalContext(null)}
        onConfirm={handleModalConfirm}
      />
    </div>
  );
}
