export interface CartItem {
  id: number;
  variant_id: number;
  product_id: number;
  product_slug: string;
  product_name: string;
  sku: string;
  color_name: string;
  color_hex?: string | null;
  size: string;
  image?: string | null;
  unit_price: number;
  original_price?: number | null;
  quantity: number;
  stock: number;
  line_total: number;
  is_available: boolean;
  warning?: string | null;
}

export interface CartData {
  id: string | null;
  items: CartItem[];
  total_quantity: number;
  subtotal: number;
  has_warnings: boolean;
}
