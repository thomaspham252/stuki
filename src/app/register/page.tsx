import { Metadata } from "next";
import AuthLayout from "@/components/auth/auth-layout";
import RegisterForm from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Đăng Ký Tài Khoản | STUKI - Freedom of Movement",
  description:
    "Tạo tài khoản mới tại STUKI để nhận ngay quyền lợi bảo hành trọn đời, đổi trả tận nơi 30 ngày và ưu đãi đặc quyền.",
};

export default function RegisterPage() {
  return (
    <AuthLayout
      mode="register"
      title="ĐĂNG KÝ THÀNH VIÊN"
      subtitle="Tham gia ICONDENIM Membership để nhận ưu đãi sinh nhật và tích điểm mọi đơn hàng."
    >
      <RegisterForm />
    </AuthLayout>
  );
}

