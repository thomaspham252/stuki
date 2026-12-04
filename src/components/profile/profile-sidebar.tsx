"use client";

import React from "react";
import {
  User,
  Clock,
  MapPin,
  Gift,
  Lock,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { UserProfileData } from "@/types/profile";

export type ProfileTabType =
  | "account-info"
  | "order-history"
  | "address-book"
  | "vouchers"
  | "change-password";

interface ProfileSidebarProps {
  user: UserProfileData;
  activeTab: ProfileTabType;
  onSelectTab: (tab: ProfileTabType) => void;
  onLogout: () => void;
}

export default function ProfileSidebar({
  user,
  activeTab,
  onSelectTab,
  onLogout,
}: ProfileSidebarProps) {
  const menuItems: {
    id: ProfileTabType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "account-info", label: "Thông tin tài khoản", icon: User },
    { id: "order-history", label: "Lịch sử mua hàng", icon: Clock },
    { id: "address-book", label: "Sổ địa chỉ nhận hàng", icon: MapPin },
    { id: "vouchers", label: "Ưu đãi của tôi", icon: Gift },
    { id: "change-password", label: "Đổi mật khẩu", icon: Lock },
  ];

  return (
    <>
      {/* ========================================================
          MOBILE TAB BAR: Thanh menu cuộn ngang trên màn hình nhỏ
          ======================================================== */}
      <div className="lg:hidden w-full mb-6 bg-white rounded-2xl p-2 border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex shrink-0 items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? "bg-[#EAF1FB] text-[#0A1F44] shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100/70"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? "text-[#1E4FD8]" : "text-slate-500"
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================
          DESKTOP SIDEBAR: Khung thẻ bo tròn bên trái
          ======================================================== */}
      <aside className="w-full bg-white rounded-[24px] sm:rounded-[28px] p-6 sm:p-7 border border-slate-200/80 shadow-[0_4px_25px_-4px_rgba(15,23,42,0.05),0_10px_40px_-10px_rgba(15,23,42,0.03)] flex flex-col justify-between">
        <div>
          {/* Header Name & Member Tier */}
          <div className="text-center pb-5 border-b border-slate-100">
            <h1 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900">
              {user.name}
            </h1>

            {/* Hạng thành viên Badge */}
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200/60 shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              <span className="text-xs font-bold tracking-tight">
                {user.tier}
              </span>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="mt-6 space-y-1" aria-label="Menu tài khoản">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-[6px] text-xs sm:text-[13px] font-bold transition-all text-left relative ${
                    isActive
                      ? "bg-[#EAF1FB] text-[#0A1F44] shadow-xs"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold"
                  }`}
                >
                  {/* Thanh chỉ báo bên trái cho tab đang chọn */}
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1.5 rounded-r-md bg-[#1E4FD8]" />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive ? "text-[#1E4FD8]" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions: Đăng xuất */}
        <div className="pt-6 mt-6 border-t border-slate-100">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-[6px] text-xs sm:text-[13px] font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Đăng xuất</span>
          </button>

          {/* Hotline & Security Badge */}
          <div className="mt-4 pt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-dashed border-slate-200/60">
            <span>STUKI Care: 0987.999.888</span>
            <span className="flex items-center gap-1 text-emerald-600 font-medium">
              <ShieldCheck className="h-3.5 w-3.5" />
              Bảo mật
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
