import {
  FieldErrors,
  LoginFormValues,
  PasswordStrengthResult,
  RegisterFormValues,
} from "@/types/auth";

// Regex kiểm tra định dạng email chuẩn RFC 5322 cơ bản
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Regex kiểm tra số điện thoại Việt Nam (10 chữ số, bắt đầu bằng 0)
export const VIETNAM_PHONE_REGEX = /^0[0-9]{9}$/;

/**
 * Kiểm tra định dạng Email
 */
export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return "Vui lòng nhập địa chỉ email";
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return "Địa chỉ email không đúng định dạng (ví dụ: name@example.com)";
  }
  return null;
}

/**
 * Kiểm tra số điện thoại Việt Nam
 */
export function validatePhone(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed) {
    return "Vui lòng nhập số điện thoại";
  }
  if (!VIETNAM_PHONE_REGEX.test(trimmed)) {
    return "Số điện thoại gồm 10 chữ số và bắt đầu bằng số 0 (ví dụ: 0987999888)";
  }
  return null;
}

/**
 * Kiểm tra identifier (Email hoặc Số điện thoại) ở trang đăng nhập
 */
export function validateIdentifier(identifier: string): string | null {
  const trimmed = identifier.trim();
  if (!trimmed) {
    return "Vui lòng nhập email hoặc số điện thoại";
  }

  // Nếu chứa ký tự '@' -> kiểm tra theo email
  if (trimmed.includes("@")) {
    if (!EMAIL_REGEX.test(trimmed)) {
      return "Địa chỉ email không đúng định dạng";
    }
    return null;
  }

  // Nếu chỉ gồm các chữ số hoặc dấu cộng -> kiểm tra số điện thoại
  const isNumeric = /^[0-9+]+$/.test(trimmed);
  if (isNumeric) {
    if (!VIETNAM_PHONE_REGEX.test(trimmed)) {
      return "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0";
    }
    return null;
  }

  // Nếu không phải email cũng không phải số điện thoại hợp lệ
  return "Vui lòng nhập email hợp lệ hoặc số điện thoại 10 chữ số";
}

/**
 * Kiểm tra mật khẩu (tối thiểu 8 ký tự)
 */
export function validatePassword(password: string): string | null {
  if (!password) {
    return "Vui lòng nhập mật khẩu";
  }
  if (password.length < 8) {
    return "Mật khẩu phải có ít nhất 8 ký tự";
  }
  return null;
}

/**
 * Kiểm tra xác nhận mật khẩu
 */
export function validateConfirmPassword(
  password: string,
  confirmPassword: string
): string | null {
  if (!confirmPassword) {
    return "Vui lòng nhập lại mật khẩu";
  }
  if (password !== confirmPassword) {
    return "Mật khẩu xác nhận không khớp";
  }
  return null;
}

/**
 * Kiểm tra họ và tên
 */
export function validateFullName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return "Vui lòng nhập họ và tên";
  }
  if (trimmed.length < 2) {
    return "Họ và tên quá ngắn (tối thiểu 2 ký tự)";
  }
  return null;
}

/**
 * Tính toán độ mạnh mật khẩu (4 mức: Yếu / Trung bình / Khá / Mạnh)
 */
export function calculatePasswordStrength(password: string): PasswordStrengthResult {
  if (!password) {
    return {
      score: 0,
      level: "weak",
      label: "Chưa nhập",
      colorClass: "bg-zinc-200",
      tips: ["Nhập tối thiểu 8 ký tự"],
    };
  }

  let score = 0;
  const tips: string[] = [];

  // Tiêu chí 1: Độ dài >= 8
  if (password.length >= 8) {
    score += 1;
  } else {
    tips.push("Tối thiểu 8 ký tự");
  }

  // Tiêu chí 2: Có cả chữ thường và chữ hoa
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  if (hasLower && hasUpper) {
    score += 1;
  } else {
    tips.push("Kết hợp chữ hoa và chữ thường");
  }

  // Tiêu chí 3: Có chứa số
  const hasDigit = /[0-9]/.test(password);
  if (hasDigit) {
    score += 1;
  } else {
    tips.push("Thêm ít nhất 1 chữ số");
  }

  // Tiêu chí 4: Có ký tự đặc biệt hoặc độ dài >= 12
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  if (hasSpecial || password.length >= 12) {
    score += 1;
  } else {
    tips.push("Thêm ký tự đặc biệt (!@#$%...)");
  }

  if (score <= 1) {
    return {
      score: 1,
      level: "weak",
      label: "Yếu",
      colorClass: "bg-red-500",
      tips,
    };
  }
  if (score === 2) {
    return {
      score: 2,
      level: "fair",
      label: "Trung bình",
      colorClass: "bg-amber-500",
      tips,
    };
  }
  if (score === 3) {
    return {
      score: 3,
      level: "good",
      label: "Khá",
      colorClass: "bg-sky-500",
      tips,
    };
  }
  return {
    score: 4,
    level: "strong",
    label: "Mạnh",
    colorClass: "bg-emerald-500",
    tips: ["Mật khẩu có độ bảo mật cao"],
  };
}

/**
 * Validate toàn bộ form đăng nhập
 */
export function validateLoginForm(values: LoginFormValues): FieldErrors<LoginFormValues> {
  const errors: FieldErrors<LoginFormValues> = {};

  const idError = validateIdentifier(values.identifier);
  if (idError) errors.identifier = idError;

  const passError = validatePassword(values.password);
  if (passError) errors.password = passError;

  return errors;
}

/**
 * Validate toàn bộ form đăng ký
 */
export function validateRegisterForm(
  values: RegisterFormValues
): FieldErrors<RegisterFormValues> {
  const errors: FieldErrors<RegisterFormValues> = {};

  const nameError = validateFullName(values.fullName);
  if (nameError) errors.fullName = nameError;

  const phoneError = validatePhone(values.phone);
  if (phoneError) errors.phone = phoneError;

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  const passError = validatePassword(values.password);
  if (passError) errors.password = passError;

  const confirmError = validateConfirmPassword(
    values.password,
    values.confirmPassword
  );
  if (confirmError) errors.confirmPassword = confirmError;

  if (!values.agreeTerms) {
    errors.agreeTerms = "Bạn cần đồng ý với Điều khoản và Chính sách bảo mật";
  }

  return errors;
}

