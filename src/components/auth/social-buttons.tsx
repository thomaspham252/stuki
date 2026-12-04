"use client";

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { useAuthStore } from "@/stores/use-auth-store";
import { getErrorMessage } from "@/lib/messages";

interface SocialButtonsProps {
  actionText?: string;
  rememberMe?: boolean;
  onGoogleClick?: () => void;
  onFacebookClick?: () => void;
}

export default function SocialButtons({
  actionText = "hoặc tiếp tục với",
  rememberMe = true,
  onGoogleClick,
  onFacebookClick,
}: SocialButtonsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { loginWithGoogle } = useAuthStore();
  const [googleError, setGoogleError] = useState<string | null>(null);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

  const handleGoogleSuccess = async (idToken: string) => {
    setGoogleError(null);
    const result = await loginWithGoogle(idToken, rememberMe);
    if (result.success) {
      router.push(pathname === "/register" ? "/profile" : "/");
    } else {
      setGoogleError(result.error || getErrorMessage("GOOGLE_AUTH_FAILED"));
    }
  };

  const handleGoogleFailure = () => {
    setGoogleError(getErrorMessage("GOOGLE_AUTH_FAILED"));
  };

  const handleFallbackGoogle = () => {
    if (onGoogleClick) {
      onGoogleClick();
    } else {
      alert("Vui lòng cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID trong file .env để kích hoạt đăng nhập Google.");
    }
  };

  const handleFacebook = () => {
    if (onFacebookClick) onFacebookClick();
    else alert("Chức năng Đăng nhập nhanh bằng Facebook đang được kết nối OAuth!");
  };

  return (
    <div className="w-full space-y-3.5">
      {/* Đường phân cách tối giản */}
      <div className="relative flex items-center justify-center">
        <div className="w-full border-t border-slate-200" />
        <span className="bg-white px-3 text-[11px] font-medium text-slate-400 uppercase tracking-wider relative shrink-0">
          {actionText}
        </span>
      </div>

      {/* Thông báo lỗi Google nếu có */}
      {googleError && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs font-medium text-rose-600 animate-in fade-in"
        >
          {googleError}
        </div>
      )}

      {/* 2 Nút Google & Facebook */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5 items-center">
        {/* Nút Google */}
        <div className="relative flex justify-center w-full min-h-[44px] h-11 overflow-hidden rounded-[6px]">
          <button
            type="button"
            onClick={!googleClientId ? handleFallbackGoogle : undefined}
            className="flex min-h-[44px] h-11 w-full items-center justify-center gap-2.5 rounded-[6px] border border-slate-200/90 bg-white hover:bg-slate-50/80 hover:border-slate-300 px-4 text-xs sm:text-[13px] font-semibold text-slate-700 transition-all shadow-2xs hover:shadow-xs active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-slate-100 cursor-pointer"
          >
            <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Google</span>
          </button>

          {googleClientId && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-10 flex items-center justify-center opacity-[0.001] [&>div]:w-full [&>div>iframe]:!w-full cursor-pointer"
            >
              <GoogleOAuthProvider clientId={googleClientId}>
                <GoogleLogin
                  onSuccess={(credentialResponse) => {
                    if (credentialResponse.credential) {
                      handleGoogleSuccess(credentialResponse.credential);
                    } else {
                      handleGoogleFailure();
                    }
                  }}
                  onError={handleGoogleFailure}
                  shape="rectangular"
                  size="large"
                  text="signin"
                  width="400"
                />
              </GoogleOAuthProvider>
            </div>
          )}
        </div>

        {/* Nút Facebook */}
        <button
          type="button"
          onClick={handleFacebook}
          className="flex min-h-[44px] h-11 w-full items-center justify-center gap-2.5 rounded-[6px] border border-slate-200/90 bg-white hover:bg-slate-50/80 hover:border-slate-300 px-4 text-xs sm:text-[13px] font-semibold text-slate-700 transition-all shadow-2xs hover:shadow-xs active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-slate-100"
        >
          <svg className="h-4.5 w-4.5 text-[#1877F2] shrink-0" fill="currentColor" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
          <span>Facebook</span>
        </button>
      </div>
    </div>
  );
}
