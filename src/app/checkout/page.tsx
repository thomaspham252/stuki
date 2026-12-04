import React from "react";
import type { Metadata } from "next";
import CheckoutView from "@/components/checkout/checkout-view";

export const metadata: Metadata = {
  title: "Thanh Toán Đơn Hàng | STUKI",
  description:
    "Hoàn tất đơn hàng thời trang nam STUKI với hình thức thanh toán chuyển khoản VietQR tự động qua SePay hoặc COD.",
};

export default function CheckoutPage() {
  return <CheckoutView />;
}
