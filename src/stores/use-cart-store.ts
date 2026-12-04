import { create } from "zustand";
import { CartData, CartItem } from "@/types/cart";

export type { CartItem, CartData };

interface ApiErrorItem {
  field: string;
  code: string;
}

interface CartStore {
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  hasWarnings: boolean;
  isOpen: boolean;
  isLoading: boolean;
  pendingVariantId: number | null;
  error: string | null;
  hasFetched: boolean;

  openCart: () => void;
  closeCart: () => void;
  clearError: () => void;
  fetchCart: () => Promise<void>;
  addItem: (
    variantId: number,
    quantity?: number
  ) => Promise<{ success: boolean; error?: string }>;
  updateQuantity: (
    variantId: number,
    quantity: number
  ) => Promise<{ success: boolean; error?: string }>;
  removeItem: (
    variantId: number
  ) => Promise<{ success: boolean; error?: string }>;
}

const CART_ERROR_MESSAGES: Record<string, string> = {
  INSUFFICIENT_STOCK: "Số lượng yêu cầu vượt quá tồn kho hiện có trong kho.",
  PRODUCT_UNAVAILABLE: "Sản phẩm này hiện đã ngừng bán.",
  VARIANT_NOT_FOUND: "Không tìm thấy biến thể sản phẩm.",
  CART_NOT_FOUND: "Không tìm thấy giỏ hàng hiện tại.",
  CART_ITEM_NOT_FOUND: "Sản phẩm không còn trong giỏ hàng.",
};

async function parseErrorResponse(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { errors?: ApiErrorItem[] };
    const code = data?.errors?.[0]?.code;
    if (code && CART_ERROR_MESSAGES[code]) {
      return CART_ERROR_MESSAGES[code];
    }
  } catch {
    // Ignore JSON parse errors
  }
  return "Không thể cập nhật giỏ hàng. Vui lòng thử lại.";
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  totalQuantity: 0,
  subtotal: 0,
  hasWarnings: false,
  isOpen: false,
  isLoading: false,
  pendingVariantId: null,
  error: null,
  hasFetched: false,

  openCart: () => {
    set({ isOpen: true });
    if (!get().hasFetched) {
      void get().fetchCart();
    }
  },

  closeCart: () => set({ isOpen: false, error: null }),

  clearError: () => set({ error: null }),

  fetchCart: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/cart", {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (!res.ok) {
        const msg = await parseErrorResponse(res);
        set({ isLoading: false, error: msg, hasFetched: true });
        return;
      }

      const data = (await res.json()) as CartData;
      set({
        items: data.items || [],
        totalQuantity: data.total_quantity ?? 0,
        subtotal: data.subtotal ?? 0,
        hasWarnings: Boolean(data.has_warnings),
        isLoading: false,
        error: null,
        hasFetched: true,
      });
    } catch {
      set({
        isLoading: false,
        error: "Không thể kết nối đến máy chủ giỏ hàng.",
        hasFetched: true,
      });
    }
  },

  addItem: async (variantId, quantity = 1) => {
    if (get().pendingVariantId !== null) {
      return { success: false, error: "Đang xử lý yêu cầu trước đó..." };
    }

    set({ pendingVariantId: variantId, error: null });
    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ variant_id: variantId, quantity }),
      });

      if (!res.ok) {
        const msg = await parseErrorResponse(res);
        set({ pendingVariantId: null, error: msg });
        return { success: false, error: msg };
      }

      const data = (await res.json()) as CartData;
      set({
        items: data.items || [],
        totalQuantity: data.total_quantity ?? 0,
        subtotal: data.subtotal ?? 0,
        hasWarnings: Boolean(data.has_warnings),
        pendingVariantId: null,
        isOpen: true,
        error: null,
        hasFetched: true,
      });
      return { success: true };
    } catch {
      const msg = "Không thể kết nối đến máy chủ giỏ hàng.";
      set({ pendingVariantId: null, error: msg });
      return { success: false, error: msg };
    }
  },

  updateQuantity: async (variantId, quantity) => {
    if (quantity < 1) {
      return get().removeItem(variantId);
    }
    if (get().pendingVariantId !== null) {
      return { success: false, error: "Đang xử lý yêu cầu trước đó..." };
    }

    set({ pendingVariantId: variantId, error: null });
    try {
      const res = await fetch(`/api/cart/items/${variantId}`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ quantity }),
      });

      if (!res.ok) {
        const msg = await parseErrorResponse(res);
        set({ pendingVariantId: null, error: msg });
        return { success: false, error: msg };
      }

      const data = (await res.json()) as CartData;
      set({
        items: data.items || [],
        totalQuantity: data.total_quantity ?? 0,
        subtotal: data.subtotal ?? 0,
        hasWarnings: Boolean(data.has_warnings),
        pendingVariantId: null,
        error: null,
        hasFetched: true,
      });
      return { success: true };
    } catch {
      const msg = "Không thể kết nối đến máy chủ giỏ hàng.";
      set({ pendingVariantId: null, error: msg });
      return { success: false, error: msg };
    }
  },

  removeItem: async (variantId) => {
    if (get().pendingVariantId !== null) {
      return { success: false, error: "Đang xử lý yêu cầu trước đó..." };
    }

    set({ pendingVariantId: variantId, error: null });
    try {
      const res = await fetch(`/api/cart/items/${variantId}`, {
        method: "DELETE",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        const msg = await parseErrorResponse(res);
        set({ pendingVariantId: null, error: msg });
        return { success: false, error: msg };
      }

      const data = (await res.json()) as CartData;
      set({
        items: data.items || [],
        totalQuantity: data.total_quantity ?? 0,
        subtotal: data.subtotal ?? 0,
        hasWarnings: Boolean(data.has_warnings),
        pendingVariantId: null,
        error: null,
        hasFetched: true,
      });
      return { success: true };
    } catch {
      const msg = "Không thể kết nối đến máy chủ giỏ hàng.";
      set({ pendingVariantId: null, error: msg });
      return { success: false, error: msg };
    }
  },
}));
