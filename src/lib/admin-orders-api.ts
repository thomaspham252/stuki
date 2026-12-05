import {
  AdminOrderDetail,
  AdminOrderListResponse,
  AdminOrderSummaryCounts,
  AdminPaymentIssueListResponse,
} from "@/types/admin-order";

const ADMIN_ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: "Vui lòng đăng nhập bằng tài khoản quản trị.",
  FORBIDDEN: "Bạn không có quyền quản trị để thực hiện thao tác này.",
  ORDER_NOT_FOUND: "Không tìm thấy đơn hàng.",
  INVALID_STATUS_TRANSITION: "Không thể chuyển sang trạng thái này theo thứ tự quy định.",
  SEPAY_NOT_PAID: "Đơn SePay chưa thanh toán nên không thể xác nhận hoặc giao hàng.",
  ORDER_CANNOT_BE_CANCELLED: "Đơn hàng không thể hủy ở trạng thái hiện tại.",
  ORDER_NOT_REFUND_PENDING: "Đơn hàng không ở trạng thái cần hoàn tiền.",
  ORDER_NOT_CANCELLED_WHILE_SHIPPING:
    "Chỉ đơn bị hủy trong lúc đang giao mới có thể xác nhận nhận lại hàng để hoàn kho.",
  ALREADY_RESTOCKED: "Đơn hàng này đã được hoàn kho trước đó.",
};

function parseAdminError(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const obj = data as {
      errors?: Array<{ code?: string; message?: string }>;
      detail?: string;
    };
    if (Array.isArray(obj.errors) && obj.errors.length > 0) {
      const code = obj.errors[0].code;
      if (code && ADMIN_ERROR_MESSAGES[code]) {
        return ADMIN_ERROR_MESSAGES[code];
      }
      if (obj.errors[0].message) return obj.errors[0].message;
    }
    if (typeof obj.detail === "string" && obj.detail.trim()) {
      return obj.detail;
    }
  }
  return fallback;
}

export async function fetchAdminOrderSummary(): Promise<AdminOrderSummaryCounts> {
  const res = await fetch("/api/admin/orders/summary", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(parseAdminError(data, "Không thể tải số liệu tổng hợp đơn hàng."));
  }
  return data as AdminOrderSummaryCounts;
}

export async function fetchAdminOrders(params: {
  q?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<AdminOrderListResponse> {
  const qs = new URLSearchParams();
  if (params.q?.trim()) qs.set("q", params.q.trim());
  if (params.status) qs.set("status", params.status);
  qs.set("page", String(params.page || 1));
  qs.set("page_size", String(params.pageSize || 15));

  const res = await fetch(`/api/admin/orders?${qs.toString()}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(parseAdminError(data, "Không thể tải danh sách đơn hàng."));
  }
  return data as AdminOrderListResponse;
}

export async function fetchAdminPaymentIssues(
  page = 1,
  pageSize = 20
): Promise<AdminPaymentIssueListResponse> {
  const res = await fetch(
    `/api/admin/orders/payment-issues?page=${page}&page_size=${pageSize}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(parseAdminError(data, "Không thể tải danh sách giao dịch bất thường."));
  }
  return data as AdminPaymentIssueListResponse;
}

export async function fetchAdminOrderDetail(orderCode: string): Promise<AdminOrderDetail> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderCode)}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(parseAdminError(data, "Không tìm thấy đơn hàng."));
  }
  return data as AdminOrderDetail;
}

export async function updateAdminOrderStatus(
  orderCode: string,
  payload: {
    to_status: "confirmed" | "shipping" | "delivered";
    tracking_code?: string;
    shipping_provider?: string;
    note?: string;
  }
): Promise<AdminOrderDetail> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderCode)}/status`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(parseAdminError(data, "Không thể cập nhật trạng thái đơn hàng."));
  }
  return data as AdminOrderDetail;
}

export async function cancelAdminOrder(
  orderCode: string,
  note?: string
): Promise<AdminOrderDetail> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderCode)}/cancel`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note: note || null }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(parseAdminError(data, "Không thể hủy đơn hàng."));
  }
  return data as AdminOrderDetail;
}

export async function markAdminOrderRefunded(
  orderCode: string,
  note?: string
): Promise<AdminOrderDetail> {
  const res = await fetch(
    `/api/admin/orders/${encodeURIComponent(orderCode)}/mark-refunded`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: note || null }),
    }
  );
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(parseAdminError(data, "Không thể xác nhận hoàn tiền."));
  }
  return data as AdminOrderDetail;
}

export async function returnAdminOrderStock(
  orderCode: string,
  note?: string
): Promise<AdminOrderDetail> {
  const res = await fetch(
    `/api/admin/orders/${encodeURIComponent(orderCode)}/return-stock`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: note || null }),
    }
  );
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(parseAdminError(data, "Không thể xác nhận nhận lại hàng."));
  }
  return data as AdminOrderDetail;
}
