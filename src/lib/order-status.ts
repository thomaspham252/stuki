import { OrderResponse } from "@/types/order";

export type OrderFilterTab =
  | "all"
  | "awaiting_payment"
  | "processing"
  | "shipping"
  | "delivered"
  | "cancelled";

export const ORDER_FILTER_TABS: Array<{ key: OrderFilterTab; label: string }> = [
  { key: "all", label: "Tất cả" },
  { key: "awaiting_payment", label: "Chờ thanh toán" },
  { key: "processing", label: "Đang xử lý" },
  { key: "shipping", label: "Đang giao" },
  { key: "delivered", label: "Hoàn thành" },
  { key: "cancelled", label: "Đã hủy" },
];

export function getOrderTab(order: OrderResponse): Exclude<OrderFilterTab, "all"> {
  if (order.order_status === "cancelled") {
    return "cancelled";
  }
  if (order.order_status === "delivered" || order.shipping_status === "delivered") {
    return "delivered";
  }
  if (order.order_status === "shipping" || order.shipping_status === "shipping") {
    return "shipping";
  }
  if (
    order.order_status === "pending" &&
    order.payment_method === "sepay" &&
    order.payment_status === "unpaid"
  ) {
    return "awaiting_payment";
  }
  return "processing";
}

export interface OrderStatusMeta {
  tab: Exclude<OrderFilterTab, "all">;
  label: string;
  badgeClass: string;
}

export function getOrderStatusMeta(order: OrderResponse): OrderStatusMeta {
  const tab = getOrderTab(order);

  if (tab === "cancelled") {
    if (order.payment_status === "refund_pending") {
      return {
        tab,
        label: "Cần hoàn tiền",
        badgeClass: "bg-amber-50 text-amber-800 border border-amber-200/80",
      };
    }
    if (order.payment_status === "refunded") {
      return {
        tab,
        label: "Đã hoàn tiền",
        badgeClass: "bg-slate-100 text-slate-700 border border-slate-200",
      };
    }
    return {
      tab,
      label: order.payment_status === "expired" ? "Hết hạn thanh toán" : "Đã hủy",
      badgeClass: "bg-rose-50 text-rose-700 border border-rose-200/70",
    };
  }
  if (tab === "delivered") {
    return {
      tab,
      label: "Hoàn thành",
      badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-200/70",
    };
  }
  if (tab === "shipping") {
    return {
      tab,
      label: "Đang giao hàng",
      badgeClass: "bg-amber-50 text-amber-700 border border-amber-200/70",
    };
  }
  if (tab === "awaiting_payment") {
    return {
      tab,
      label: "Chờ thanh toán",
      badgeClass: "bg-blue-50 text-[#1E4FD8] border border-blue-200/70",
    };
  }
  if (order.order_status === "confirmed" || order.payment_status === "paid") {
    return {
      tab,
      label: "Đã xác nhận",
      badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-200/70",
    };
  }
  return {
    tab,
    label: "Chờ xác nhận",
    badgeClass: "bg-amber-50 text-amber-700 border border-amber-200/70",
  };
}

export function getPaymentStatusLabel(order: Pick<OrderResponse, "payment_status" | "payment_method">): string {
  if (order.payment_status === "paid") return "Đã thanh toán";
  if (order.payment_status === "refund_pending") return "Cần hoàn tiền";
  if (order.payment_status === "refunded") return "Đã hoàn tiền";
  if (order.payment_status === "expired") return "Quá hạn thanh toán";
  return order.payment_method === "sepay" ? "Chờ chuyển khoản" : "Thanh toán khi nhận hàng";
}

export function canCancelOrder(order: OrderResponse): boolean {
  return (
    order.payment_status === "unpaid" &&
    order.order_status === "pending" &&
    (!order.shipping_status || order.shipping_status === "pending")
  );
}

export function canPaySepayOrder(order: OrderResponse): boolean {
  return (
    order.payment_method === "sepay" &&
    order.payment_status === "unpaid" &&
    order.order_status === "pending"
  );
}
