"use client";

import React, { forwardRef, useId } from "react";
import { AlertCircle } from "lucide-react";

export interface TextFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  leadingIcon?: React.ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  (
    {
      label,
      error,
      hint,
      leadingIcon,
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

    const hasError = Boolean(error);

    return (
      <div className="w-full flex flex-col space-y-1.5 group">
        <label
          htmlFor={id}
          className="text-xs sm:text-[13px] font-semibold text-slate-800 flex items-center justify-between tracking-normal"
        >
          <span className="flex items-center gap-1">
            <span>{label}</span>
            {required && <span className="text-rose-500 text-sm leading-none">*</span>}
          </span>
          {hint && !hasError && (
            <span id={hintId} className="text-[11px] font-normal text-slate-400">
              {hint}
            </span>
          )}
        </label>

        <div className="relative flex items-center">
          {leadingIcon && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 transition-colors group-focus-within:text-[#1E4FD8]">
              {leadingIcon}
            </div>
          )}

          <input
            ref={ref}
            id={id}
            disabled={disabled}
            aria-invalid={hasError ? "true" : "false"}
            aria-describedby={hasError ? errorId : hint ? hintId : undefined}
            className={`w-full min-h-[48px] h-12 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 outline-none border ${
              leadingIcon ? "pl-10 pr-4" : "px-4"
            } ${
              hasError
                ? "border-rose-400 bg-rose-50/20 text-rose-900 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                : "border-slate-200/90 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:border-[#1E4FD8] focus:ring-4 focus:ring-[#1E4FD8]/10"
            } ${disabled ? "bg-slate-100 cursor-not-allowed text-slate-400 border-slate-200" : ""} ${className}`}
            {...props}
          />
        </div>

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

TextField.displayName = "TextField";
export default TextField;
