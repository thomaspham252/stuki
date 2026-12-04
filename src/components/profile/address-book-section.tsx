"use client";

import React, { useState, useEffect, useCallback } from "react";
import { MapPin, Plus, Trash2, Edit2, Loader2, X } from "lucide-react";
import { ProfileAddress, ProvinceOption, WardOption } from "@/types/profile";
import {
  createAddress,
  deleteAddress,
  fetchMyAddresses,
  fetchProvinces,
  fetchWardsByProvince,
  updateAddress,
} from "@/lib/locations-api";

export default function AddressBookSection() {
  const [addresses, setAddresses] = useState<ProfileAddress[]>([]);
  const [provinces, setProvinces] = useState<ProvinceOption[]>([]);
  const [wards, setWards] = useState<WardOption[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingWards, setIsLoadingWards] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form fields (2-level: Province -> Ward, no District)
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [provinceCode, setProvinceCode] = useState("");
  const [wardCode, setWardCode] = useState("");
  const [isDefault, setIsDefault] = useState(false);

  const reloadData = useCallback(async () => {
    setError(null);
    try {
      const [addrRes, provRes] = await Promise.all([
        fetchMyAddresses(),
        fetchProvinces(),
      ]);
      setAddresses(addrRes.addresses);
      setProvinces(provRes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể tải danh sách địa chỉ."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.all([fetchMyAddresses(), fetchProvinces()])
      .then(([addrRes, provRes]) => {
        if (!mounted) return;
        setAddresses(addrRes.addresses);
        setProvinces(provRes);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách địa chỉ."
        );
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loadWards = async (pCode: string) => {
    if (!pCode) {
      setWards([]);
      return;
    }
    setIsLoadingWards(true);
    try {
      const wList = await fetchWardsByProvince(pCode);
      setWards(wList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể tải danh sách phường/xã."
      );
      setWards([]);
    } finally {
      setIsLoadingWards(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setRecipientName("");
    setPhone("");
    setAddressLine("");
    setProvinceCode("");
    setWardCode("");
    setWards([]);
    setIsDefault(false);
  };

  const handleOpenAdd = () => {
    resetForm();
    setError(null);
    setShowForm(true);
  };

  const handleOpenEdit = async (addr: ProfileAddress) => {
    setError(null);
    setEditingId(addr.id);
    setRecipientName(addr.recipient_name);
    setPhone(addr.phone);
    setAddressLine(addr.address_line);
    setProvinceCode(addr.province_code);
    setWardCode(addr.ward_code);
    setIsDefault(addr.is_default);
    setShowForm(true);
    await loadWards(addr.province_code);
  };

  const handleProvinceChange = async (newProvinceCode: string) => {
    setProvinceCode(newProvinceCode);
    setWardCode(""); // Đổi tỉnh thì xóa phường/xã đã chọn
    await loadWards(newProvinceCode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !recipientName.trim() ||
      !phone.trim() ||
      !addressLine.trim() ||
      !provinceCode ||
      !wardCode
    ) {
      setError("Vui lòng điền đầy đủ họ tên, số điện thoại, địa chỉ, tỉnh/thành và phường/xã.");
      return;
    }

    setIsSaving(true);
    try {
      if (editingId !== null) {
        await updateAddress(editingId, {
          recipient_name: recipientName.trim(),
          phone: phone.trim(),
          address_line: addressLine.trim(),
          province_code: provinceCode,
          ward_code: wardCode,
          is_default: isDefault,
        });
      } else {
        await createAddress({
          recipient_name: recipientName.trim(),
          phone: phone.trim(),
          address_line: addressLine.trim(),
          province_code: provinceCode,
          ward_code: wardCode,
          is_default: isDefault,
        });
      }
      setShowForm(false);
      resetForm();
      await reloadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu địa chỉ.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetDefault = async (id: number) => {
    setError(null);
    setIsSaving(true);
    try {
      await updateAddress(id, { is_default: true });
      await reloadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể đặt địa chỉ mặc định."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    setIsSaving(true);
    try {
      await deleteAddress(id);
      await reloadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa địa chỉ.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base sm:text-lg font-bold uppercase tracking-tight text-slate-900">
          SỔ ĐỊA CHỈ NHẬN HÀNG
        </h2>
        <button
          type="button"
          onClick={handleOpenAdd}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[6px] bg-[#0A1F44] text-white text-xs font-bold hover:bg-[#1E4FD8] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Thêm địa chỉ</span>
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-[6px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId !== null ? "Cập nhật địa chỉ" : "Thêm địa chỉ mới"}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Họ và tên người nhận"
              className="w-full h-10 px-3 rounded-[6px] border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#0A1F44]"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Số điện thoại (VD: 0987654321)"
              className="w-full h-10 px-3 rounded-[6px] border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#0A1F44]"
            />
          </div>

          <input
            type="text"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder="Địa chỉ cụ thể (Số nhà, tên đường...)"
            className="w-full h-10 px-3 rounded-[6px] border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#0A1F44]"
          />

          {/* 2 cấp hành chính: Tỉnh/Thành phố -> Phường/Xã */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={provinceCode}
              onChange={(e) => void handleProvinceChange(e.target.value)}
              className="w-full h-10 px-3 rounded-[6px] border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-[#0A1F44]"
            >
              <option value="">Chọn Tỉnh/Thành phố</option>
              {provinces.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.full_name}
                </option>
              ))}
            </select>

            <select
              value={wardCode}
              disabled={!provinceCode || isLoadingWards}
              onChange={(e) => setWardCode(e.target.value)}
              className="w-full h-10 px-3 rounded-[6px] border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-[#0A1F44]"
            >
              <option value="">
                {isLoadingWards ? "Đang tải phường/xã..." : "Chọn Phường/Xã"}
              </option>
              {wards.map((w) => (
                <option key={w.code} value={w.code}>
                  {w.full_name}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 rounded-[3px] border-slate-300 text-[#0A1F44]"
            />
            <span>Đặt làm địa chỉ mặc định</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="h-9 px-4 rounded-[6px] border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="h-9 px-5 rounded-[6px] bg-[#0A1F44] hover:bg-[#1E4FD8] text-white text-xs font-bold disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{editingId !== null ? "Cập nhật" : "Lưu địa chỉ"}</span>
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-[#0A1F44]" />
          <span className="text-xs">Đang tải sổ địa chỉ...</span>
        </div>
      ) : addresses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 sm:p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <MapPin className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            Chưa có địa chỉ giao hàng nào được lưu
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Nhấn &ldquo;Thêm địa chỉ&rdquo; để lưu địa chỉ nhận hàng cho các lần đặt mua nhanh hơn.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`p-4 sm:p-5 rounded-xl bg-white border transition-all ${
                addr.is_default
                  ? "border-[#1E4FD8] ring-1 ring-[#1E4FD8]/20 shadow-xs"
                  : "border-slate-200/80 hover:border-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold text-slate-900">
                      {addr.recipient_name}
                    </span>
                    <span className="text-slate-300">|</span>
                    <span className="text-xs text-slate-600 font-medium">
                      {addr.phone}
                    </span>
                    {addr.is_default && (
                      <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Mặc định
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed pt-1">
                    {addr.address_line}, {addr.ward_name}, {addr.province_name}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {!addr.is_default && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleSetDefault(addr.id)}
                      className="text-xs font-semibold text-[#1E4FD8] hover:underline disabled:opacity-40 cursor-pointer"
                    >
                      Đặt mặc định
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleOpenEdit(addr)}
                    aria-label="Sửa địa chỉ"
                    className="p-1.5 text-slate-400 hover:text-[#0A1F44] cursor-pointer"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleDelete(addr.id)}
                    aria-label="Xóa địa chỉ"
                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
