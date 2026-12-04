export interface AuthCommitment {
  id: string;
  title: string;
  description: string;
}

export const AUTH_BRAND_CONTENT = {
  brandName: "ICONDENIM",
  collectionBadge: "FW26 COLLECTION · SPORTCATION",
  collectionSublabel: "TECHURBAN® JEANS",
  membershipEyebrow: "ICONDENIM MEMBERSHIP",
  sloganLines: ["THE CHILLER.", "THE CHEERIER."],
  tagline:
    "Nâng tầm phong cách mặc đẹp mỗi ngày. Đăng nhập để tích điểm thăng hạng và tận hưởng đặc quyền dành riêng cho thành viên ICONDENIM.",
  benefitsTitle: "ĐẶC QUYỀN HỘI VIÊN ICONDENIM",
  benefits: [
    "Tích điểm đổi voucher & ưu đãi sinh nhật lên đến 30%",
    "Miễn phí vận chuyển cho đơn hàng từ 399K",
    "Hỗ trợ đổi hàng tận nhà trong vòng 15 ngày",
  ],
  loginWelcome:
    "Chào mừng bạn quay lại ICONDENIM. Đăng nhập để tích điểm và nhận ưu đãi.",
  registerWelcome:
    "Tham gia ICONDENIM Membership để nhận ưu đãi sinh nhật và tích điểm mọi đơn hàng.",
  hotline: "02873068060",
  hotlineFormatted: "028.73068.060",
  supportText: "Hỗ trợ tài khoản & Membership (8h30 - 24h00)",
  securityBadge: "Bảo mật 100%",
  commitments: [
    {
      id: "points",
      title: "Tích điểm đổi voucher",
      description: "Ưu đãi sinh nhật lên đến 30%",
    },
    {
      id: "freeship",
      title: "Miễn phí vận chuyển",
      description: "Cho đơn hàng từ 399K",
    },
    {
      id: "exchange",
      title: "Đổi hàng tận nhà",
      description: "Miễn phí trong vòng 15 ngày",
    },
  ] as AuthCommitment[],
};
