import {
  CreateOrderPayload,
  GuestOrderLookupResult,
  OrderResponse,
  ShippingConfig,
} from "@/types/order";

const ERROR_CODE_MESSAGES: Record<string, string> = {
  EMPTY_CART: "Giỏ hàng của bạn đang trống.",
  PRODUCT_UNAVAILABLE: "Có sản phẩm trong giỏ hàng đã ngừng kinh doanh.",
  INSUFFICIENT_STOCK: "Số lượng sản phẩm trong kho không đủ. Vui lòng kiểm tra lại giỏ hàng.",
  INVALID_PROVINCE: "Tỉnh/Thành phố không hợp lệ.",
  INVALID_WARD: "Phường/Xã không thuộc Tỉnh/Thành phố đã chọn.",
  CSRF_ORIGIN_MISMATCH: "Phiên truy cập không hợp lệ. Vui lòng tải lại trang.",
  PAYMENT_METHOD_UNAVAILABLE: "Phương thức thanh toán hiện không khả dụng.",
  ORDER_CANNOT_BE_CANCELLED: "Đơn hàng không thể hủy ở trạng thái hiện tại.",
  ORDER_NOT_FOUND: "Không tìm thấy đơn hàng.",
  ORDER_LOOKUP_NOT_FOUND:
    "Không tìm thấy đơn hàng khớp với mã đơn và số điện thoại đã nhập.",
  RATE_LIMITED:
    "Bạn đã tra cứu quá nhiều lần. Vui lòng thử lại sau ít phút.",
};

function extractApiErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const obj = data as {
      errors?: Array<{ code?: string; field?: string; message?: string }>;
      detail?: string;
    };
    if (Array.isArray(obj.errors) && obj.errors.length > 0) {
      const first = obj.errors[0];
      if (first.code && ERROR_CODE_MESSAGES[first.code]) {
        return ERROR_CODE_MESSAGES[first.code];
      }
      if (first.message) {
        return first.message;
      }
      if (first.code) {
        return `Lỗi đặt hàng (${first.code})`;
      }
    }
    if (typeof obj.detail === "string" && obj.detail.trim()) {
      return obj.detail;
    }
  }
  return fallback;
}

export async function fetchShippingConfig(): Promise<ShippingConfig> {
  const res = await fetch("/api/orders/shipping-config", {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Không thể tải cấu hình phí vận chuyển.");
  }
  return (await res.json()) as ShippingConfig;
}

export async function createOrder(
  payload: CreateOrderPayload,
  idempotencyKey: string
): Promise<OrderResponse> {
  const res = await fetch("/api/orders", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(data, "Không thể tạo đơn hàng. Vui lòng thử lại."));
  }
  return data as OrderResponse;
}

export async function fetchOrders(): Promise<OrderResponse[]> {
  const res = await fetch("/api/orders", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Không thể tải danh sách đơn hàng.");
  }
  return (await res.json()) as OrderResponse[];
}

export async function fetchOrderByCode(orderCode: string): Promise<OrderResponse> {
  const res = await fetch(`/api/orders/${encodeURIComponent(orderCode)}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Không tìm thấy đơn hàng.");
  }
  return (await res.json()) as OrderResponse;
}

export async function cancelOrder(orderCode: string): Promise<OrderResponse> {
  const res = await fetch(`/api/orders/${encodeURIComponent(orderCode)}/cancel`, {
    method: "POST",
    credentials: "include",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(data, "Không thể hủy đơn hàng. Vui lòng thử lại."));
  }
  return data as OrderResponse;
}

export async function lookupGuestOrder(payload: {
  order_code: string;
  phone: string;
}): Promise<GuestOrderLookupResult> {
  const res = await fetch("/api/orders/lookup", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      extractApiErrorMessage(
        data,
        "Không tìm thấy đơn hàng khớp với mã đơn và số điện thoại đã nhập."
      )
    );
  }
  return data as GuestOrderLookupResult;
}
