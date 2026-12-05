"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCartStore } from "@/stores/use-cart-store";
import { useAuthStore } from "@/stores/use-auth-store";
import {
  Search,
  User,
  ShoppingBag,
  ChevronDown,
  LogIn,
  Package,
  Menu,
  X,
} from "lucide-react";

const PRODUCT_MEGA_MENU = [
  {
    title: "TẤT CẢ SẢN PHẨM",
    href: "/products",
    items: [
      { label: "Sản Phẩm Mới", href: "/products?sort=newest" },
      { label: "Bán Chạy Nhất", href: "/products?sort=bestseller" },
      { label: "OUTLET - Sale Up To 50%", href: "/#double-deal" },
    ],
  },
  {
    title: "ÁO NAM",
    href: "/products?category=ao-nam",
    items: [
      { label: "Áo Thun", href: "/products?category=ao-thun" },
      { label: "Áo Polo", href: "/products?category=ao-polo" },
      { label: "Áo Sơmi", href: "/products?category=ao-so-mi" },
      { label: "Áo Khoác", href: "/products?category=ao-khoac" },
      { label: "Áo Nỉ Và Len", href: "/products?category=do-thu" },
      { label: "Hoodie", href: "/products?category=ao-khoac" },
      { label: "Tank Top - Áo Ba Lỗ", href: "/products?category=ao-thun" },
      { label: "Set đồ", href: "/products?category=ao-nam" },
    ],
  },
  {
    title: "QUẦN NAM",
    href: "/products?category=quan-nam",
    items: [
      { label: "Quần Jean", href: "/products?category=quan-jeans" },
      { label: "Quần Short", href: "/products?category=quan-short" },
      { label: "Quần Kaki & Chino", href: "/products?category=quan-tay" },
      { label: "Quần Jogger - Quần Dài", href: "/products?category=quan-nam" },
      { label: "Quần Tây", href: "/products?category=quan-tay" },
      { label: "Quần Boxer", href: "/products?category=quan-nam" },
      { label: "Set Đồ", href: "/products?category=quan-nam" },
    ],
  },
  {
    title: "GIÀY & PHỤ KIỆN",
    href: "/products?category=phu-kien",
    items: [
      { label: "Giày & Dép", href: "/products?category=phu-kien" },
      { label: "Balo, Túi & Ví", href: "/products?category=phu-kien" },
      { label: "Nón", href: "/products?category=phu-kien" },
      { label: "Thắt Lưng", href: "/products?category=phu-kien" },
      { label: "Vớ", href: "/products?category=phu-kien" },
      { label: "Mắt Kính", href: "/products?category=phu-kien" },
    ],
  },
];

const TRENDING_KEYWORDS = [
  "Áo thun",
  "Áo polo",
  "Quần short",
  "Áo khoác",
  "Quần tây",
  "Quần jeans",
];

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { openCart, totalQuantity, fetchCart } = useCartStore();
  const { isAuthenticated, fetchCurrentUser } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const count = totalQuantity;
  const isOrdersPage =
    pathname === "/orders" ||
    (pathname?.startsWith("/orders/") ?? false) ||
    (pathname?.startsWith("/profile/orders") ?? false) ||
    (pathname === "/profile" && searchParams.get("tab") === "order-history");

  useEffect(() => {
    void fetchCart();
    void fetchCurrentUser();
  }, [fetchCart, fetchCurrentUser]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchOpen]);

  const executeSearch = (keyword: string) => {
    const trimmed = keyword.trim();
    setSearchOpen(false);
    if (!trimmed) {
      router.push("/products");
      return;
    }
    router.push(`/products?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(searchQuery);
  };

  return (
    <header
      className="sticky top-0 z-50 w-full bg-white shadow-xs"
      onMouseLeave={() => setActiveDropdown(null)}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Mobile menu trigger */}
        <div className="flex items-center lg:hidden">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-zinc-800"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Left: Brand Logo */}
        <div className="flex items-center">
          <Link href="/" className="flex items-center gap-1">
            <span className="text-2xl font-black tracking-tighter text-[#0b2b68] uppercase">
              STUKI
            </span>
          </Link>
        </div>

        {/* Center: Desktop Navigation Bar */}
        <nav className="hidden lg:flex items-center gap-8 text-[15px] font-semibold text-zinc-900">
          {/* Sản phẩm (Mega Menu Trigger) */}
          <div
            className="py-5"
            onMouseEnter={() => setActiveDropdown("san-pham")}
          >
            <Link
              href="/products"
              onClick={() => setActiveDropdown(null)}
              className={`flex items-center gap-1 pb-0.5 transition-colors ${
                activeDropdown === "san-pham"
                  ? "text-zinc-950 border-b-2 border-zinc-950"
                  : "hover:text-[#0b2b68] border-b-2 border-transparent"
              }`}
            >
              <span>Sản phẩm</span>
              <ChevronDown className="h-3.5 w-3.5 stroke-[2.2]" />
            </Link>
          </div>

          {/* Hàng Mới */}
          <Link
            href="/products?sort=newest"
            onMouseEnter={() => setActiveDropdown(null)}
            className="relative flex items-center py-5 hover:text-[#0b2b68] transition-colors"
          >
            <span>Hàng Mới</span>
            <span className="ml-0.5 -mt-4 text-[10px] font-bold text-[#e53935]">
              New
            </span>
          </Link>

          {/* Hàng Bán Chạy */}
          <Link
            href="/products?sort=bestseller"
            onMouseEnter={() => setActiveDropdown(null)}
            className="py-5 hover:text-[#0b2b68] transition-colors"
          >
            Hàng Bán Chạy
          </Link>

          {/* DENIM (Dropdown) */}
          <div
            className="relative py-5"
            onMouseEnter={() => setActiveDropdown("denim")}
          >
            <Link
              href="/products?category=quan-jeans"
              onClick={() => setActiveDropdown(null)}
              className={`flex items-center gap-1 pb-0.5 transition-colors ${
                activeDropdown === "denim"
                  ? "text-zinc-950 border-b-2 border-zinc-950"
                  : "hover:text-[#0b2b68] border-b-2 border-transparent"
              }`}
            >
              <span className="font-bold tracking-wide">DENIM</span>
              <ChevronDown className="h-3.5 w-3.5 stroke-[2.2]" />
            </Link>
            {activeDropdown === "denim" && (
              <div className="absolute top-full left-0 z-50 w-56 rounded-b-md bg-white p-4 shadow-xl border-t border-slate-100">
                <ul className="space-y-2.5 text-[13px] font-normal text-zinc-700">
                  <li>
                    <Link
                      href="/products?category=quan-jeans"
                      onClick={() => setActiveDropdown(null)}
                      className="hover:text-[#0b2b68] block"
                    >
                      TechUrban® Jeans
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/products?category=quan-jeans"
                      onClick={() => setActiveDropdown(null)}
                      className="hover:text-[#0b2b68] block"
                    >
                      Quần Jeans Slim-Fit
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/products?category=ao-khoac"
                      onClick={() => setActiveDropdown(null)}
                      className="hover:text-[#0b2b68] block"
                    >
                      Denim Jacket
                    </Link>
                  </li>
                </ul>
              </div>
            )}
          </div>

          {/* OUTLET */}
          <Link
            href="/#double-deal"
            onMouseEnter={() => setActiveDropdown(null)}
            className="py-5 font-extrabold text-[#e53935] hover:text-red-700 transition-colors tracking-wide"
          >
            OUTLET
          </Link>

          {/* Collection (Dropdown) */}
          <div
            className="relative py-5"
            onMouseEnter={() => setActiveDropdown("collection")}
          >
            <button
              type="button"
              className={`flex items-center gap-1 pb-0.5 transition-colors cursor-pointer ${
                activeDropdown === "collection"
                  ? "text-zinc-950 border-b-2 border-zinc-950"
                  : "hover:text-[#0b2b68] border-b-2 border-transparent"
              }`}
            >
              <span>Collection</span>
              <ChevronDown className="h-3.5 w-3.5 stroke-[2.2]" />
            </button>
            {activeDropdown === "collection" && (
              <div className="absolute top-full right-0 z-50 w-60 rounded-b-md bg-white p-4 shadow-xl border-t border-slate-100">
                <ul className="space-y-2.5 text-[13px] font-normal text-zinc-700">
                  <li>
                    <Link
                      href="/products"
                      onClick={() => setActiveDropdown(null)}
                      className="hover:text-[#0b2b68] block"
                    >
                      Sportcation FW26
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/products"
                      onClick={() => setActiveDropdown(null)}
                      className="hover:text-[#0b2b68] block"
                    >
                      Garfield Collection
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/products"
                      onClick={() => setActiveDropdown(null)}
                      className="hover:text-[#0b2b68] block"
                    >
                      Disney Mickey &amp; Friends
                    </Link>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </nav>

        {/* Right: Actions (Search, Account, Orders, Cart) */}
        <div className="flex items-center gap-2 sm:gap-4 text-zinc-700 shrink-0">
          {/* Search Trigger */}
          <button
            type="button"
            onClick={() => {
              setActiveDropdown(null);
              setSearchOpen(true);
            }}
            className="p-1.5 hover:text-[#0b2b68] transition-colors cursor-pointer"
            aria-label="Tìm kiếm"
          >
            <Search className="h-5 w-5" />
          </button>

          {/* User Account */}
          {isAuthenticated ? (
            <Link
              href="/profile"
              title="Tài khoản của tôi"
              className="p-1.5 hover:text-[#0b2b68] transition-colors relative"
              aria-label="Tài khoản của tôi"
            >
              <User className="h-5 w-5" />
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
            </Link>
          ) : (
            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                aria-label="Tài khoản và tra cứu đơn hàng"
                title="Tài khoản / Đơn hàng"
                className="p-1.5 hover:text-[#0b2b68] transition-colors cursor-pointer"
              >
                <User className="h-5 w-5" />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-slate-200 bg-white py-2 shadow-xl z-50"
                >
                  <Link
                    href="/login"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 hover:text-[#0B2A6F]"
                  >
                    <LogIn className="h-4 w-4 text-[#0B2A6F]" />
                    Đăng nhập / Đăng ký
                  </Link>
                  <div className="my-1 border-t border-slate-100" />
                  <Link
                    href="/orders"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0B2A6F]"
                  >
                    <Package className="h-4 w-4 text-slate-500" />
                    Đơn hàng trên trình duyệt
                  </Link>
                  <Link
                    href="/orders/lookup"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0B2A6F]"
                  >
                    <Search className="h-4 w-4 text-slate-500" />
                    Tra cứu bằng mã đơn &amp; SĐT
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Orders Icon (next to Cart) */}
          <Link
            href={isAuthenticated ? "/profile?tab=order-history" : "/orders"}
            title="Đơn hàng"
            aria-label="Đơn hàng"
            aria-current={isOrdersPage ? "page" : undefined}
            className={`relative rounded-lg p-1.5 transition-colors ${
              isOrdersPage
                ? "bg-sky-50 text-[#0B2A6F] ring-1 ring-[#0B2A6F]/25"
                : "hover:text-[#0b2b68]"
            }`}
          >
            <Package className="h-5 w-5" />
            {isOrdersPage && (
              <span className="absolute -bottom-0.5 left-1/2 h-1 w-3 -translate-x-1/2 rounded-full bg-[#0B2A6F]" />
            )}
          </Link>

          {/* Cart Bag with badge */}
          <button
            onClick={openCart}
            title="Giỏ hàng"
            className="relative p-1.5 hover:text-[#0b2b68] transition-colors cursor-pointer"
            aria-label="Giỏ hàng"
          >
            <ShoppingBag className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#0b2b68] text-[9px] font-bold text-white">
              {count}
            </span>
          </button>
        </div>
      </div>

      {/* ============================================================
          MEGA MENU: SẢN PHẨM (4 COLUMNS FULL-WIDTH PANEL)
          ============================================================ */}
      {activeDropdown === "san-pham" && (
        <div className="hidden lg:block absolute left-0 right-0 top-full z-50 border-t border-slate-100 bg-white shadow-[0_14px_30px_rgba(15,23,42,0.08)]">
          <div className="mx-auto max-w-[1400px] px-6 sm:px-10 lg:px-14 py-9">
            <div className="grid grid-cols-4 gap-10">
              {PRODUCT_MEGA_MENU.map((col) => (
                <div key={col.title}>
                  <Link
                    href={col.href}
                    onClick={() => setActiveDropdown(null)}
                    className="inline-block text-[15px] font-extrabold uppercase tracking-wide text-zinc-950 hover:text-[#0b2b68] mb-4 transition-colors"
                  >
                    {col.title}
                  </Link>
                  <ul className="space-y-3">
                    {col.items.map((item) => (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          onClick={() => setActiveDropdown(null)}
                          className="block text-[15px] font-normal text-zinc-700 hover:text-[#0b2b68] hover:translate-x-0.5 transition-all"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full-width Header Search Overlay (matches reference design) */}
      {searchOpen && (
        <>
          <div
            className="fixed inset-0 top-0 z-40 bg-black/25"
            onClick={() => setSearchOpen(false)}
          />
          <div className="absolute inset-x-0 top-0 z-50 bg-white border-b border-slate-200 shadow-md">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
              <div className="flex items-start justify-between gap-4 sm:gap-8">
                {/* Left: Brand Logo */}
                <div className="hidden sm:flex items-center pt-1.5 shrink-0">
                  <Link
                    href="/"
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-1"
                  >
                    <span className="text-2xl font-black tracking-tighter text-[#0b2b68] uppercase">
                      STUKI
                    </span>
                  </Link>
                </div>

                {/* Center: Search Input + Trending Keywords */}
                <div className="flex-1 max-w-2xl mx-auto">
                  <form
                    onSubmit={handleSearchSubmit}
                    className="flex items-center rounded-[6px] border border-slate-800 bg-white overflow-hidden"
                  >
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm kiếm sản phẩm.."
                      autoFocus
                      className="flex-1 h-10 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Tìm kiếm"
                      className="flex h-10 w-11 shrink-0 items-center justify-center border-l border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
                    >
                      <Search className="h-4.5 w-4.5" />
                    </button>
                  </form>

                  <div className="mt-3.5">
                    <p className="text-sm font-semibold text-slate-900">
                      Từ khóa nổi bật hôm nay
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {TRENDING_KEYWORDS.map((kw) => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => {
                            setSearchQuery(kw);
                            executeSearch(kw);
                          }}
                          className="rounded-[4px] border border-slate-300 bg-white hover:border-[#0A1F44] hover:text-[#0A1F44] px-3 py-1.5 text-xs text-slate-700 transition-colors cursor-pointer"
                        >
                          {kw}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Account, Wishlist, Cart + Close */}
                <div className="flex items-center gap-3 sm:gap-4 pt-2 text-zinc-700 shrink-0">
                  <Link
                    href={isAuthenticated ? "/profile" : "/login"}
                    onClick={() => setSearchOpen(false)}
                    className="hidden sm:inline-flex p-1.5 hover:text-[#0b2b68] transition-colors"
                    aria-label="Tài khoản"
                  >
                    <User className="h-5 w-5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      openCart();
                    }}
                    className="hidden sm:inline-flex relative p-1.5 hover:text-[#0b2b68] transition-colors cursor-pointer"
                    aria-label="Giỏ hàng"
                  >
                    <ShoppingBag className="h-5 w-5" />
                    <span className="absolute top-0.5 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-black text-[10px] font-bold text-white">
                      {count}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Đóng tìm kiếm"
                    className="p-1.5 rounded-[4px] text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Mobile Menu Content */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-zinc-200 bg-white px-4 py-4 space-y-3 font-semibold text-xs uppercase tracking-wider text-zinc-800">
          <Link
            href="/products"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-1 font-bold text-[#0b2b68]"
          >
            Tất Cả Sản Phẩm
          </Link>
          <Link
            href="/products?sort=newest"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-1"
          >
            Hàng Mới <span className="text-red-600 font-bold">New</span>
          </Link>
          <Link
            href="/products?sort=bestseller"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-1"
          >
            Hàng Bán Chạy
          </Link>
          <Link
            href="/products?category=quan-jeans"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-1"
          >
            DENIM
          </Link>
          <Link
            href="/#double-deal"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-1 text-red-600 font-bold"
          >
            OUTLET
          </Link>
          <Link
            href="/products"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-1"
          >
            Collection
          </Link>
        </div>
      )}
    </header>
  );
}
