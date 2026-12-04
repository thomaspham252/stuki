export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  gender?: string;
  dateOfBirth?: string;
  marketingOptIn?: boolean;
  role?: string;
  status?: string;
  hasPassword?: boolean;
  createdAt?: string;
}

export interface LoginFormValues {
  identifier: string; // email hoặc số điện thoại
  password: string;
  rememberMe: boolean;
}

export interface RegisterFormValues {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  confirmPassword: string;
  agreeTerms: boolean;
  receivePromotions: boolean;
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export type PasswordStrengthLevel = "weak" | "fair" | "good" | "strong";

export interface PasswordStrengthResult {
  score: number; // 0 -> 4
  level: PasswordStrengthLevel;
  label: string;
  colorClass: string;
  tips: string[];
}
