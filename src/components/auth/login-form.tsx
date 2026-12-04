"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Mail, CheckCircle2 } from "lucide-react";
import { FieldErrors, LoginFormValues } from "@/types/auth";
import {
  validateIdentifier,
  validateLoginForm,
  validatePassword,
} from "@/lib/validators";
import { useAuthStore } from "@/stores/use-auth-store";
import TextField from "./text-field";
import PasswordField from "./password-field";
import CheckboxField from "./checkbox-field";
import SocialButtons from "./social-buttons";

export default function LoginForm() {
  const router = useRouter();
  const { login, isLoading, lastError, clearError } = useAuthStore();

  const [formValues, setFormValues] = useState<LoginFormValues>({
    identifier: "",
    password: "",
    rememberMe: true,
  });

  const [errors, setErrors] = useState<FieldErrors<LoginFormValues>>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Cập nhật giá trị và xóa lỗi khi người dùng gõ
  const handleChange = (
    field: keyof LoginFormValues,
    value: string | boolean
  ) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (lastError) {
      clearError();
    }
  };

  // Validate khi rời khỏi ô nhập (onBlur)
  const handleBlur = (field: keyof LoginFormValues) => {
    if (field === "identifier") {
      const err = validateIdentifier(formValues.identifier);
      if (err) setErrors((prev) => ({ ...prev, identifier: err }));
    } else if (field === "password") {
      const err = validatePassword(formValues.password);
      if (err) setErrors((prev) => ({ ...prev, password: err }));
    }
  };

  // Xử lý gửi form đăng nhập
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // 1. Kiểm tra toàn bộ form
    const formErrors = validateLoginForm(formValues);
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    // 2. Gọi hàm login qua Zustand store
    const result = await login(
      formValues.identifier,
      formValues.password,
      formValues.rememberMe
    );

    if (result.success) {
      setSuccessMessage("Đăng nhập thành công! Đang chuyển hướng...");
      setTimeout(() => {
        router.push("/");
      }, 1000);
    } else if (result.fieldErrors) {
      const mapped: Partial<Record<keyof LoginFormValues, string>> = {};
      if (result.fieldErrors.identifier) mapped.identifier = result.fieldErrors.identifier;
      if (result.fieldErrors.password) mapped.password = result.fieldErrors.password;
      setErrors((prev) => ({ ...prev, ...mapped }));
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4.5">
      {/* Thông báo thành công */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200/80 p-3.5 text-xs sm:text-sm font-semibold text-emerald-800 animate-in fade-in"
        >
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Thông báo lỗi tổng nếu có */}
      {lastError && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs sm:text-sm font-medium text-rose-600 animate-in fade-in"
        >
          {lastError}
        </div>
      )}

      {/* Ô 1: Email hoặc Số điện thoại */}
      <TextField
        label="Email hoặc số điện thoại"
        required
        id="login-identifier"
        name="identifier"
        type="text"
        autoComplete="username"
        placeholder="Nhập email hoặc số điện thoại 10 số"
        leadingIcon={<Mail className="h-4 w-4" />}
        value={formValues.identifier}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          handleChange("identifier", e.target.value)
        }
        onBlur={() => handleBlur("identifier")}
        error={errors.identifier}
      />

      {/* Ô 2: Mật khẩu */}
      <PasswordField
        label="Mật khẩu"
        required
        id="login-password"
        name="password"
        autoComplete="current-password"
        placeholder="Nhập mật khẩu của bạn"
        value={formValues.password}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          handleChange("password", e.target.value)
        }
        onBlur={() => handleBlur("password")}
        error={errors.password}
        extraLabelAction={
          <a
            href="#quen-mat-khau"
            onClick={(e) => {
              e.preventDefault();
              alert(
                "Vui lòng liên hệ hotline 028.73068.060 để được hỗ trợ cấp lại mật khẩu nhanh nhất!"
              );
            }}
            className="text-xs font-semibold text-[#1E4FD8] hover:underline"
          >
            Quên mật khẩu?
          </a>
        }
      />

      {/* Ô 3: Checkbox Ghi nhớ đăng nhập */}
      <div className="pt-0.5">
        <CheckboxField
          id="login-remember"
          name="rememberMe"
          checked={formValues.rememberMe}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            handleChange("rememberMe", e.target.checked)
          }
          label="Ghi nhớ đăng nhập trên thiết bị này"
        />
      </div>

      {/* Nút Submit ĐĂNG NHẬP Full Width */}
      <div className="pt-1.5">
        <button
          type="submit"
          disabled={isLoading}
          aria-busy={isLoading}
          className="flex min-h-[46px] h-11 w-full items-center justify-center rounded-[6px] bg-[#0A1628] hover:bg-[#142540] active:scale-[0.99] text-white text-xs sm:text-[13px] font-black uppercase tracking-wider shadow-sm hover:shadow transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#0A1628]/30"
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang xử lý...</span>
            </div>
          ) : (
            <span>ĐĂNG NHẬP</span>
          )}
        </button>
      </div>

      {/* Social Login */}
      <div className="pt-2">
        <SocialButtons
          rememberMe={formValues.rememberMe}
          actionText="hoặc đăng nhập nhanh bằng"
        />
      </div>

      {/* Chuyển sang Đăng ký */}
      <div className="pt-3 text-center text-xs sm:text-[13px] text-slate-500 border-t border-slate-100">
        Bạn chưa có tài khoản?{" "}
        <Link
          href="/register"
          className="font-bold text-[#1E4FD8] hover:underline ml-1"
        >
          Đăng ký ngay
        </Link>
      </div>
    </form>
  );
}
