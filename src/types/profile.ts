export interface UserProfileData {
  name: string;
  phone: string;
  email: string;
  birthday?: string;
  gender?: "Nam" | "Nữ" | "Khác" | string;
  avatar: string;
  memberId: string;
  tier: string;
  tierCode: "silver" | "gold" | "diamond";
  points: number;
  pointsValue: number;
  currentSpend: number;
  nextTierSpend: number;
  remainingSpend: number;
  nextTierName: string;
  nextTierDiscount: string;
}

export interface ProfileOrder {
  id: string;
  orderNumber: string;
  date: string;
  total: number;
  status: "pending" | "shipping" | "delivered" | "cancelled";
  statusText: string;
  itemsCount: number;
  previewImage: string;
}

export interface ProvinceOption {
  code: string;
  full_name: string;
  postal_code_prefix?: string | null;
}

export interface WardOption {
  code: string;
  province_code: string;
  full_name: string;
  postal_code?: string | null;
}

export interface ProfileAddress {
  id: number;
  recipient_name: string;
  phone: string;
  address_line: string;
  province_code: string;
  province_name: string;
  ward_code: string;
  ward_name: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfileVoucher {
  id: string;
  code: string;
  title: string;
  discount: string;
  minSpend: string;
  expiryDate: string;
  type: "percent" | "shipping" | "fixed";
}
