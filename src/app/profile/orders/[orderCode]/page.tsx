import { Suspense } from "react";
import type { Metadata } from "next";
import OrderDetailView from "@/components/profile/order-detail-view";

export const metadata: Metadata = {
  title: "Chi tiết đơn hàng | STUKI",
  description: "Theo dõi tiến trình, thanh toán và chi tiết đơn hàng tại STUKI.",
};

async function OrderDetailLoader({
  params,
}: {
  params: Promise<{ orderCode: string }>;
}) {
  const { orderCode } = await params;
  return <OrderDetailView orderCode={decodeURIComponent(orderCode)} />;
}

export default function OrderDetailPage({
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
      <OrderDetailLoader params={params} />
    </Suspense>
  );
}
