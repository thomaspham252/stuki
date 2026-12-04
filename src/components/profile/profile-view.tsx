"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import ProfileSidebar, { ProfileTabType } from "./profile-sidebar";
import ProfileInfoSection from "./profile-info-section";
import MembershipCardSection from "./membership-card-section";
import OrderHistorySection from "./order-history-section";
import AddressBookSection from "./address-book-section";
import VouchersSection from "./vouchers-section";
import ChangePasswordSection from "./change-password-section";
import { UserProfileData } from "@/types/profile";
import { useAuthStore } from "@/stores/use-auth-store";

const DEFAULT_EMPTY_USER: UserProfileData = {
  name: "",
  phone: "",
  email: "",
  birthday: "",
  gender: "",
  avatar: "",
  memberId: "",
  tier: "Thành viên Mới",
  tierCode: "silver",
  points: 0,
  pointsValue: 0,
  currentSpend: 0,
  nextTierSpend: 3000000,
  remainingSpend: 3000000,
  nextTierName: "Thành viên Vàng",
  nextTierDiscount: "5%",
};

export default function ProfileView() {
  const router = useRouter();
  const { logout, fetchCurrentUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<ProfileTabType>("account-info");
  const [user, setUser] = useState<UserProfileData>(DEFAULT_EMPTY_USER);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    let isMounted = true;
    fetchCurrentUser().then((profile) => {
      if (isMounted) {
        const tabParam = new URLSearchParams(window.location.search).get("tab");
        if (
          tabParam === "account-info" ||
          tabParam === "order-history" ||
          tabParam === "address-book" ||
          tabParam === "vouchers" ||
          tabParam === "change-password"
        ) {
          setActiveTab(tabParam);
        }
        if (profile) {
          setUser((prev) => ({
            ...prev,
            name: profile.name || "",
            email: profile.email || "",
            phone: profile.phone || "",
            gender: (profile.gender as "Nam" | "Nữ" | "Khác") || "",
            birthday: profile.dateOfBirth || "",
            memberId: String(profile.id || ""),
          }));
        } else {
          router.push("/login");
        }
      }
    });
    return () => {
      isMounted = false;
    };
  }, [fetchCurrentUser, router]);

  const handleUpdateUser = (updated: Partial<UserProfileData>) => {
    setUser((prev) => ({ ...prev, ...updated }));
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    setUser(DEFAULT_EMPTY_USER);
    router.push("/login");
  };

  return (
    <div className="w-full bg-[#f8fafc] min-h-[calc(100vh-64px)] py-6 sm:py-10 lg:py-12 px-4 sm:px-6 lg:px-8">
      {/* Container rộng rãi chuẩn desktop */}
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* ========================================================
              CỘT TRÁI: SIDEBAR THÔNG TIN VÀ MENU (3/12 Cột)
              ======================================================== */}
          <div className="lg:col-span-3 lg:sticky lg:top-24">
            <ProfileSidebar
              user={user}
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              onLogout={handleLogout}
            />
          </div>

          {/* ========================================================
              CỘT PHẢI: NỘI DUNG CHI TIẾT THEO TAB (9/12 Cột)
              ======================================================== */}
          <main className="lg:col-span-9 bg-white rounded-[24px] sm:rounded-[28px] p-6 sm:p-8 border border-slate-200/80 shadow-[0_4px_25px_-4px_rgba(15,23,42,0.05),0_10px_40px_-10px_rgba(15,23,42,0.03)]">
            {activeTab === "account-info" && (
              <div>
                {/* 1. Form thông tin họ tên, SĐT, email */}
                <ProfileInfoSection
                  key={`${user.name}-${user.email}-${user.phone}`}
                  user={user}
                  onUpdateUser={handleUpdateUser}
                />

                {/* 2. Thẻ thành viên tích điểm và lộ trình thăng hạng */}
                <MembershipCardSection user={user} />
              </div>
            )}

            {activeTab === "order-history" && <OrderHistorySection />}

            {activeTab === "address-book" && <AddressBookSection />}

            {activeTab === "vouchers" && <VouchersSection />}

            {activeTab === "change-password" && <ChangePasswordSection />}
          </main>
        </div>
      </div>

      {/* ========================================================
          MODAL XÁC NHẬN ĐĂNG XUẤT
          ======================================================== */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-center animate-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-slate-900">
              Đăng xuất tài khoản?
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-500">
              Bạn có chắc chắn muốn đăng xuất khỏi tài khoản STUKI này không?
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="w-1/2 rounded-xl py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="w-1/2 rounded-xl py-2.5 text-xs sm:text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-xs"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
