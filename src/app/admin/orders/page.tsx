import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import AdminOrdersView from "@/components/admin/admin-orders-view";

export const metadata: Metadata = {
  title: "Quản lý đơn hàng | Admin STUKI",
  description: "Trang quản trị đơn hàng và đối soát thanh toán SePay của STUKI.",
};

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#0B2A6F]" />
        </div>
      }
    >
      <AdminOrdersView />
    </Suspense>
  );
}
