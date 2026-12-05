"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCartStore } from "@/stores/use-cart-store";
import { ProfileAddress, ProvinceOption, WardOption } from "@/types/profile";
import { OrderResponse } from "@/types/order";
import {
  fetchMyAddresses,
  fetchProvinces,
  fetchWardsByProvince,
} from "@/lib/locations-api";
import {
  createOrder,
  fetchOrderByCode,
  fetchShippingConfig,
} from "@/lib/orders-api";
import {
  ShoppingBag,
  Truck,
  ChevronRight,
  Minus,
  Plus,
  X,
  QrCode,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  Copy,
  Check,
  MapPin,
  Clock,
} from "lucide-react";

const DEFAULT_FREESHIP_THRESHOLD = 399000;
const DEFAULT_SHIPPING_FEE = 30000;

type PaymentMethod = "cod" | "sepay";

export default function CheckoutView() {
  const {
    items,
    totalQuantity,
    subtotal,
    hasWarnings,
    isLoading,
    pendingVariantId,
    error: cartError,
    fetchCart,
    updateQuantity,
    removeItem,
    clearError,
  } = useCartStore();

  // Locations & saved addresses state
  const [provinces, setProvinces] = useState<ProvinceOption[]>([]);
  const [wards, setWards] = useState<WardOption[]>([]);
  const [isLoadingWards, setIsLoadingWards] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<ProfileAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | "new">("new");

  // Form state (2-level: Province -> Ward, no District)
  const [agreePolicy, setAgreePolicy] = useState(true);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [provinceCode, setProvinceCode] = useState("");
  const [wardCode, setWardCode] = useState("");
  const [note, setNote] = useState("");

  // Payment & Voucher state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [sepayEnabled, setSepayEnabled] = useState(false);
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherNotice, setVoucherNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Server shipping config
  const [freeshipThreshold, setFreeshipThreshold] = useState(DEFAULT_FREESHIP_THRESHOLD);
  const [shippingFeeConfig, setShippingFeeConfig] = useState(DEFAULT_SHIPPING_FEE);

  // Payment confirmation modals & order state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<OrderResponse | null>(null);
  const [sepayModalOpen, setSepayModalOpen] = useState(false);
  const [codSuccessOpen, setCodSuccessOpen] = useState(false);
  const [copiedTransfer, setCopiedTransfer] = useState(false);
  const [countdownText, setCountdownText] = useState<string>("15:00");
  const idempotencyKeyRef = useRef<string | null>(null);

  const loadWardsForProvince = useCallback(async (pCode: string) => {
    if (!pCode) {
      setWards([]);
      return;
    }
    setIsLoadingWards(true);
    try {
      const list = await fetchWardsByProvince(pCode);
      setWards(list);
    } catch {
      setWards([]);
    } finally {
      setIsLoadingWards(false);
    }
  }, []);

  const applySavedAddress = useCallback(
    async (addr: ProfileAddress) => {
      setSelectedAddressId(addr.id);
      setFullName(addr.recipient_name);
      setPhone(addr.phone);
      setAddress(addr.address_line);
      setProvinceCode(addr.province_code);
      setWardCode(addr.ward_code);
      await loadWardsForProvince(addr.province_code);
    },
    [loadWardsForProvince]
  );

  useEffect(() => {
    void fetchCart();

    let mounted = true;
    Promise.all([
      fetchProvinces(),
      fetchMyAddresses(),
      fetchShippingConfig().catch(() => null),
    ])
      .then(async ([provList, addrResult, shipCfg]) => {
        if (!mounted) return;
        setProvinces(provList);
        if (shipCfg) {
          setFreeshipThreshold(shipCfg.freeship_threshold);
          setShippingFeeConfig(shipCfg.default_shipping_fee);
          const isSepay = Boolean(shipCfg.sepay_enabled);
          setSepayEnabled(isSepay);
          if (!isSepay) {
            setPaymentMethod("cod");
          }
        }
        if (addrResult.authenticated && addrResult.addresses.length > 0) {
          setSavedAddresses(addrResult.addresses);
          const defaultAddr =
            addrResult.addresses.find((a) => a.is_default) ??
            addrResult.addresses[0];
          await applySavedAddress(defaultAddr);
        }
      })
      .catch(() => {
        // Ignore silent init errors
      });

    return () => {
      mounted = false;
    };
  }, [fetchCart, applySavedAddress]);

  // Display-only countdown timer & polling for active SePay order
  useEffect(() => {
    if (
      !sepayModalOpen ||
      !createdOrder ||
      createdOrder.payment_method !== "sepay" ||
      createdOrder.payment_status !== "unpaid" ||
      createdOrder.order_status !== "pending"
    ) {
      return;
    }

    const updateTimer = () => {
      if (!createdOrder.payment_expires_at) {
        setCountdownText("15:00");
        return;
      }
      const diffMs = new Date(createdOrder.payment_expires_at).getTime() - Date.now();
      if (diffMs <= 0) {
        setCountdownText("00:00");
        return;
      }
      const totalSec = Math.floor(diffMs / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      setCountdownText(
        `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
      );
    };

    updateTimer();
    const timerId = setInterval(updateTimer, 1000);
    const pollId = setInterval(() => {
      fetchOrderByCode(createdOrder.order_code)
        .then((latest) => {
          setCreatedOrder(latest);
        })
        .catch(() => {
          // Ignore transient poll errors
        });
    }, 5000);

    return () => {
      clearInterval(timerId);
      clearInterval(pollId);
    };
  }, [sepayModalOpen, createdOrder]);

  const isFreeShip = subtotal >= freeshipThreshold || subtotal === 0;
  const shippingCost = isFreeShip ? 0 : shippingFeeConfig;
  const remainingForFreeship = Math.max(0, freeshipThreshold - subtotal);
  const freeshipProgress =
    freeshipThreshold > 0 ? Math.min(100, (subtotal / freeshipThreshold) * 100) : 100;
  const finalTotal = subtotal + shippingCost;

  const formatVnd = (val: number) =>
    new Intl.NumberFormat("vi-VN").format(val) + "₫";

  const handleProvinceChange = async (val: string) => {
    setSelectedAddressId("new");
    setProvinceCode(val);
    setWardCode(""); // Đổi tỉnh thì xóa phường/xã đã chọn
    await loadWardsForProvince(val);
  };

  const handleSelectSavedAddress = async (val: string) => {
    if (val === "new") {
      setSelectedAddressId("new");
      setFullName("");
      setPhone("");
      setAddress("");
      setProvinceCode("");
      setWardCode("");
      setWards([]);
      return;
    }
    const found = savedAddresses.find((a) => a.id === Number(val));
    if (found) {
      await applySavedAddress(found);
    }
  };

  const handleApplyVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim()) {
      setVoucherNotice("Vui lòng nhập mã giảm giá.");
      return;
    }
    setVoucherNotice(
      `Mã "${voucherCode.trim().toUpperCase()}" sẽ được xác thực khi kết nối API khuyến mãi.`
    );
  };

  const handleCheckoutSubmit = async () => {
    setFormError(null);

    if (items.length === 0) {
      setFormError("Giỏ hàng của bạn đang trống. Vui lòng thêm sản phẩm trước khi thanh toán.");
      return;
    }

    if (hasWarnings) {
      setFormError("Giỏ hàng có sản phẩm vượt tồn kho hoặc ngừng bán. Vui lòng điều chỉnh trước khi thanh toán.");
      return;
    }

    if (!agreePolicy) {
      setFormError("Vui lòng đồng ý với chính sách bảo vệ người dùng của STUKI.");
      return;
    }

    if (!fullName.trim() || !phone.trim() || !address.trim() || !provinceCode || !wardCode) {
      setFormError("Vui lòng điền đầy đủ Họ tên, Số điện thoại, Địa chỉ, Tỉnh/Thành và Phường/Xã.");
      return;
    }

    if (!/^0[35789]\d{8}$/.test(phone.trim())) {
      setFormError("Số điện thoại Việt Nam không hợp lệ (cần đúng 10 chữ số, bắt đầu bằng 03/05/07/08/09).");
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    setIsSubmitting(true);
    try {
      const order = await createOrder(
        {
          recipient_name: fullName.trim(),
          phone: phone.trim(),
          address_line: address.trim(),
          province_code: provinceCode,
          ward_code: wardCode,
          note: note.trim() || undefined,
          payment_method: paymentMethod,
        },
        idempotencyKeyRef.current
      );

      idempotencyKeyRef.current = null;
      setCreatedOrder(order);
      await fetchCart();

      if (order.payment_method === "sepay") {
        setSepayModalOpen(true);
      } else {
        setCodSuccessOpen(true);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Không thể tạo đơn hàng. Vui lòng thử lại."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyTransferContent = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedTransfer(true);
    setTimeout(() => setCopiedTransfer(false), 2000);
  };

  return (
    <div className="w-full min-h-screen bg-white pb-28">
      {/* Breadcrumb */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 text-xs text-slate-500 border-b border-slate-100">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5">
          <Link href="/" className="hover:text-slate-900 transition-colors">
            Trang chủ
          </Link>
          <span className="text-slate-300">/</span>
          <Link href="/products" className="hover:text-slate-900 transition-colors">
            Sản phẩm
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-800">Thanh toán</span>
        </nav>
      </div>

      {/* Main 2-Column Checkout Layout */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* ============================================================
              LEFT COLUMN (7 cols): THÔNG TIN ĐƠN HÀNG, VẬN CHUYỂN & SEPAY
              ============================================================ */}
          <div className="lg:col-span-7 space-y-8">
            {/* 1. Thông tin đơn hàng */}
            <section>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                Thông tin đơn hàng
              </h1>

              {/* Policy Checkbox */}
              <label className="mt-3 flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreePolicy}
                  onChange={(e) => setAgreePolicy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded-[3px] border-slate-300 text-[#0A1F44] focus:ring-[#0A1F44] cursor-pointer"
                />
                <span>
                  Bằng việc tích chọn, bạn đồng ý với các chính sách bảo vệ người dùng của STUKI{" "}
                  <Link href="#chinh-sach" className="font-semibold text-slate-900 underline">
                    Tại đây
                  </Link>
                </span>
              </label>

              {/* Saved Addresses Selector (when logged in and has saved addresses) */}
              {savedAddresses.length > 0 && (
                <div className="mt-4 rounded-[6px] border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-2">
                    <MapPin className="h-3.5 w-3.5 text-[#0A1F44]" />
                    <span>Chọn từ sổ địa chỉ của bạn</span>
                  </div>
                  <select
                    value={String(selectedAddressId)}
                    onChange={(e) => void handleSelectSavedAddress(e.target.value)}
                    className="w-full h-10 px-3 rounded-[6px] border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#0A1F44]"
                  >
                    {savedAddresses.map((addr) => (
                      <option key={addr.id} value={String(addr.id)}>
                        {addr.recipient_name} ({addr.phone}) — {addr.address_line}, {addr.ward_name}, {addr.province_name}
                        {addr.is_default ? " [Mặc định]" : ""}
                      </option>
                    ))}
                    <option value="new">+ Nhập địa chỉ giao hàng khác</option>
                  </select>
                </div>
              )}

              {/* Shipping Form (2-level: Province -> Ward, no District) */}
              <div className="mt-4 space-y-3">
                {/* Hàng 1: Họ và tên + Số điện thoại (2 cột như layout mẫu) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Họ và tên"
                    className="w-full h-11 px-3.5 rounded-[6px] border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0A1F44] focus:ring-1 focus:ring-[#0A1F44] transition-colors"
                  />

                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Số điện thoại"
                    className="w-full h-11 px-3.5 rounded-[6px] border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0A1F44] focus:ring-1 focus:ring-[#0A1F44] transition-colors"
                  />
                </div>

                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Địa chỉ (Số nhà, tên đường...)"
                  className="w-full h-11 px-3.5 rounded-[6px] border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0A1F44] focus:ring-1 focus:ring-[#0A1F44] transition-colors"
                />

                {/* 2-Column Select Row: Tỉnh/Thành phố -> Phường/Xã */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={provinceCode}
                    onChange={(e) => void handleProvinceChange(e.target.value)}
                    className="w-full h-11 px-3 rounded-[6px] border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-[#0A1F44] focus:ring-1 focus:ring-[#0A1F44] transition-colors"
                  >
                    <option value="">Chọn tỉnh/thành phố</option>
                    {provinces.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.full_name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={wardCode}
                    disabled={!provinceCode || isLoadingWards}
                    onChange={(e) => setWardCode(e.target.value)}
                    className="w-full h-11 px-3 rounded-[6px] border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none focus:border-[#0A1F44] focus:ring-1 focus:ring-[#0A1F44] transition-colors"
                  >
                    <option value="">
                      {isLoadingWards ? "Đang tải phường/xã..." : "Chọn Phường/xã"}
                    </option>
                    {wards.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ví dụ: giao hàng giờ hành chính"
                  className="w-full h-11 px-3.5 rounded-[6px] border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0A1F44] focus:ring-1 focus:ring-[#0A1F44] transition-colors"
                />
              </div>
            </section>

            {/* 2. Phương thức vận chuyển */}
            <section>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 mb-3">
                Phương thức vận chuyển
              </h2>

              <div className="flex items-center justify-between rounded-[6px] border-2 border-[#0A1F44] bg-white px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#0A1F44]">
                    <span className="h-2 w-2 rounded-full bg-[#0A1F44]" />
                  </span>
                  <Truck className="h-5 w-5 text-[#0A1F44]" />
                  <span className="text-xs sm:text-sm font-semibold text-slate-800">
                    {isFreeShip ? "Freeship đơn hàng" : "Giao hàng tiêu chuẩn toàn quốc"}
                  </span>
                </div>
                <span className="text-xs sm:text-sm font-bold text-[#0A1F44] tabular-nums">
                  {isFreeShip ? "Miễn phí" : formatVnd(shippingCost)}
                </span>
              </div>
            </section>

            {/* 3. Hình thức thanh toán (COD & SePay) */}
            <section>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 mb-3">
                Hình thức thanh toán
              </h2>

              <div className="space-y-3">
                {/* Option 1: SePay VietQR (only shown when enabled on server) */}
                {sepayEnabled && (
                <div
                  onClick={() => setPaymentMethod("sepay")}
                  className={`rounded-[6px] border transition-all cursor-pointer overflow-hidden ${
                    paymentMethod === "sepay"
                      ? "border-2 border-[#0A1F44] bg-white shadow-2xs"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                          paymentMethod === "sepay"
                            ? "border-[#0A1F44]"
                            : "border-slate-300"
                        }`}
                      >
                        {paymentMethod === "sepay" && (
                          <span className="h-2 w-2 rounded-full bg-[#0A1F44]" />
                        )}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#0B4DBB] px-2 py-0.5 text-[11px] font-bold tracking-wider text-white">
                        <QrCode className="h-3.5 w-3.5" />
                        SEPAY
                      </span>

                      <span className="text-xs sm:text-sm font-semibold text-slate-800">
                        Chuyển khoản ngân hàng qua SePay (VietQR 24/7)
                      </span>
                    </div>

                    <span className="hidden sm:inline-block rounded-[4px] bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Xác nhận tự động
                    </span>
                  </div>

                  {paymentMethod === "sepay" && (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 space-y-1">
                      <p>- Quét mã VietQR bằng ứng dụng ngân hàng bất kỳ, tự động đối soát qua SePay.</p>
                      <p>- Miễn phí giao dịch, đơn hàng được ưu tiên xử lý ngay sau khi chuyển khoản.</p>
                    </div>
                  )}
                </div>
                )}

                {/* Option 2: COD */}
                <div
                  onClick={() => setPaymentMethod("cod")}
                  className={`rounded-[6px] border transition-all cursor-pointer overflow-hidden ${
                    paymentMethod === "cod"
                      ? "border-2 border-[#0A1F44] bg-white shadow-2xs"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-3 px-4 py-3.5">
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                        paymentMethod === "cod"
                          ? "border-[#0A1F44]"
                          : "border-slate-300"
                      }`}
                    >
                      {paymentMethod === "cod" && (
                        <span className="h-2 w-2 rounded-full bg-[#0A1F44]" />
                      )}
                    </span>

                    <span className="inline-flex items-center rounded-[4px] bg-[#0A1F44] px-2 py-0.5 text-[11px] font-bold tracking-wider text-white">
                      COD
                    </span>

                    <span className="text-xs sm:text-sm font-semibold text-slate-800">
                      Thanh toán khi giao hàng (COD)
                    </span>
                  </div>

                  {paymentMethod === "cod" && (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 space-y-1">
                      <p>- Khách hàng được kiểm tra hàng trước khi nhận hàng.</p>
                      <p>- Freeship đơn từ 399K</p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* ============================================================
              RIGHT COLUMN (5 cols): GIỎ HÀNG, VOUCHER & TỔNG TIỀN
              ============================================================ */}
          <div className="lg:col-span-5 space-y-6">
            {/* Cart Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#0A1F44]" />
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  Giỏ hàng
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {totalQuantity} Sản phẩm
              </span>
            </div>

            {/* Freeship Progress Banner */}
            <div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 mb-2">
                <div
                  className="h-full bg-[#0B4DBB] transition-all duration-300"
                  style={{ width: `${freeshipProgress}%` }}
                />
              </div>
              <Link
                href="/products"
                className="flex items-center justify-between rounded-[6px] bg-[#1E4FD8] px-3.5 py-2.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#163eb0] transition-colors"
              >
                <span>
                  {isFreeShip && totalQuantity > 0
                    ? "Đơn hàng của bạn đã đủ điều kiện Miễn phí vận chuyển (Freeship)!"
                    : `Mua thêm ${formatVnd(remainingForFreeship)} để được miễn phí vận chuyển toàn quốc!`}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 ml-2" />
              </Link>
            </div>

            {/* Error or Warning Banners */}
            {cartError && (
              <div className="flex items-start justify-between gap-2 rounded-[6px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{cartError}</span>
                </div>
                <button
                  type="button"
                  onClick={clearError}
                  className="text-rose-500 hover:text-rose-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {hasWarnings && (
              <div className="flex items-start gap-2 rounded-[6px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <span>
                  Có sản phẩm trong giỏ đã thay đổi tồn kho hoặc ngừng bán. Vui lòng điều chỉnh trước khi thanh toán.
                </span>
              </div>
            )}

            {/* Real Cart Items List from PostgreSQL */}
            <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
              {isLoading && items.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                  <Loader2 className="h-6 w-6 animate-spin text-[#0A1F44]" />
                  <span className="text-xs">Đang tải giỏ hàng...</span>
                </div>
              ) : items.length === 0 ? (
                <div className="py-12 text-center">
                  <ShoppingBag className="mx-auto h-10 w-10 text-slate-300 mb-2" />
                  <p className="text-sm font-semibold text-slate-700">
                    Giỏ hàng của bạn đang trống
                  </p>
                  <Link
                    href="/products"
                    className="mt-3 inline-flex items-center justify-center rounded-[6px] bg-[#0A1F44] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1E4FD8] transition-colors"
                  >
                    Chọn sản phẩm ngay
                  </Link>
                </div>
              ) : (
                items.map((item) => {
                  const isAnyMutating = pendingVariantId !== null;
                  const canIncrease =
                    item.is_available &&
                    item.quantity < item.stock &&
                    !isAnyMutating;

                  return (
                    <div key={item.variant_id} className="py-4 flex gap-3.5">
                      {/* Thumbnail */}
                      <Link
                        href={`/products/${item.product_slug}`}
                        className="relative h-24 w-20 shrink-0 rounded-[6px] overflow-hidden bg-slate-100 border border-slate-200/70"
                      >
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.product_name}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <ShoppingBag className="h-5 w-5" />
                          </div>
                        )}
                      </Link>

                      {/* Info & Stepper */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/products/${item.product_slug}`}
                              className="text-xs sm:text-sm font-medium text-slate-900 hover:text-[#1E4FD8] line-clamp-2"
                            >
                              {item.product_name}
                            </Link>
                            <button
                              type="button"
                              disabled={isAnyMutating}
                              onClick={() => void removeItem(item.variant_id)}
                              aria-label={`Xóa ${item.product_name}`}
                              className="text-slate-400 hover:text-rose-600 transition-colors shrink-0 disabled:opacity-40 cursor-pointer"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <span className="inline-block rounded-[4px] border border-rose-300 bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600">
                              Đổi ý 15 ngày
                            </span>
                            <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-[4px]">
                              {item.color_name} / {item.size}
                            </span>
                          </div>

                          {!item.is_available && item.warning && (
                            <p className="mt-1.5 text-[11px] font-semibold text-amber-700">
                              {item.warning}
                            </p>
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-[4px] border border-slate-200 bg-white">
                            <button
                              type="button"
                              disabled={isAnyMutating}
                              onClick={() =>
                                void updateQuantity(item.variant_id, item.quantity - 1)
                              }
                              className="px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              aria-label="Giảm số lượng"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[26px] text-center text-xs font-bold text-slate-900 tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={!canIncrease}
                              onClick={() =>
                                void updateQuantity(item.variant_id, item.quantity + 1)
                              }
                              className="px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              aria-label="Tăng số lượng"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="text-xs sm:text-sm font-semibold text-slate-900 tabular-nums">
                            {formatVnd(item.line_total)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Voucher Input Section */}
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-3">
                Ưu Đãi Dành Cho Bạn (Only Online)
              </h3>
              <form onSubmit={handleApplyVoucher} className="flex gap-2">
                <input
                  type="text"
                  value={voucherCode}
                  onChange={(e) => {
                    setVoucherCode(e.target.value);
                    setVoucherNotice(null);
                  }}
                  placeholder="Nhập mã giảm giá"
                  className="flex-1 h-10 px-3 rounded-[6px] border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0A1F44]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 sm:px-5 rounded-[6px] bg-[#0A1F44] hover:bg-[#1E4FD8] text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                >
                  Áp dụng Voucher
                </button>
              </form>
              {voucherNotice && (
                <p className="mt-2 text-[11px] font-medium text-slate-600">
                  {voucherNotice}
                </p>
              )}
            </div>

            {/* Order Totals Summary */}
            <div className="space-y-2.5 pt-3 border-t border-slate-200 text-xs sm:text-[13px]">
              <div className="flex items-start justify-between text-slate-600">
                <span>Tạm tính:</span>
                <div className="text-right">
                  <span className="font-semibold text-slate-900 tabular-nums block">
                    {formatVnd(subtotal)}
                  </span>
                  <span className="text-[11px] text-rose-500">Tiết kiệm: 0₫</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Phí vận chuyển:</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {isFreeShip ? "Miễn phí" : formatVnd(shippingCost)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Voucher giảm giá:</span>
                <span className="font-semibold text-slate-900 tabular-nums">0₫</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Chương trình khách hàng thân thiết:</span>
                <span className="font-semibold text-slate-900 tabular-nums">0₫</span>
              </div>
              <div className="flex items-start justify-between pt-3 border-t border-slate-200 text-sm sm:text-base">
                <span className="font-bold text-slate-900">Tổng:</span>
                <div className="text-right">
                  <span className="text-base sm:text-lg font-bold text-[#0A1F44] tabular-nums block">
                    {formatVnd(finalTotal)}
                  </span>
                  <span className="text-[11px] text-rose-500">
                    (Đã giảm 0₫ trên giá gốc)
                  </span>
                </div>
              </div>
            </div>

            {formError && (
              <div className="rounded-[6px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {formError}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================
          STICKY BOTTOM CHECKOUT BAR (MATCHING SCREENSHOT)
          ============================================================ */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-xs shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          {/* Left: Selected Payment Summary */}
          <div className="flex items-center gap-3 min-w-0">
            {paymentMethod === "sepay" ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#0B4DBB] px-2.5 py-1 text-[11px] font-black tracking-wider text-white shrink-0">
                  <QrCode className="h-3.5 w-3.5" />
                  SEPAY
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-slate-700 truncate">
                  Chuyển khoản ngân hàng qua SePay (VietQR 24/7)
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center rounded-[4px] bg-[#0A1F44] px-2.5 py-1 text-[11px] font-black tracking-wider text-white shrink-0">
                  COD
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-slate-700 truncate">
                  Thanh toán khi giao hàng (COD)
                </span>
              </>
            )}
          </div>

          {/* Right: Total & Submit CTA */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                {formatVnd(finalTotal)}
              </div>
              <div className="text-[11px] text-slate-500">
                {isFreeShip ? "Freeship" : `Phí ship: ${formatVnd(shippingCost)}`}
              </div>
            </div>

            <button
              type="button"
              disabled={items.length === 0 || hasWarnings || pendingVariantId !== null || isSubmitting}
              onClick={() => void handleCheckoutSubmit()}
              className="h-11 px-6 sm:px-9 rounded-[6px] bg-[#0A1F44] hover:bg-[#1E4FD8] text-white text-xs sm:text-sm font-bold tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-2"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isSubmitting ? "Đang xử lý..." : "Thanh toán"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================
          SEPAY VIETQR PAYMENT MODAL
          ============================================================ */}
      {sepayModalOpen && createdOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setSepayModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-[8px] bg-white p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSepayModalOpen(false)}
              className="absolute right-4 top-4 rounded-[4px] p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#0B4DBB] px-2.5 py-1 text-xs font-black text-white">
                <QrCode className="h-4 w-4" />
                SEPAY VIETQR
              </span>
              <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                <ShieldCheck className="h-4 w-4" />
                Đối soát tự động 24/7
              </span>
            </div>

            {createdOrder.payment_status === "paid" ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600 mb-3" />
                <h3 className="text-base font-bold text-slate-900">
                  Thanh toán thành công!
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Đơn hàng <strong className="font-mono text-slate-900">#{createdOrder.order_code}</strong>{" "}
                  đã được xác nhận thanh toán{" "}
                  <strong className="text-[#0B4DBB]">{formatVnd(createdOrder.total_amount)}</strong>.
                </p>
              </div>
            ) : createdOrder.order_status === "cancelled" ||
              createdOrder.payment_status === "expired" ? (
              <div className="py-6 text-center">
                <AlertTriangle className="mx-auto h-14 w-14 text-rose-500 mb-3" />
                <h3 className="text-base font-bold text-slate-900">
                  Đơn hàng đã hết hạn thanh toán
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Đơn hàng <strong className="font-mono text-slate-900">#{createdOrder.order_code}</strong>{" "}
                  đã quá thời hạn chuyển khoản và được hủy tự động. Vui lòng đặt đơn mới nếu bạn vẫn muốn mua sản phẩm.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    Quét mã QR để thanh toán
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-[4px] bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-bold text-amber-800 tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    {countdownText}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Mã đơn: <strong className="font-mono text-slate-800">#{createdOrder.order_code}</strong>. Hệ thống tự động xác nhận ngay khi nhận được chuyển khoản.
                </p>

                <div className="mt-4 rounded-[6px] border border-slate-200 bg-slate-50 p-4 text-center">
                  {createdOrder.sepay_qr?.qr_url ? (
                    <div className="mx-auto inline-block rounded-[6px] border border-slate-200 bg-white p-2">
                      <Image
                        src={createdOrder.sepay_qr.qr_url}
                        alt={`VietQR ${createdOrder.order_code}`}
                        width={176}
                        height={176}
                        unoptimized
                        className="h-44 w-44 object-contain"
                      />
                    </div>
                  ) : (
                    <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-[6px] border-2 border-dashed border-[#0B4DBB]/40 bg-white">
                      <QrCode className="h-24 w-24 text-[#0A1F44]" strokeWidth={1.5} />
                    </div>
                  )}

                  {createdOrder.sepay_qr && (
                    <div className="mt-3 space-y-1 text-xs text-slate-600">
                      {createdOrder.sepay_qr.bank_code && (
                        <div>
                          Ngân hàng:{" "}
                          <strong className="text-slate-900">{createdOrder.sepay_qr.bank_code}</strong>
                        </div>
                      )}
                      {createdOrder.sepay_qr.account_number && (
                        <div>
                          Số tài khoản:{" "}
                          <strong className="font-mono text-slate-900">
                            {createdOrder.sepay_qr.account_number}
                          </strong>
                        </div>
                      )}
                      {createdOrder.sepay_qr.account_name && (
                        <div>
                          Chủ tài khoản:{" "}
                          <strong className="text-slate-900">{createdOrder.sepay_qr.account_name}</strong>
                        </div>
                      )}
                    </div>
                  )}

                  <p className="mt-2.5 text-xs font-bold text-slate-700">
                    Số tiền cần thanh toán:{" "}
                    <span className="text-base font-black text-[#0B4DBB] tabular-nums">
                      {formatVnd(createdOrder.total_amount)}
                    </span>
                  </p>
                  <div className="mt-2 inline-flex items-center gap-2 rounded-[4px] bg-white border border-slate-200 px-3 py-1.5 text-xs">
                    <span className="text-slate-500">Nội dung CK:</span>
                    <strong className="font-mono text-slate-900">
                      {createdOrder.sepay_qr?.transfer_content || createdOrder.order_code}
                    </strong>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyTransferContent(
                          createdOrder.sepay_qr?.transfer_content || createdOrder.order_code
                        )
                      }
                      className="text-[#0B4DBB] hover:text-[#0A1F44] cursor-pointer"
                      title="Sao chép nội dung"
                    >
                      {copiedTransfer ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="mt-5 flex gap-2.5">
              <Link
                href={`/profile/orders/${encodeURIComponent(createdOrder.order_code)}`}
                className="w-1/2 h-10 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center justify-center"
              >
                Xem đơn hàng
              </Link>
              <button
                type="button"
                onClick={() => setSepayModalOpen(false)}
                className="w-1/2 h-10 rounded-[6px] bg-[#0A1F44] hover:bg-[#1E4FD8] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          COD CONFIRMATION MODAL
          ============================================================ */}
      {codSuccessOpen && createdOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setCodSuccessOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-[8px] bg-white p-6 shadow-2xl border border-slate-200 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 mb-3" />
            <h3 className="text-base font-bold text-slate-900">
              Đặt hàng thành công (COD)
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Mã đơn hàng:{" "}
              <strong className="font-mono text-slate-900">#{createdOrder.order_code}</strong>
              <br />
              Người nhận: <strong>{createdOrder.recipient_name}</strong> ({createdOrder.phone})
              <br />
              Địa chỉ: {createdOrder.address_line}, {createdOrder.ward_name},{" "}
              {createdOrder.province_name}
              <br />
              Tổng thanh toán khi nhận hàng:{" "}
              <strong className="text-[#0A1F44]">{formatVnd(createdOrder.total_amount)}</strong>
            </p>
            <div className="mt-5 flex gap-2.5">
              <Link
                href={`/profile/orders/${encodeURIComponent(createdOrder.order_code)}`}
                className="w-1/2 h-10 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center justify-center"
              >
                Xem đơn hàng
              </Link>
              <button
                type="button"
                onClick={() => setCodSuccessOpen(false)}
                className="w-1/2 h-10 rounded-[6px] bg-[#0A1F44] hover:bg-[#1E4FD8] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
