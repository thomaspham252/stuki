"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Mail, Phone, User, CheckCircle2 } from "lucide-react";
import { FieldErrors, RegisterFormValues } from "@/types/auth";
import {
  calculatePasswordStrength,
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
  validateRegisterForm,
} from "@/lib/validators";
import { useAuthStore } from "@/stores/use-auth-store";
import TextField from "./text-field";
import PasswordField from "./password-field";
import CheckboxField from "./checkbox-field";
import PasswordStrength from "./password-strength";
import SocialButtons from "./social-buttons";

export default function RegisterForm() {
  const router = useRouter();
  const { register, isLoading, lastError, clearError } = useAuthStore();

  const [formValues, setFormValues] = useState<RegisterFormValues>({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreeTerms: false,
    receivePromotions: true,
  });

  const [errors, setErrors] = useState<FieldErrors<RegisterFormValues>>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Tính toán độ mạnh mật khẩu theo thời gian thực
  const passwordStrength = calculatePasswordStrength(formValues.password);

  const handleChange = (
    field: keyof RegisterFormValues,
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

  const handleBlur = (field: keyof RegisterFormValues) => {
    switch (field) {
      case "fullName": {
        const err = validateFullName(formValues.fullName);
        if (err) setErrors((prev) => ({ ...prev, fullName: err }));
        break;
      }
      case "phone": {
        const err = validatePhone(formValues.phone);
        if (err) setErrors((prev) => ({ ...prev, phone: err }));
        break;
      }
      case "email": {
        const err = validateEmail(formValues.email);
        if (err) setErrors((prev) => ({ ...prev, email: err }));
        break;
      }
      case "password": {
        const err = validatePassword(formValues.password);
        if (err) setErrors((prev) => ({ ...prev, password: err }));
        break;
      }
      case "confirmPassword": {
        const err = validateConfirmPassword(
          formValues.password,
          formValues.confirmPassword
        );
        if (err) setErrors((prev) => ({ ...prev, confirmPassword: err }));
        break;
      }
      default:
        break;
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // 1. Kiểm tra toàn bộ form đăng ký
    const formErrors = validateRegisterForm(formValues);
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    // 2. Gọi hàm register qua Zustand store
    const result = await register(formValues);

    if (result.success) {
      setSuccessMessage(
        "Đăng ký tài khoản thành công! Đang chuyển hướng đến trang thông tin..."
      );
      setTimeout(() => {
        router.push("/profile");
      }, 1000);
    } else if (result.fieldErrors) {
      const mapped: Partial<Record<keyof RegisterFormValues, string>> = {};
      if (result.fieldErrors.full_name) mapped.fullName = result.fieldErrors.full_name;
      if (result.fieldErrors.phone) mapped.phone = result.fieldErrors.phone;
      if (result.fieldErrors.email) mapped.email = result.fieldErrors.email;
      if (result.fieldErrors.password) mapped.password = result.fieldErrors.password;
      if (result.fieldErrors.confirm_password) mapped.confirmPassword = result.fieldErrors.confirm_password;
      if (result.fieldErrors.terms_accepted) mapped.agreeTerms = result.fieldErrors.terms_accepted;
      setErrors((prev) => ({ ...prev, ...mapped }));
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
      {/* Thông báo thành công */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200/80 p-3 text-xs sm:text-sm font-semibold text-emerald-800 animate-in fade-in"
        >
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Thông báo lỗi tổng nếu có */}
      {lastError && (
        <div
          role="alert"
          className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs sm:text-sm font-medium text-rose-600 animate-in fade-in"
        >
          {lastError}
        </div>
      )}

      {/* Hàng 1: Họ và tên (Full width) */}
      <TextField
        label="Họ và tên"
        required
        id="register-fullname"
        name="fullName"
        type="text"
        autoComplete="name"
        placeholder="Nguyễn Văn An"
        leadingIcon={<User className="h-4 w-4" />}
        value={formValues.fullName}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          handleChange("fullName", e.target.value)
        }
        onBlur={() => handleBlur("fullName")}
        error={errors.fullName}
      />

      {/* Hàng 2: Số điện thoại + Địa chỉ Email (2 cột) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
        <TextField
          label="Số điện thoại"
          required
          id="register-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="0901 234 567"
          leadingIcon={<Phone className="h-4 w-4" />}
          value={formValues.phone}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            handleChange("phone", e.target.value)
          }
          onBlur={() => handleBlur("phone")}
          error={errors.phone}
        />

        <TextField
          label="Địa chỉ Email"
          required
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nguyenvanan@gmail.com"
          leadingIcon={<Mail className="h-4 w-4" />}
          value={formValues.email}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            handleChange("email", e.target.value)
          }
          onBlur={() => handleBlur("email")}
          error={errors.email}
        />
      </div>

      {/* Hàng 3: Mật khẩu + Xác nhận mật khẩu (2 cột) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
        <PasswordField
          label="Mật khẩu"
          required
          id="register-password"
          name="password"
          autoComplete="new-password"
          placeholder="Tối thiểu 8 ký tự"
          value={formValues.password}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            handleChange("password", e.target.value)
          }
          onBlur={() => handleBlur("password")}
          error={errors.password}
        />

        <PasswordField
          label="Xác nhận mật khẩu"
          required
          id="register-confirm-password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu"
          value={formValues.confirmPassword}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            handleChange("confirmPassword", e.target.value)
          }
          onBlur={() => handleBlur("confirmPassword")}
          error={errors.confirmPassword}
        />
      </div>

      {/* Độ mạnh mật khẩu */}
      <div className="text-[11px] text-slate-500">
        <span className="font-medium">Độ mạnh mật khẩu: </span>
        {formValues.password.length === 0 ? (
          <span>Chưa nhập (Nên kết hợp chữ hoa, chữ thường và số)</span>
        ) : (
          <span className="font-semibold text-slate-700">
            {passwordStrength.label}
          </span>
        )}
      </div>

      {formValues.password.length > 0 && (
        <PasswordStrength strength={passwordStrength} showTips={false} />
      )}

      {/* Checkbox: Điều khoản & Chính sách */}
      <div className="pt-1">
        <CheckboxField
          id="register-terms"
          name="agreeTerms"
          checked={formValues.agreeTerms}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            handleChange("agreeTerms", e.target.checked)
          }
          label={
            <span className="text-[12px] text-slate-600 leading-snug">
              Tôi đã đọc và đồng ý với{" "}
              <a
                href="#chinh-sach"
                onClick={(e) => e.preventDefault()}
                className="font-semibold text-slate-900 underline hover:text-[#1E4FD8]"
              >
                Chính sách bảo mật
              </a>{" "}
              và{" "}
              <a
                href="#dieu-khoan"
                onClick={(e) => e.preventDefault()}
                className="font-semibold text-slate-900 underline hover:text-[#1E4FD8]"
              >
                Điều khoản sử dụng
              </a>{" "}
              của ICONDENIM.
            </span>
          }
          error={errors.agreeTerms}
        />
      </div>

      {/* Nút Submit TẠO TÀI KHOẢN (Tailored corners rounded-[4px] to [6px]) */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={isLoading}
          aria-busy={isLoading}
          className="flex min-h-[46px] h-11 w-full items-center justify-center rounded-[6px] bg-[#0A1628] hover:bg-[#142540] active:scale-[0.99] text-white text-xs sm:text-[13px] font-black uppercase tracking-wider shadow-sm hover:shadow transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#0A1628]/30"
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang tạo tài khoản...</span>
            </div>
          ) : (
            <span>TẠO TÀI KHOẢN</span>
          )}
        </button>
      </div>

      {/* Chuyển sang Đăng nhập */}
      <div className="pt-2 text-center text-xs text-slate-500">
        Bạn đã có tài khoản thành viên?{" "}
        <Link
          href="/login"
          className="font-bold text-slate-900 hover:text-[#1E4FD8] underline ml-1"
        >
          Đăng nhập
        </Link>
      </div>

      {/* Social Register */}
      <div className="pt-1">
        <SocialButtons actionText="hoặc đăng ký nhanh bằng" />
      </div>
    </form>
  );
}
