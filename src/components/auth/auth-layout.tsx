"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import AuthTabs from "./auth-tabs";
import AuthBanner from "./auth-banner";
import { AUTH_BRAND_CONTENT } from "@/data/auth-content";
import { useAuthStore } from "@/stores/use-auth-store";

interface AuthLayoutProps {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export default function AuthLayout({
  mode,
  title,
  subtitle,
  children,
}: AuthLayoutProps) {
  const router = useRouter();
  const { fetchCurrentUser } = useAuthStore();

  useEffect(() => {
    let mounted = true;
    fetchCurrentUser().then((profile) => {
      if (mounted && profile) {
        router.replace("/");
      }
    });
    return () => {
      mounted = false;
    };
  }, [fetchCurrentUser, router]);

  return (
    <div className="w-full bg-[#f8fafc] py-6 sm:py-10 lg:py-14 px-4 sm:px-6 lg:px-8">
      {/* Khối chính 1180px bo tròn viền mảnh shadow đa lớp */}
      <div className="mx-auto max-w-[1140px] overflow-hidden rounded-[20px] sm:rounded-[24px] bg-white border border-slate-200/80 shadow-[0_4px_25px_-4px_rgba(15,23,42,0.06),0_10px_40px_-10px_rgba(15,23,42,0.04)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[640px]">
          {/* ========================================================
              CỘT TRÁI: BANNER THỜI TRANG FW26 SPORTCATION (5/12 Cột)
              ======================================================== */}
          <div className="lg:col-span-5 relative flex flex-col min-h-[480px] lg:min-h-full">
            <AuthBanner mode={mode} />
          </div>

          {/* ========================================================
              CỘT PHẢI: FORM ĐĂNG NHẬP / ĐĂNG KÝ (7/12 Cột trên Desktop)
              ======================================================== */}
          <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-9 lg:p-12 bg-white">
            <div className="w-full max-w-md mx-auto">
              {/* Segmented Control Tabs */}
              <div className="mb-6">
                <AuthTabs activeTab={mode} />
              </div>

              {/* Tiêu đề trang (h1) + 1 dòng mô tả */}
              <div className="mb-6">
                <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-slate-900">
                  {title}
                </h1>
                <p className="mt-1.5 text-xs sm:text-[13px] text-slate-500 font-normal leading-relaxed">
                  {subtitle}
                </p>
              </div>

              {/* Form Component */}
              {children}
            </div>

            {/* Footer hotline & membership support */}
            <div className="w-full max-w-md mx-auto pt-6 mt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>{AUTH_BRAND_CONTENT.supportText}</span>
              <a
                href={`tel:${AUTH_BRAND_CONTENT.hotline}`}
                className="font-bold text-slate-700 hover:text-slate-950 transition-colors"
              >
                Hotline: {AUTH_BRAND_CONTENT.hotlineFormatted}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
