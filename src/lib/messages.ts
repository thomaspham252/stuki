/**
 * Vietnamese error message mappings for STUKI E-Commerce Authentication & Profile.
 * Maps standard backend error codes to user-friendly Vietnamese text.
 */

export const ERROR_MESSAGES: Record<string, string> = {
  REQUIRED: "Trường này là bắt buộc.",
  INVALID_FORMAT: "Định dạng dữ liệu không hợp lệ.",
  ALREADY_EXISTS: "Email hoặc số điện thoại đã tồn tại trong hệ thống.",
  PASSWORD_TOO_SHORT: "Mật khẩu phải có tối thiểu 8 ký tự.",
  PASSWORD_MISMATCH: "Mật khẩu nhập lại không khớp.",
  INVALID_CREDENTIALS: "Tài khoản hoặc mật khẩu không đúng.",
  ACCOUNT_LOCKED: "Tài khoản tạm thời bị khóa 15 phút do nhập sai quá 5 lần. Vui lòng thử lại sau.",
  TERMS_REQUIRED: "Bạn cần đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.",
  GOOGLE_AUTH_FAILED: "Đăng nhập Google thất bại, vui lòng thử lại.",
  UNAUTHORIZED: "Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.",
};

export const FIELD_LABELS: Record<string, string> = {
  full_name: "Họ và tên",
  email: "Email",
  phone: "Số điện thoại",
  identifier: "Email hoặc số điện thoại",
  password: "Mật khẩu",
  confirm_password: "Nhập lại mật khẩu",
  terms_accepted: "Điều khoản dịch vụ",
  gender: "Giới tính",
  date_of_birth: "Ngày sinh",
};

/**
 * Get user-friendly error message from error code.
 */
export function getErrorMessage(code?: string, defaultMsg = "Đã xảy ra lỗi. Vui lòng thử lại."): string {
  if (!code) return defaultMsg;
  return ERROR_MESSAGES[code] || defaultMsg;
}

/**
 * Format field name to Vietnamese label.
 */
export function getFieldLabel(field?: string): string {
  if (!field) return "";
  return FIELD_LABELS[field] || field;
}
