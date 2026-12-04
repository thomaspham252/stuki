import { create } from "zustand";
import { AuthUser, RegisterFormValues } from "@/types/auth";
import { apiClient, ApiError } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/messages";

interface AuthSuccessPayload {
  success: boolean;
  message: string;
  user: {
    id: number;
    full_name: string;
    phone?: string;
    email?: string;
    gender?: string;
    date_of_birth?: string;
    role: string;
    status: string;
    marketing_opt_in: boolean;
    has_password?: boolean;
  };
}

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  lastError: string | null;

  // Actions
  login: (
    identifier: string,
    password: string,
    rememberMe?: boolean
  ) => Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string> }>;

  register: (
    values: RegisterFormValues
  ) => Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string> }>;

  loginWithGoogle: (
    idToken: string,
    rememberMe?: boolean
  ) => Promise<{ success: boolean; error?: string }>;

  fetchCurrentUser: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  clearError: () => void;
}

function mapToAuthUser(u: AuthSuccessPayload["user"]): AuthUser {
  return {
    id: String(u.id),
    name: u.full_name,
    email: u.email || "",
    phone: u.phone,
    gender: u.gender,
    dateOfBirth: u.date_of_birth,
    marketingOptIn: u.marketing_opt_in,
    role: u.role,
    status: u.status,
    hasPassword: u.has_password,
  };
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  lastError: null,

  login: async (identifier, password, rememberMe = false) => {
    set({ isLoading: true, lastError: null });

    try {
      const data = await apiClient<AuthSuccessPayload>("/api/v1/auth/login", {
        method: "POST",
        data: {
          identifier: identifier.trim(),
          password,
          remember_me: rememberMe,
        },
      });

      const authUser = mapToAuthUser(data.user);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("stuki_auth_user", JSON.stringify(authUser));
        } catch {
          // Ignore storage write issues
        }
      }

      set({
        user: authUser,
        isAuthenticated: true,
        isLoading: false,
        lastError: null,
      });

      return { success: true };
    } catch (err) {
      let errorMsg = "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.";
      const fieldErrors: Record<string, string> = {};

      if (err instanceof ApiError) {
        err.errors.forEach((e) => {
          fieldErrors[e.field] = getErrorMessage(e.code);
        });
        const first = err.getFirstError();
        if (first) {
          errorMsg = getErrorMessage(first.code);
        }
      }

      set({ isLoading: false, lastError: errorMsg });
      return { success: false, error: errorMsg, fieldErrors };
    }
  },

  register: async (values: RegisterFormValues) => {
    set({ isLoading: true, lastError: null });

    try {
      const data = await apiClient<AuthSuccessPayload>("/api/v1/auth/register", {
        method: "POST",
        data: {
          full_name: values.fullName.trim(),
          phone: values.phone.trim(),
          email: values.email.trim(),
          password: values.password,
          confirm_password: values.confirmPassword,
          terms_accepted: values.agreeTerms,
          marketing_opt_in: values.receivePromotions,
        },
      });

      const authUser = mapToAuthUser(data.user);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("stuki_auth_user", JSON.stringify(authUser));
        } catch {
          // Ignore storage write issues
        }
      }

      set({
        user: authUser,
        isAuthenticated: true,
        isLoading: false,
        lastError: null,
      });

      return { success: true };
    } catch (err) {
      let errorMsg = "Đăng ký không thành công. Vui lòng kiểm tra lại.";
      const fieldErrors: Record<string, string> = {};

      if (err instanceof ApiError) {
        err.errors.forEach((e) => {
          fieldErrors[e.field] = getErrorMessage(e.code);
        });
        const first = err.getFirstError();
        if (first) {
          errorMsg = getErrorMessage(first.code);
        }
      }

      set({ isLoading: false, lastError: errorMsg });
      return { success: false, error: errorMsg, fieldErrors };
    }
  },

  loginWithGoogle: async (idToken: string, rememberMe = true) => {
    set({ isLoading: true, lastError: null });

    try {
      const data = await apiClient<AuthSuccessPayload>("/api/v1/auth/google", {
        method: "POST",
        data: {
          id_token: idToken,
          remember_me: rememberMe,
        },
      });

      const authUser = mapToAuthUser(data.user);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("stuki_auth_user", JSON.stringify(authUser));
        } catch {
          // Ignore storage write issues
        }
      }

      set({
        user: authUser,
        isAuthenticated: true,
        isLoading: false,
        lastError: null,
      });

      return { success: true };
    } catch (err) {
      let errorMsg = getErrorMessage("GOOGLE_AUTH_FAILED");
      if (err instanceof ApiError) {
        const first = err.getFirstError();
        if (first) {
          errorMsg = getErrorMessage(first.code);
        }
      }

      set({ isLoading: false, lastError: errorMsg });
      return { success: false, error: errorMsg };
    }
  },

  fetchCurrentUser: async () => {
    try {
      const res = await apiClient<{ success: boolean; data: AuthSuccessPayload["user"] }>(
        "/api/v1/users/me"
      );
      if (res && res.data) {
        const authUser = mapToAuthUser(res.data);
        set({ user: authUser, isAuthenticated: true });
        return authUser;
      }
      return null;
    } catch {
      set({ user: null, isAuthenticated: false });
      return null;
    }
  },

  logout: async () => {
    try {
      await apiClient("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    } finally {
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("stuki_auth_user");
        } catch {
          // Ignored
        }
      }
      set({ user: null, isAuthenticated: false, lastError: null });
    }
  },

  clearError: () => set({ lastError: null }),
}));
