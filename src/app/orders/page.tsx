import type { Metadata } from "next";
import GuestOrdersView from "@/components/orders/guest-orders-view";

export const metadata: Metadata = {
  title: "Đơn hàng của tôi | STUKI",
  description: "Xem danh sách đơn hàng đã đặt trên trình duyệt hiện tại.",
};

export default function GuestOrdersPage() {
  return <GuestOrdersView />;
}
