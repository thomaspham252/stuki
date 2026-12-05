export interface ShippingConfig {
  freeship_threshold: number;
  default_shipping_fee: number;
  sepay_enabled?: boolean;
}

export interface CreateOrderPayload {
  recipient_name: string;
  phone: string;
  address_line: string;
  province_code: string;
  ward_code: string;
  note?: string;
  payment_method: "cod" | "sepay";
}

export interface OrderItemResponse {
  id: number;
  product_id: number | null;
  variant_id: number | null;
  product_slug?: string | null;
  product_name: string;
  sku: string;
  color_name: string;
  size: string;
  image: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface SepayQrInfo {
  bank_code: string;
  account_number: string;
  account_name: string;
  amount: number;
  transfer_content: string;
  qr_url: string;
}

export interface OrderResponse {
  id: number;
  order_code: string;
  payment_method: "cod" | "sepay" | string;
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
  created_at: string;
  updated_at: string;
  server_time?: string | null;

  items: OrderItemResponse[];
  sepay_qr: SepayQrInfo | null;
}

export interface GuestOrderLookupResult {
  order_code: string;
  payment_method: "cod" | "sepay" | string;
  order_status: string;
  payment_status: string;
  shipping_status?: string | null;
  tracking_code?: string | null;
  masked_phone: string;
  masked_address: string;
  subtotal: number;
  shipping_fee: number;
  discount_amount: number;
  total_amount: number;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItemResponse[];
}
