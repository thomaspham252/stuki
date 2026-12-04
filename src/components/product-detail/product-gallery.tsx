"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";

interface ProductGalleryProps {
  images: string[];
  productName: string;
}

export default function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const containerRef = useRef<HTMLDivElement>(null);

  const activeImage = images[selectedIndex] || images[0];

  const handlePrev = () => {
    setSelectedIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNext = () => {
    setSelectedIndex((prev) => (prev + 1) % images.length);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const { left, top, width, height } = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setMousePos({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) });
  };

  return (
    <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 w-full">
      {/* CỘT THUMBNAIL DỌC (Desktop: dọc bên trái, Mobile: dải ngang bên dưới) */}
      <div className="flex sm:flex-col gap-2 overflow-x-auto sm:overflow-y-auto sm:max-h-[580px] scrollbar-none py-1 sm:py-0 shrink-0">
        {images.map((img, idx) => {
          const isActive = idx === selectedIndex;
          return (
            <button
              key={`${img}-${idx}`}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              onMouseEnter={() => setSelectedIndex(idx)}
              className={`relative h-16 w-14 sm:h-20 sm:w-16 shrink-0 rounded-md overflow-hidden transition-all cursor-pointer bg-zinc-100 ${
                isActive
                  ? "ring-2 ring-[#0B2A6F] border-2 border-white shadow-xs scale-102"
                  : "border border-zinc-200 opacity-75 hover:opacity-100 hover:border-zinc-400"
              }`}
              aria-label={`Xem ảnh ${idx + 1}`}
            >
              <Image
                src={img}
                alt={`${productName} thumbnail ${idx + 1}`}
                fill
                sizes="80px"
                className="object-cover object-center"
              />
            </button>
          );
        })}
      </div>

      {/* KHUNG ẢNH CHÍNH KÍCH THƯỚC LỚN */}
      <div
        ref={containerRef}
        onMouseEnter={() => setIsZoomed(true)}
        onMouseLeave={() => setIsZoomed(false)}
        onMouseMove={handleMouseMove}
        className="relative aspect-3/4 flex-1 w-full overflow-hidden rounded-xl bg-zinc-50 border border-zinc-200/80 group select-none cursor-crosshair shadow-2xs"
      >
        <Image
          src={activeImage}
          alt={productName}
          fill
          priority
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 600px"
          className={`object-cover object-center transition-transform duration-300 ${
            isZoomed ? "scale-150" : "scale-100"
          }`}
          style={
            isZoomed
              ? {
                  transformOrigin: `${mousePos.x}% ${mousePos.y}%`,
                }
              : undefined
          }
        />

        {/* Nút lướt ảnh sang trái */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
          aria-label="Ảnh trước"
          className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-[6px] bg-white/90 text-zinc-800 shadow-md transition-all hover:bg-[#0B2A6F] hover:text-white cursor-pointer opacity-80 sm:opacity-0 sm:group-hover:opacity-100"
        >
          <ChevronLeft className="h-5 w-5 stroke-[2.5]" />
        </button>

        {/* Nút lướt ảnh sang phải */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          aria-label="Ảnh tiếp theo"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-[6px] bg-white/90 text-zinc-800 shadow-md transition-all hover:bg-[#0B2A6F] hover:text-white cursor-pointer opacity-80 sm:opacity-0 sm:group-hover:opacity-100"
        >
          <ChevronRight className="h-5 w-5 stroke-[2.5]" />
        </button>

        {/* Huy hiệu chỉ dẫn Zoom góc dưới */}
        <div className="absolute bottom-3 right-3 z-10 hidden sm:flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
          <ZoomIn className="h-3.5 w-3.5" />
          Rê chuột để phóng to
        </div>

        {/* Chỉ số ảnh hiện tại */}
        <div className="absolute bottom-3 left-3 z-10 flex items-center rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-bold text-zinc-800 shadow-xs pointer-events-none">
          {selectedIndex + 1} / {images.length}
        </div>
      </div>
    </div>
  );
}

