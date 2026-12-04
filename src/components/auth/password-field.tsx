"use client";

import React, { forwardRef, useState, useId } from "react";
import { Eye, EyeOff, AlertCircle, Lock } from "lucide-react";

export interface PasswordFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  extraLabelAction?: React.ReactNode;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  (
    {
      label,
      error,
      hint,
      extraLabelAction,
      id: customId,
      className = "",
      required,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const id = customId || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;

    const [showPassword, setShowPassword] = useState(false);
    const hasError = Boolean(error);

    return (
      <div className="w-full flex flex-col space-y-1.5 group">
        <div className="flex items-center justify-between">
          <label
            htmlFor={id}
            className="text-xs sm:text-[13px] font-semibold text-slate-800 flex items-center gap-1"
          >
            <span>{label}</span>
            {required && <span className="text-rose-500 text-sm leading-none">*</span>}
          </label>
          {extraLabelAction && <div>{extraLabelAction}</div>}
        </div>

        <div className="relative flex items-center">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 transition-colors group-focus-within:text-[#1E4FD8]">
            <Lock className="h-4 w-4" />
          </div>

          <input
            ref={ref}
            id={id}
            type={showPassword ? "text" : "password"}
            disabled={disabled}
            aria-invalid={hasError ? "true" : "false"}
            aria-describedby={hasError ? errorId : hint ? hintId : undefined}
            className={`w-full min-h-[48px] h-12 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 outline-none border pl-10 pr-12 ${
              hasError
                ? "border-rose-400 bg-rose-50/20 text-rose-900 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                : "border-slate-200/90 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-[#1E4FD8] focus:ring-4 focus:ring-[#1E4FD8]/10"
            } ${disabled ? "bg-slate-100 cursor-not-allowed text-slate-400 border-slate-200" : ""} ${className}`}
            {...props}
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-700 transition-colors focus:outline-none focus:text-[#1E4FD8]"
            tabIndex={0}
          >
            <div className="p-1 rounded-md hover:bg-slate-100 transition-colors">
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </div>
          </button>
        </div>

        {hint && !hasError && (
          <p id={hintId} className="text-[11px] text-slate-400">
            {hint}
          </p>
        )}

        {hasError && (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1.5 text-xs text-rose-600 font-medium pt-0.5 animate-in fade-in slide-in-from-top-1"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);

PasswordField.displayName = "PasswordField";
export default PasswordField;
