import { OrderItemResponse } from "./order";

export interface PaymentRecordResponse {
  id: number;
  order_id: number | null;
  order_code: string | null;
  provider: string;
  amount: number;
  status: string;
  provider_tx_id: string | null;
  raw_payload: string | null;
  created_at: string;
  paid_at: string | null;
}

export interface OrderStatusLogResponse {
  id: number;
  from_status: string | null;
  to_status: string;
  actor_type: string;
  changed_by_user_id: number | null;
  actor_name: string | null;
  note: string | null;
  created_at: string;
}

export interface AdminOrderSummary {
  id: number;
  order_code: string;
  user_id: number | null;
  payment_method: string;
  order_status: string;
  payment_status: string;
  shipping_status: string | null;
  tracking_code: string | null;

  recipient_name: string;
  phone: string;
  province_name: string;
  ward_name: string;

  subtotal: number;
  shipping_fee: number;
  discount_amount: number;
  total_amount: number;

  items_count: number;
  first_item_name: string | null;
  first_item_image: string | null;

  payment_expires_at: string | null;
  paid_at: string | null;
  restocked_at: string | null;
  can_return_stock?: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminOrderSummaryCounts {
  all: number;
  awaiting_payment: number;
  processing: number;
  shipping: number;
  delivered: number;
  cancelled: number;
  refund_pending: number;
  return_pending: number;
  payment_issues: number;
}

export interface AdminOrderListResponse {
  items: AdminOrderSummary[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AdminOrderDetail {
  id: number;
  order_code: string;
  user_id: number | null;
  payment_method: string;
  order_status: string;
  payment_status: string;
  shipping_status: string | null;
  shipping_provider: string | null;
  tracking_code: string | null;

  recipient_name: string;
  phone: string;
  address_line: string;
  province_code: string;
  province_name: string;
  ward_code: string;
  ward_name: string;
  note: string | null;

  subtotal: number;
  shipping_fee: number;
  discount_amount: number;
  total_amount: number;

  payment_expires_at: string | null;
  paid_at: string | null;
  restocked_at: string | null;
  can_return_stock?: boolean;
  created_at: string;
  updated_at: string;

  items: OrderItemResponse[];
  payments: PaymentRecordResponse[];
  status_logs: OrderStatusLogResponse[];
}

export interface AdminPaymentIssueListResponse {
  items: PaymentRecordResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
