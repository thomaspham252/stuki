import {
  ProductItem,
  ProductDetailType,
  DEFAULT_PRODUCT_VOUCHERS,
  DEFAULT_PRODUCT_BENEFITS,
} from "@/types/product";

const API_BASE_URL =
  typeof window === "undefined"
    ? (
        process.env.BACKEND_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        "http://127.0.0.1:8000"
      ).replace(/\/+$/, "")
    : "";

interface BackendColorImage {
  id: number;
  url: string;
  sort_order: number;
}

interface BackendVariantSize {
  variant_id: number;
  size: string;
  sku: string;
  stock: number;
  in_stock: boolean;
  price_override?: number | null;
}

interface BackendColorItem {
  id: number;
  name: string;
  hex_code?: string | null;
  thumbnail?: string | null;
  sort_order: number;
  images: BackendColorImage[];
  sizes: BackendVariantSize[];
}

interface BackendFeatureItem {
  id: number;
  group_type: string;
  title: string;
  icon?: string | null;
  sort_order: number;
}

interface BackendAttributeItem {
  id: number;
  attr_key: string;
  attr_value: string;
  sort_order: number;
}

interface BackendProductDetailResponse {
  id: number;
  sku: string;
  slug: string;
  name: string;
  base_price: number;
  sale_price?: number | null;
  status: string;
  sold_count: number;
  discount_percent: number;
  is_new: boolean;
  is_sale: boolean;
  in_stock: boolean;
  category: {
    id: number;
    name: string;
    slug: string;
  };
  breadcrumb: Array<{ id: number; name: string; slug: string }>;
  detail?: {
    description?: string | null;
    overview_image?: string | null;
    fabric_title?: string | null;
    fabric_desc?: string | null;
    size_guide_url?: string | null;
  } | null;
  attributes: BackendAttributeItem[];
  features: {
    highlight?: BackendFeatureItem[];
    fabric?: BackendFeatureItem[];
  };
  colors: BackendColorItem[];
  common_images: BackendColorImage[];
}

interface BackendProductCard {
  id: number;
  sku: string;
  name: string;
  slug: string;
  base_price: number;
  sale_price?: number | null;
  discount_percent: number;
  is_new: boolean;
  is_sale: boolean;
  in_stock: boolean;
  cover_image?: string | null;
  colors: Array<{
    id: number;
    name: string;
    hex_code?: string | null;
    thumbnail?: string | null;
  }>;
  variants?: Array<{
    id: number;
    color_id: number;
    color_name: string;
    size: string;
    sku: string;
    stock: number;
    in_stock: boolean;
    price_override?: number | null;
  }>;
}

function mapBackendCardToProductItem(c: BackendProductCard): ProductItem {
  const variants = (c.variants || []).map((v) => ({
    id: v.id,
    colorId: v.color_id,
    colorName: v.color_name,
    size: v.size,
    sku: v.sku,
    stock: v.stock,
    inStock: v.in_stock,
    priceOverride: v.price_override !== undefined ? v.price_override : null,
  }));

  const distinctSizes = Array.from(new Set(variants.map((v) => v.size)));

  return {
    id: c.slug || c.sku,
    name: c.name,
    category: "",
    price: c.sale_price !== null && c.sale_price !== undefined ? c.sale_price : c.base_price,
    basePrice: c.base_price,
    originalPrice: c.sale_price !== null && c.sale_price !== undefined ? c.base_price : undefined,
    discountPercent: c.discount_percent,
    image: c.cover_image || c.colors[0]?.thumbnail || "",
    hoverImage: c.colors[0]?.thumbnail || c.cover_image || "",
    badge: c.is_sale ? "SALE" : c.is_new ? "HÀNG MỚI" : undefined,
    colors: (c.colors || []).map((col) => ({
      name: col.name,
      hex: col.hex_code || "#111111",
      image: col.thumbnail || undefined,
    })),
    sizes: distinctSizes,
    variants,
  };
}

/**
 * Fetch product detail from FastAPI Backend.
 * Returns ProductDetailType if found, or null if not found/error.
 */
export async function getProductDetail(idOrSlug: string): Promise<ProductDetailType | null> {
  try {
    const encoded = encodeURIComponent(idOrSlug);
    const res = await fetch(`${API_BASE_URL}/api/v1/products/${encoded}`, {
      next: { revalidate: 60 },
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const data: BackendProductDetailResponse = await res.json();

      // Transform backend colors & galleries
      const colors = data.colors.map((c) => ({
        name: c.name,
        hex: c.hex_code || "#111111",
        thumbnail: c.thumbnail || c.images[0]?.url || data.common_images[0]?.url || "",
        gallery: (c.images.length > 0
          ? c.images.map((img) => img.url)
          : data.common_images.map((img) => img.url)
        ).filter(Boolean),
      }));

      // Extract distinct sizes and flat variants
      const variants = data.colors.flatMap((c) =>
        (c.sizes || []).map((s) => ({
          id: s.variant_id,
          colorId: c.id,
          colorName: c.name,
          size: s.size,
          sku: s.sku,
          stock: s.stock,
          inStock: s.in_stock,
          priceOverride: s.price_override !== undefined ? s.price_override : null,
        }))
      );
      const allSizes = Array.from(new Set(variants.map((v) => v.size)));
      const sizes = allSizes;

      // Map overview specs and badges
      const overviewBadges = (data.features.highlight || []).map((f) => ({
        icon: (f.icon || "layers") as "activity" | "layers" | "thermometer",
        label: f.title,
      }));

      const specs = (data.attributes || []).map((a) => ({
        label: a.attr_key.endsWith(":") ? a.attr_key : `${a.attr_key}:`,
        value: a.attr_value,
      }));

      // Map fabric points
      const fabricPoints = (data.features.fabric || []).map((f) => ({
        icon: (f.icon || "feather") as "sparkles" | "layers" | "thermometer" | "feather",
        label: f.title,
      }));

      const defaultModelImage = colors[0]?.gallery[0] || colors[0]?.thumbnail || "";

      return {
        id: data.slug,
        sku: data.sku,
        name: data.name,
        category: data.category.name,
        categorySlug: data.category.slug,
        price: data.sale_price !== null && data.sale_price !== undefined ? data.sale_price : data.base_price,
        originalPrice: data.sale_price ? data.base_price : undefined,
        discountPercent: data.discount_percent,
        status: data.in_stock ? "Còn hàng" : "Hết hàng",
        description: data.detail?.description || undefined,
        vouchers: DEFAULT_PRODUCT_VOUCHERS,
        colors,
        sizes,
        variants,
        benefits: DEFAULT_PRODUCT_BENEFITS,
        collectionName: "STUKI ESSENTIALS",
        collectionTitle: data.name,
        collectionDescription: [
          `Thiết kế phong cách thời trang nam cao cấp từ thương hiệu STUKI. Từng đường kim mũi chỉ được hoàn thiện tinh xảo.`,
        ],
        productSummaryBullets: [
          `Chất liệu cao cấp, thoáng mát và bền bỉ`,
          `Form dáng chuẩn người Việt, tôn nét nam tính`,
          `Dễ dàng phối đồ cho cả đi làm và đi chơi`,
        ],
        overview: {
          modelImage: data.detail?.overview_image || defaultModelImage,
          badges: overviewBadges.length > 0 ? overviewBadges : [
            { icon: "activity", label: "NĂNG ĐỘNG" },
            { icon: "layers", label: "DỄ LAYER" },
            { icon: "thermometer", label: "THOẢI MÁI" },
          ],
          specs: specs.length > 0 ? specs : [
            { label: "Chất liệu:", value: "Cotton / Poly cao cấp" },
            { label: "Kiểu dáng:", value: "Regular Fit" },
            { label: "Phù hợp:", value: "Đi làm, dạo phố, du lịch" },
          ],
        },
        features: [
          {
            title: "FORM DÁNG CHUẨN",
            description: "Thiết kế hiện đại, tỉ mỉ từng chi tiết giúp người mặc tự tin trong mọi hoàn cảnh.",
            image: defaultModelImage,
          },
        ],
        material: {
          title: data.detail?.fabric_title || "CHẤT LIỆU CAO CẤP",
          description: data.detail?.fabric_desc || "Sợi vải dệt kỹ thuật cao, mềm mịn và bền màu sau nhiều lần giặt.",
          points: fabricPoints.length > 0 ? fabricPoints : [
            { icon: "sparkles", label: "Mềm mại" },
            { icon: "layers", label: "Dày vừa" },
            { icon: "feather", label: "Dễ chịu" },
          ],
        },
        fitApplication: {
          modelImage: defaultModelImage,
          fitTitle: "FORM DÁNG HIỆN ĐẠI",
          fitDescription: "Thiết kế vừa vặn, tạo cảm giác thoải mái khi cử động suốt cả ngày.",
          applicationTitle: "ỨNG DỤNG ĐA NĂNG",
          applicationDescription: "Dễ dàng kết hợp với nhiều trang phục khác nhau trong tủ đồ.",
        },
      };
    }
  } catch (error) {
    console.error(`[products-api] Error fetching product detail for: ${idOrSlug}`, error);
  }

  return null;
}

/**
 * Fetch best seller products from FastAPI Backend.
 * Returns empty array if backend is unavailable.
 */
export async function getBestsellers(
  limit = 8,
  options?: { noStore?: boolean }
): Promise<ProductItem[]> {
  try {
    const fetchOpts: RequestInit & { next?: { revalidate: number } } = options?.noStore
      ? { cache: "no-store", headers: { Accept: "application/json" } }
      : { next: { revalidate: 60 }, headers: { Accept: "application/json" } };

    const res = await fetch(`${API_BASE_URL}/api/v1/products/bestsellers?limit=${limit}`, fetchOpts);

    if (res.ok) {
      const cards: BackendProductCard[] = await res.json();
      if (Array.isArray(cards)) {
        return cards.map(mapBackendCardToProductItem);
      }
    }
  } catch (error) {
    console.error("[products-api] Error fetching bestsellers:", error);
  }

  return [];
}

/**
 * Fetch products by category slug with pagination from FastAPI Backend.
 * Returns empty array if backend is unavailable.
 */
export async function getProductsByCategory(
  categorySlug?: string,
  limit = 8,
  options?: { noStore?: boolean }
): Promise<ProductItem[]> {
  try {
    const query = new URLSearchParams({ page_size: String(limit) });
    if (categorySlug) {
      query.set("category", categorySlug);
    }

    const fetchOpts: RequestInit & { next?: { revalidate: number } } = options?.noStore
      ? { cache: "no-store", headers: { Accept: "application/json" } }
      : { next: { revalidate: 60 }, headers: { Accept: "application/json" } };

    const res = await fetch(`${API_BASE_URL}/api/v1/products?${query.toString()}`, fetchOpts);

    if (res.ok) {
      const data: { items: BackendProductCard[] } = await res.json();
      if (Array.isArray(data.items)) {
        return data.items.map(mapBackendCardToProductItem);
      }
    }
  } catch (error) {
    console.error(`[products-api] Error fetching products for category: ${categorySlug}`, error);
  }

  return [];
}

export interface ProductsCatalogResult {
  items: ProductItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Fetch paginated products catalog with category and sorting from FastAPI Backend.
 */
export async function getProductsCatalog(params?: {
  category?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}): Promise<ProductsCatalogResult> {
  const page = params?.page || 1;
  const pageSize = params?.pageSize || 20;
  const sort = params?.sort || "newest";
  const category = params?.category;

  try {
    const query = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
      sort,
    });
    if (category && category !== "all") {
      query.set("category", category);
    }

    const res = await fetch(`${API_BASE_URL}/api/v1/products?${query.toString()}`, {
      next: { revalidate: 30 },
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const data: {
        items: BackendProductCard[];
        total: number;
        page: number;
        page_size: number;
        total_pages: number;
      } = await res.json();

      return {
        items: (data.items || []).map(mapBackendCardToProductItem),
        total: data.total,
        page: data.page,
        pageSize: data.page_size,
        totalPages: data.total_pages,
      };
    }
  } catch (error) {
    console.error("[products-api] Error fetching products catalog:", error);
  }

  return {
    items: [],
    total: 0,
    page,
    pageSize,
    totalPages: 1,
  };
}
