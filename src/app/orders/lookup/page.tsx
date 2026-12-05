import type { Metadata } from "next";
import OrderLookupView from "@/components/orders/order-lookup-view";

export const metadata: Metadata = {
  title: "Tra cứu đơn hàng | STUKI",
  description: "Tra cứu tiến độ đơn hàng STUKI bằng mã đơn và số điện thoại.",
};

export default function OrderLookupPage() {
  return <OrderLookupView />;
}
