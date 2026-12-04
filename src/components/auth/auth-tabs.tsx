"use client";

import React from "react";
import Link from "next/link";

interface AuthTabsProps {
  activeTab: "login" | "register";
}

export default function AuthTabs({ activeTab }: AuthTabsProps) {
  return (
    <div className="w-full border-b border-slate-200">
      <div className="flex w-full gap-8">
        {/* Tab Đăng nhập */}
        <Link
          href="/login"
          className={`relative pb-3 text-sm font-bold uppercase tracking-wider transition-colors duration-150 ${
            activeTab === "login"
              ? "text-slate-950 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2.5px] after:bg-slate-950"
              : "text-slate-400 hover:text-slate-700"
          }`}
        >
          ĐĂNG NHẬP
        </Link>

        {/* Tab Đăng ký */}
        <Link
          href="/register"
          className={`relative pb-3 text-sm font-bold uppercase tracking-wider transition-colors duration-150 ${
            activeTab === "register"
              ? "text-slate-950 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2.5px] after:bg-slate-950"
              : "text-slate-400 hover:text-slate-700"
          }`}
        >
          ĐĂNG KÝ
        </Link>
      </div>
    </div>
  );
}
