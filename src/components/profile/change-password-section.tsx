"use client";

import React, { useState } from "react";
import { Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { useAuthStore } from "@/stores/use-auth-store";
import { apiClient, ApiError } from "@/lib/api-client";

export default function ChangePasswordSection() {
  const { user, fetchCurrentUser } = useAuthStore();
  const hasPassword = user?.hasPassword ?? true;

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if ((hasPassword && !currentPassword) || !newPassword || !confirmPassword) {
      setError("Vui lòng điền đầy đủ các trường thông tin.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Mật khẩu mới phải có tối thiểu 6 ký tự.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không trùng khớp.");
      return;
    }

    setIsSubmitting(true);
    try {
      await apiClient<{ success: boolean; message: string }>(
        "/api/v1/users/me/password",
        {
          method: "POST",
          body: JSON.stringify({
            current_password: hasPassword ? currentPassword : null,
            new_password: newPassword,
          }),
        }
      );

      await fetchCurrentUser();
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccessMsg(
        hasPassword
          ? "Đổi mật khẩu thành công."
          : "Tạo mật khẩu thành công. Bạn đã có thể đăng nhập bằng email và mật khẩu."
      );
    } catch (err) {
      if (err instanceof ApiError) {
        const first = err.getFirstError();
        if (first?.code === "INVALID_CURRENT_PASSWORD") {
          setError("Mật khẩu hiện tại không chính xác.");
        } else if (first?.code === "CURRENT_PASSWORD_REQUIRED") {
          setError("Vui lòng nhập mật khẩu hiện tại.");
        } else {
          setError("Không thể cập nhật mật khẩu. Vui lòng thử lại.");
        }
      } else {
        setError("Không thể cập nhật mật khẩu. Vui lòng thử lại.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <h2 className="text-base sm:text-lg font-bold uppercase tracking-tight text-slate-900">
        {hasPassword ? "ĐỔI MẬT KHẨU" : "TẠO MẬT KHẨU"}
      </h2>
      {!hasPassword && (
        <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
          Tài khoản của bạn đăng nhập bằng Google nên chưa có mật khẩu. Tạo mật khẩu mới để có thể đăng nhập bằng cả email và mật khẩu.
        </p>
      )}

      {error && (
        <div className="mt-4 rounded-[6px] bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-[6px] bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
        {hasPassword && (
          <div>
            <label className="block text-xs sm:text-[13px] font-semibold text-slate-700 mb-1.5">
              Mật khẩu hiện tại
            </label>
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Nhập mật khẩu hiện tại"
                className="w-full rounded-[6px] pl-4 pr-10 py-2.5 sm:py-3 text-xs sm:text-sm bg-white border border-slate-200 focus:border-[#1E4FD8] focus:ring-2 focus:ring-[#1E4FD8]/20 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs sm:text-[13px] font-semibold text-slate-700 mb-1.5">
            Mật khẩu mới
          </label>
          <div className="relative">
            <input
              type={showNew ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full rounded-[6px] pl-4 pr-10 py-2.5 sm:py-3 text-xs sm:text-sm bg-white border border-slate-200 focus:border-[#1E4FD8] focus:ring-2 focus:ring-[#1E4FD8]/20 outline-none"
            />
            <button
              type="button"
              onClick={() => setShowNew(!showNew)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
            >
              {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs sm:text-[13px] font-semibold text-slate-700 mb-1.5">
            Xác nhận mật khẩu mới
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Nhập lại mật khẩu mới"
            className="w-full rounded-[6px] px-4 py-2.5 sm:py-3 text-xs sm:text-sm bg-white border border-slate-200 focus:border-[#1E4FD8] focus:ring-2 focus:ring-[#1E4FD8]/20 outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full mt-2 py-3 rounded-[6px] bg-[#0A1F44] hover:bg-[#1E4FD8] text-white text-xs sm:text-sm font-semibold uppercase tracking-wider transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting
            ? "Đang xử lý..."
            : hasPassword
              ? "Cập nhật mật khẩu"
              : "Tạo mật khẩu"}
        </button>
      </form>
    </div>
  );
}
