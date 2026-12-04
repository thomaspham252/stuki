"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export default function CatalogSeoSection() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <section className="w-full bg-[#f8fafc] border-t border-slate-200/80 py-10 sm:py-14">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
        {/* Title */}
        <h2 className="text-base sm:text-lg md:text-xl font-bold uppercase tracking-tight text-slate-900 mb-4">
          Quần Áo Nam Đẹp, Shop Thời Trang Nam Hàng Hiệu Cao Cấp
        </h2>

        {/* Content with Smooth Expand/Collapse */}
        <div
          className={`relative overflow-hidden text-xs sm:text-[13px] text-slate-600 leading-relaxed text-left transition-all duration-300 ${
            isExpanded ? "max-h-[2000px]" : "max-h-[110px]"
          }`}
        >
          <div className="space-y-3.5">
            <p>
              Thời trang nam ngày nay không chỉ đơn thuần là trang phục mặc thường ngày mà còn là tuyên ngôn về phong cách sống, sự chỉn chu và năng lượng tự tin của người đàn ông hiện đại. Tại <strong>STUKI</strong>, chúng tôi theo đuổi triết lý <em>Modern Urban &amp; TechDenim</em>, kết hợp sự bền bỉ của chất liệu cao cấp với kỹ thuật cắt may chuẩn form dáng người Việt.
            </p>
            <p>
              Tất cả các dòng sản phẩm từ <strong>Áo Thun Cotton</strong> thoáng mát, <strong>Áo Polo Len</strong> thanh lịch, <strong>Áo Khoác Varsity / Cardigan</strong> trong các bộ sưu tập Thu Đông mới nhất cho đến các mẫu <strong>Quần Jeans TechUrban®</strong> co giãn 4 chiều đều được kiểm duyệt tỉ mỉ qua từng đường may và nút bấm đồng.
            </p>
            <p>
              Dù bạn đang tìm kiếm set đồ năng động đi cà phê, dạo phố cùng bạn bè hay outfit lịch lãm nơi công sở, STUKI luôn mang đến trải nghiệm mua sắm trọn vẹn với chính sách đổi trả tận nhà trong 15 ngày, bảo hành form dáng trọn đời và tích điểm nâng hạng thành viên với vô vàn đặc quyền ưu đãi.
            </p>
          </div>

          {/* Fade gradient overlay when collapsed */}
          {!isExpanded && (
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#f8fafc] to-transparent pointer-events-none" />
          )}
        </div>

        {/* Toggle Button */}
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1.5 px-6 py-2 rounded-[4px] border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-800 shadow-2xs transition-colors cursor-pointer"
          >
            <span>{isExpanded ? "Thu gọn" : "Xem thêm"}</span>
            {isExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
