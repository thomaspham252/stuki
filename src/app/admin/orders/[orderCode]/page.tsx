import { Suspense } from "react";
import type { Metadata } from "next";
import AdminOrderDetailView from "@/components/admin/admin-order-detail-view";

export const metadata: Metadata = {
  title: "Chi tiết đơn hàng | Admin STUKI",
  description: "Chi tiết và xử lý trạng thái đơn hàng trong trang quản trị STUKI.",
};

async function AdminOrderDetailLoader({
  params,
}: {
  params: Promise<{ orderCode: string }>;
}) {
  const { orderCode } = await params;
  return <AdminOrderDetailView orderCode={decodeURIComponent(orderCode)} />;
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ orderCode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="w-full bg-[#f8fafc] min-h-[calc(100vh-64px)] py-12 px-4 text-center text-sm text-slate-500">
          Đang tải chi tiết đơn hàng...
        </div>
      }
    >
      <AdminOrderDetailLoader params={params} />
    </Suspense>
  );
}
