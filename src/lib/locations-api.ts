import {
  ProfileAddress,
  ProvinceOption,
  WardOption,
} from "@/types/profile";

export interface AddressPayload {
  recipient_name: string;
  phone: string;
  address_line: string;
  province_code: string;
  ward_code: string;
  is_default?: boolean;
}

const ADDRESS_ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: "Vui lòng đăng nhập để quản lý sổ địa chỉ.",
  PROVINCE_NOT_FOUND: "Tỉnh/thành phố không hợp lệ.",
  WARD_NOT_FOUND: "Phường/xã không hợp lệ.",
  WARD_NOT_IN_PROVINCE: "Phường/xã không thuộc tỉnh/thành phố đã chọn.",
  ADDRESS_NOT_FOUND: "Không tìm thấy địa chỉ.",
  CSRF_ORIGIN_FORBIDDEN: "Yêu cầu bị từ chối do nguồn gốc không hợp lệ.",
};

async function parseApiError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as {
      errors?: Array<{ field?: string; code?: string }>;
    };
    const code = data?.errors?.[0]?.code;
    if (code && ADDRESS_ERROR_MESSAGES[code]) {
      return ADDRESS_ERROR_MESSAGES[code];
    }
    if (code === "INVALID_FORMAT") {
      const field = data?.errors?.[0]?.field;
      if (field === "phone") return "Số điện thoại Việt Nam không hợp lệ.";
      return "Thông tin nhập vào chưa hợp lệ.";
    }
  } catch {
    // Ignore parse error
  }
  return "Có lỗi xảy ra. Vui lòng thử lại.";
}

export async function fetchProvinces(): Promise<ProvinceOption[]> {
  const res = await fetch("/api/locations/provinces", {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(await parseApiError(res));
  }
  return (await res.json()) as ProvinceOption[];
}

export async function fetchWardsByProvince(
  provinceCode: string
): Promise<WardOption[]> {
  if (!provinceCode) return [];
  const res = await fetch(
    `/api/locations/provinces/${encodeURIComponent(provinceCode)}/wards`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
    }
  );
  if (!res.ok) {
    throw new Error(await parseApiError(res));
  }
  return (await res.json()) as WardOption[];
}

export async function fetchMyAddresses(): Promise<{
  authenticated: boolean;
  addresses: ProfileAddress[];
}> {
  const res = await fetch("/api/addresses", {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (res.status === 401) {
    return { authenticated: false, addresses: [] };
  }
  if (!res.ok) {
    throw new Error(await parseApiError(res));
  }
  return {
    authenticated: true,
    addresses: (await res.json()) as ProfileAddress[],
  };
}

export async function createAddress(
  payload: AddressPayload
): Promise<ProfileAddress> {
  const res = await fetch("/api/addresses", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseApiError(res));
  }
  return (await res.json()) as ProfileAddress;
}

export async function updateAddress(
  addressId: number,
  payload: Partial<AddressPayload>
): Promise<ProfileAddress> {
  const res = await fetch(`/api/addresses/${addressId}`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseApiError(res));
  }
  return (await res.json()) as ProfileAddress;
}

export async function deleteAddress(addressId: number): Promise<void> {
  const res = await fetch(`/api/addresses/${addressId}`, {
    method: "DELETE",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(await parseApiError(res));
  }
}
