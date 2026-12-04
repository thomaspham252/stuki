import { Metadata } from "next";
import AuthLayout from "@/components/auth/auth-layout";
import LoginForm from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Đăng Nhập | STUKI - Freedom of Movement",
  description:
    "Đăng nhập tài khoản STUKI để theo dõi đơn hàng, lưu danh sách yêu thích và nhận ưu đãi độc quyền dành cho thành viên.",
};

export default function LoginPage() {
  return (
    <AuthLayout
      mode="login"
      title="ĐĂNG NHẬP"
      subtitle="Nhập email hoặc số điện thoại của bạn để truy cập tài khoản"
    >
      <LoginForm />
    </AuthLayout>
  );
}

