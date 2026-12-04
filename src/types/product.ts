export interface ProductVariantItem {
  id: number;
  colorId?: number;
  colorName: string;
  size: string;
  sku: string;
  stock: number;
  inStock: boolean;
  priceOverride?: number | null;
}

export interface ProductItem {
  id: string;
  name: string;
  category: string;
  price: number;
  basePrice?: number;
  maxPrice?: number;
  originalPrice?: number;
  discountPercent?: number;
  image: string;
  hoverImage: string;
  badge?: "SALE" | "HÀNG MỚI" | "HOT";
  promoBanner?: string | null;
  colors: { name: string; hex: string; image?: string }[];
  sizes: string[];
  variants?: ProductVariantItem[];
  images?: string[];
}

export const DEFAULT_PROMO_BANNER = "/images/card-promo-banner.svg";

export interface ProductDetailType {
  id: string;
  sku: string;
  name: string;
  category: string;
  categorySlug: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  status: "Còn hàng" | "Hết hàng";
  vouchers: {
    code: string;
    label: string;
    description: string;
    discountAmount: number;
  }[];
  colors: {
    name: string;
    hex: string;
    thumbnail: string;
    gallery: string[];
  }[];
  sizes: string[];
  variants?: ProductVariantItem[];
  benefits: {
    id: string;
    icon: string;
    text: string;
    highlight?: string;
  }[];
  description?: string;
  collectionName: string;
  collectionTitle: string;
  collectionDescription: string[];
  productSummaryBullets: string[];
  overview: {
    modelImage: string;
    badges: {
      icon: "activity" | "layers" | "thermometer";
      label: string;
    }[];
    specs: {
      label: string;
      value: string;
    }[];
  };
  features: {
    title: string;
    description: string;
    image: string;
  }[];
  material: {
    title: string;
    description: string;
    points: {
      icon: "sparkles" | "layers" | "thermometer" | "feather";
      label: string;
    }[];
  };
  fitApplication: {
    modelImage: string;
    fitTitle: string;
    fitDescription: string;
    applicationTitle: string;
    applicationDescription: string;
  };
}

export const DEFAULT_PRODUCT_VOUCHERS = [
  { code: "VOUCHER20K", label: "VOUCHER 20K", description: "Giảm 20K đơn từ 399K", discountAmount: 20000 },
  { code: "VOUCHER30K", label: "VOUCHER 30K", description: "Giảm 30K đơn từ 599K", discountAmount: 30000 },
  { code: "VOUCHER50K", label: "VOUCHER 50K", description: "Giảm 50K đơn từ 899K", discountAmount: 50000 },
  { code: "VOUCHER100K", label: "VOUCHER 100K", description: "Giảm 100K đơn từ 1.499K", discountAmount: 100000 },
];

export const DEFAULT_PRODUCT_BENEFITS = [
  {
    id: "b-1",
    icon: "Truck",
    text: "Miễn phí vận chuyển toàn quốc cho đơn từ 399.000đ",
    highlight: "Giao nhanh 24h",
  },
  {
    id: "b-2",
    icon: "RotateCcw",
    text: "Đổi trả tận nhà miễn phí trong vòng 30 ngày nếu không vừa",
    highlight: "Đổi size tận nơi",
  },
  {
    id: "b-3",
    icon: "ShieldCheck",
    text: "Bảo hành 12 tháng form dáng & chỉ may chính hãng STUKI",
    highlight: "Bảo hành 12 tháng",
  },
];
