"use client";

import React, { useState } from "react";
import { ProductDetailType } from "@/types/product";
import { Truck, RotateCcw, FileText, CheckCircle2 } from "lucide-react";

interface ProductTabsProps {
  product: ProductDetailType;
}

export default function ProductTabs({ product }: ProductTabsProps) {
  const [activeTab, setActiveTab] = useState<"description" | "shipping" | "exchange">(
    "description"
  );

  return (
    <div className="w-full mt-10 border-t border-zinc-200 pt-8">
      {/* Tab Headers */}
      <div className="flex items-center gap-6 sm:gap-8 border-b border-zinc-200">
        <button
          type="button"
          onClick={() => setActiveTab("description")}
          className={`relative pb-3 text-sm sm:text-base font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            activeTab === "description"
              ? "text-[#0B2A6F] after:absolute after:bottom-0 after:inset-x-0 after:h-0.5 after:bg-[#0B2A6F]"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          Mô tả
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("shipping")}
          className={`relative pb-3 text-sm sm:text-base font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            activeTab === "shipping"
              ? "text-[#0B2A6F] after:absolute after:bottom-0 after:inset-x-0 after:h-0.5 after:bg-[#0B2A6F]"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          Chính sách giao hàng
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("exchange")}
          className={`relative pb-3 text-sm sm:text-base font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            activeTab === "exchange"
              ? "text-[#0B2A6F] after:absolute after:bottom-0 after:inset-x-0 after:h-0.5 after:bg-[#0B2A6F]"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          Chính sách đổi hàng
        </button>
      </div>

      {/* Tab Body */}
      <div className="py-6 text-sm text-zinc-700 leading-relaxed">
        {/* TAB 1: MÔ TẢ SẢN PHẨM */}
        {activeTab === "description" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {product.description ? (
              <div
                className="text-zinc-600 max-w-4xl leading-relaxed [&>h3]:text-xs [&>h3]:font-black [&>h3]:uppercase [&>h3]:tracking-widest [&>h3]:text-[#0B2A6F] [&>h4]:mt-1 [&>h4]:text-lg [&>h4]:sm:text-xl [&>h4]:font-bold [&>h4]:text-zinc-950 [&>p]:mt-2 [&>p]:text-justify [&>p]:sm:text-left [&>ul]:mt-3 [&>ul]:space-y-1.5 [&>ul]:list-disc [&>ul]:list-inside"
                dangerouslySetInnerHTML={{ __html: product.description }}
              />
            ) : (
              <>
                <div>
                  <span className="text-xs font-black uppercase tracking-widest text-[#0B2A6F]">
                    {product.collectionName}
                  </span>
                  <h3 className="mt-1 text-lg sm:text-xl font-bold text-zinc-950">
                    {product.collectionTitle}
                  </h3>
                </div>

                {product.collectionDescription?.map((desc, i) => (
                  <p key={i} className="text-zinc-600 max-w-4xl text-justify sm:text-left">
                    {desc}
                  </p>
                ))}

                {product.productSummaryBullets && product.productSummaryBullets.length > 0 && (
                  <div className="pt-2">
                    <h4 className="font-bold text-zinc-900 mb-2">Đặc điểm nổi bật của sản phẩm:</h4>
                    <ul className="space-y-1.5 list-disc list-inside text-zinc-600">
                      {product.productSummaryBullets.map((bullet, idx) => (
                        <li key={idx}>
                          <span className="font-medium text-zinc-800">{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: CHÍNH SÁCH GIAO HÀNG */}
        {activeTab === "shipping" && (
          <div className="space-y-4 max-w-3xl animate-in fade-in duration-200">
            <div className="flex items-start gap-3 rounded-xl bg-blue-50/60 p-4 border border-blue-100">
              <Truck className="h-5 w-5 text-[#0B2A6F] shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-[#0B2A6F] text-base">Thời gian và chi phí vận chuyển</h4>
                <p className="mt-1 text-xs sm:text-sm text-zinc-600">
                  Đơn hàng được đóng gói cẩn thận trong hộp chống sốc chuyên dụng và giao hàng nhanh toàn quốc.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl border border-zinc-200 p-4 bg-white shadow-2xs">
                <span className="text-xs font-bold uppercase text-zinc-400">Nội thành TP.HCM &amp; Hà Nội</span>
                <p className="mt-1 text-base font-bold text-zinc-900">Giao trong 1 - 2 ngày làm việc</p>
                <p className="text-xs text-zinc-500 mt-1">Hỗ trợ giao hỏa tốc nhận trong 2 - 4 tiếng</p>
              </div>

              <div className="rounded-xl border border-zinc-200 p-4 bg-white shadow-2xs">
                <span className="text-xs font-bold uppercase text-zinc-400">Các tỉnh thành khác</span>
                <p className="mt-1 text-base font-bold text-zinc-900">Giao trong 2 - 4 ngày làm việc</p>
                <p className="text-xs text-zinc-500 mt-1">Giao tận tay qua Viettel Post / GHTK</p>
              </div>
            </div>

            <div className="rounded-xl bg-zinc-50 p-4 border border-zinc-200">
              <p className="font-semibold text-zinc-900 mb-1">Cước phí giao hàng:</p>
              <ul className="space-y-1 text-xs sm:text-sm text-zinc-600">
                <li>• <strong>MIỄN PHÍ VẬN CHUYỂN</strong> cho tất cả đơn hàng từ <strong>399.000đ</strong> trở lên.</li>
                <li>• Đồng giá <strong>25.000đ</strong> cho các đơn hàng dưới 399.000đ.</li>
                <li>• Khách hàng được quyền <strong>kiểm tra hàng trước khi thanh toán (đồng kiểm)</strong>.</li>
              </ul>
            </div>
          </div>
        )}

        {/* TAB 3: CHÍNH SÁCH ĐỔI HÀNG */}
        {activeTab === "exchange" && (
          <div className="space-y-4 max-w-3xl animate-in fade-in duration-200">
            <div className="flex items-start gap-3 rounded-xl bg-blue-50/60 p-4 border border-blue-100">
              <RotateCcw className="h-5 w-5 text-[#0B2A6F] shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-[#0B2A6F] text-base">Chính sách đổi hàng trong 30 ngày</h4>
                <p className="mt-1 text-xs sm:text-sm text-zinc-600">
                  Cam kết mang lại sự hài lòng tối đa. Hỗ trợ đổi size hoặc đổi mẫu tận nơi nhanh chóng.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm text-zinc-600 pt-1">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Thời hạn đổi hàng: <strong>30 ngày</strong> kể từ ngày bạn nhận được kiện hàng.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Điều kiện: Sản phẩm còn nguyên tem mác, thẻ bài, chưa qua sử dụng, chưa giặt ủi và không có mùi lạ.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Quy trình đổi tận nhà: Shipper sẽ mang sản phẩm mới đến tận nơi và nhận lại sản phẩm đổi, bạn không cần ra bưu cục.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Miễn phí 100% phí ship 2 chiều nếu sản phẩm bị lỗi sản xuất hoặc giao sai mẫu.</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

