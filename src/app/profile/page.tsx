import type { Metadata } from "next";
import ProfileView from "@/components/profile/profile-view";

export const metadata: Metadata = {
  title: "Tài khoản của tôi | STUKI Modern Urban & TechDenim",
  description:
    "Quản lý thông tin tài khoản, điểm tích lũy thành viên VIP và lịch sử mua hàng thời trang nam STUKI.",
};

export default function ProfilePage() {
  return <ProfileView />;
}
