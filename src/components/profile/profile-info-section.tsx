"use client";

import React, { useState } from "react";
import { User, Phone, Mail, Edit3, Check, X, Calendar, Users, Loader2 } from "lucide-react";
import { UserProfileData } from "@/types/profile";
import { apiClient, ApiError } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/messages";

type EditableField = "name" | "phone" | "email" | "birthday" | "gender";

interface ProfileInfoSectionProps {
  user: UserProfileData;
  onUpdateUser?: (updated: Partial<UserProfileData>) => void;
}

interface UserUpdateResult {
  success: boolean;
  data: {
    id: number;
    full_name: string;
    phone?: string;
    email?: string;
    gender?: string;
    date_of_birth?: string;
    role: string;
    status: string;
    marketing_opt_in: boolean;
  };
}

export default function ProfileInfoSection({
  user,
  onUpdateUser,
}: ProfileInfoSectionProps) {
  const [editingField, setEditingField] = useState<EditableField | null>(null);
  const [formData, setFormData] = useState({
    name: user.name || "",
    phone: user.phone || "",
    email: user.email || "",
    birthday: user.birthday || "",
    gender: user.gender || "",
  });
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleStartEdit = (field: EditableField) => {
    setEditingField(field);
    setSuccessToast(null);
    setErrorToast(null);
  };

  const handleCancelEdit = () => {
    setFormData({
      name: user.name || "",
      phone: user.phone || "",
      email: user.email || "",
      birthday: user.birthday || "",
      gender: user.gender || "",
    });
    setEditingField(null);
    setErrorToast(null);
  };

  const handleSave = async (field: EditableField) => {
    setIsSaving(true);
    setErrorToast(null);

    try {
      const payload: Record<string, string> = {};
      if (field === "name") payload.full_name = formData.name;
      else if (field === "phone") payload.phone = formData.phone;
      else if (field === "email") payload.email = formData.email;
      else if (field === "birthday") payload.date_of_birth = formData.birthday;
      else if (field === "gender") payload.gender = formData.gender;

      const res = await apiClient<UserUpdateResult>("/api/v1/users/me", {
        method: "PATCH",
        data: payload,
      });

      if (onUpdateUser && res.data) {
        onUpdateUser({
          name: res.data.full_name,
          phone: res.data.phone || formData.phone,
          email: res.data.email || formData.email,
          birthday: res.data.date_of_birth || formData.birthday,
          gender: res.data.gender || formData.gender,
        });
      }

      setEditingField(null);
      const labelMap: Record<EditableField, string> = {
        name: "họ tên",
        phone: "số điện thoại",
        email: "email",
        birthday: "ngày sinh",
        gender: "giới tính",
      };
      setSuccessToast(`Đã cập nhật ${labelMap[field]} thành công!`);
      setTimeout(() => setSuccessToast(null), 3500);
    } catch (err) {
      if (err instanceof ApiError) {
        const first = err.getFirstError();
        setErrorToast(getErrorMessage(first?.code, "Cập nhật không thành công."));
      } else {
        setErrorToast("Không thể kết nối đến máy chủ.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full">
      {/* Tiêu đề mục */}
      <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900 mb-5">
        THÔNG TIN TÀI KHOẢN
      </h2>

      {/* Thông báo cập nhật thành công (Feedback Toast) */}
      {successToast && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200/80 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-800 animate-in fade-in duration-200">
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Thông báo lỗi cập nhật */}
      {errorToast && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200/80 px-4 py-2.5 text-xs sm:text-sm font-semibold text-rose-700 animate-in fade-in duration-200">
          <X className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorToast}</span>
        </div>
      )}

      {/* Form Fields Container */}
      <div className="space-y-4">
        {/* ========================================================
            1. TRƯỜNG HỌ VÀ TÊN
            ======================================================== */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="profile-name"
              className="text-xs sm:text-[13px] font-semibold text-slate-700"
            >
              Họ và tên
            </label>
            {editingField !== "name" ? (
              <button
                type="button"
                onClick={() => handleStartEdit("name")}
                className="text-xs font-semibold text-[#1E4FD8] hover:text-[#0A1F44] hover:underline transition-colors"
              >
                Chỉnh sửa
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSave("name")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Lưu
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" /> Hủy
                </button>
              </div>
            )}
          </div>
          <div className="relative flex items-center">
            <div className="absolute left-3.5 pointer-events-none text-slate-400">
              <User className="h-4 w-4" />
            </div>
            <input
              id="profile-name"
              type="text"
              disabled={editingField !== "name"}
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className={`w-full rounded-xl pl-10 pr-4 py-2.5 sm:py-3 text-xs sm:text-sm transition-all ${
                editingField === "name"
                  ? "bg-white border-2 border-[#1E4FD8] text-slate-900 shadow-xs outline-none"
                  : "bg-slate-50/80 border border-slate-200/90 text-slate-800 cursor-not-allowed select-none font-medium"
              }`}
            />
          </div>
        </div>

        {/* ========================================================
            2. TRƯỜNG SỐ ĐIỆN THOẠI
            ======================================================== */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="profile-phone"
              className="text-xs sm:text-[13px] font-semibold text-slate-700"
            >
              Số điện thoại
            </label>
            {editingField !== "phone" ? (
              <button
                type="button"
                onClick={() => handleStartEdit("phone")}
                className="text-xs font-semibold text-[#1E4FD8] hover:text-[#0A1F44] hover:underline transition-colors"
              >
                Chỉnh sửa
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSave("phone")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Lưu
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" /> Hủy
                </button>
              </div>
            )}
          </div>
          <div className="relative flex items-center">
            <div className="absolute left-3.5 pointer-events-none text-slate-400">
              <Phone className="h-4 w-4" />
            </div>
            <input
              id="profile-phone"
              type="tel"
              disabled={editingField !== "phone"}
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              className={`w-full rounded-xl pl-10 pr-4 py-2.5 sm:py-3 text-xs sm:text-sm transition-all ${
                editingField === "phone"
                  ? "bg-white border-2 border-[#1E4FD8] text-slate-900 shadow-xs outline-none"
                  : "bg-slate-50/80 border border-slate-200/90 text-slate-800 cursor-not-allowed select-none font-medium"
              }`}
            />
          </div>
        </div>

        {/* ========================================================
            3. TRƯỜNG EMAIL
            ======================================================== */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="profile-email"
              className="text-xs sm:text-[13px] font-semibold text-slate-700"
            >
              Email
            </label>
            {editingField !== "email" ? (
              <button
                type="button"
                onClick={() => handleStartEdit("email")}
                className="text-xs font-semibold text-[#1E4FD8] hover:text-[#0A1F44] hover:underline transition-colors flex items-center gap-1"
              >
                <span>Chỉnh sửa</span>
                <Edit3 className="h-3 w-3" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSave("email")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Lưu
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" /> Hủy
                </button>
              </div>
            )}
          </div>
          <div className="relative flex items-center">
            <div className="absolute left-3.5 pointer-events-none text-slate-400">
              <Mail className="h-4 w-4" />
            </div>
            <input
              id="profile-email"
              type="email"
              disabled={editingField !== "email"}
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className={`w-full rounded-xl pl-10 pr-10 py-2.5 sm:py-3 text-xs sm:text-sm transition-all ${
                editingField === "email"
                  ? "bg-white border-2 border-[#1E4FD8] text-slate-900 shadow-xs outline-none"
                  : "bg-slate-50/80 border border-slate-200/90 text-slate-800 cursor-not-allowed select-none font-medium"
              }`}
            />
            {editingField !== "email" && (
              <div className="absolute right-3.5 text-slate-400">
                <Edit3 className="h-4 w-4" />
              </div>
            )}
          </div>
        </div>

        {/* ========================================================
            4. NGÀY SINH & GIỚI TÍNH (Grid 2 cột)
            ======================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Ngày sinh */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="profile-birthday"
                className="text-xs sm:text-[13px] font-semibold text-slate-700"
              >
                Ngày sinh
              </label>
              {editingField !== "birthday" ? (
                <button
                  type="button"
                  onClick={() => handleStartEdit("birthday")}
                  className="text-xs font-semibold text-[#1E4FD8] hover:text-[#0A1F44] hover:underline transition-colors"
                >
                  Chỉnh sửa
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSave("birthday")}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Lưu
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" /> Hủy
                  </button>
                </div>
              )}
            </div>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 pointer-events-none text-slate-400">
                <Calendar className="h-4 w-4" />
              </div>
              <input
                id="profile-birthday"
                type={editingField === "birthday" ? "date" : "text"}
                disabled={editingField !== "birthday"}
                value={
                  editingField === "birthday"
                    ? formData.birthday
                    : formData.birthday || "Chưa cập nhật"
                }
                onChange={(e) =>
                  setFormData({ ...formData, birthday: e.target.value })
                }
                className={`w-full rounded-xl pl-10 pr-4 py-2.5 sm:py-3 text-xs sm:text-sm transition-all ${
                  editingField === "birthday"
                    ? "bg-white border-2 border-[#1E4FD8] text-slate-900 shadow-xs outline-none"
                    : "bg-slate-50/80 border border-slate-200/90 text-slate-800 cursor-not-allowed select-none font-medium"
                }`}
              />
            </div>
          </div>

          {/* Giới tính */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs sm:text-[13px] font-semibold text-slate-700">
                Giới tính
              </label>
              {editingField !== "gender" ? (
                <button
                  type="button"
                  onClick={() => handleStartEdit("gender")}
                  className="text-xs font-semibold text-[#1E4FD8] hover:text-[#0A1F44] hover:underline transition-colors"
                >
                  Chỉnh sửa
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSave("gender")}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Lưu
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" /> Hủy
                  </button>
                </div>
              )}
            </div>
            {editingField === "gender" ? (
              <div className="grid grid-cols-3 gap-2">
                {(["Nam", "Nữ", "Khác"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setFormData({ ...formData, gender: g })}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all border ${
                      formData.gender === g
                        ? "bg-[#EAF1FB] border-[#1E4FD8] text-[#0A1F44] shadow-xs"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            ) : (
              <div className="relative flex items-center">
                <div className="absolute left-3.5 pointer-events-none text-slate-400">
                  <Users className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  disabled
                  value={formData.gender || "Chưa cập nhật"}
                  className="w-full rounded-xl pl-10 pr-4 py-2.5 sm:py-3 text-xs sm:text-sm bg-slate-50/80 border border-slate-200/90 text-slate-800 cursor-not-allowed select-none font-medium"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
