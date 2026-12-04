"use client";

import React, { forwardRef, useId } from "react";
import { AlertCircle } from "lucide-react";

export interface CheckboxFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: React.ReactNode;
  error?: string;
}

export const CheckboxField = forwardRef<HTMLInputElement, CheckboxFieldProps>(
  ({ label, error, id: customId, className = "", ...props }, ref) => {
    const generatedId = useId();
    const id = customId || generatedId;
    const errorId = `${id}-error`;
    const hasError = Boolean(error);

    return (
      <div className="flex flex-col space-y-1">
        <label
          htmlFor={id}
          className="flex items-start gap-2.5 cursor-pointer text-xs sm:text-[13px] text-slate-700 select-none group"
        >
          <input
            ref={ref}
            type="checkbox"
            id={id}
            aria-invalid={hasError ? "true" : "false"}
            aria-describedby={hasError ? errorId : undefined}
            className={`mt-0.5 h-4 w-4 shrink-0 rounded-md border transition-all cursor-pointer accent-[#1E4FD8] focus:ring-4 focus:ring-[#1E4FD8]/20 ${
              hasError
                ? "border-rose-400 bg-rose-50/30"
                : "border-slate-300 text-[#1E4FD8] group-hover:border-[#1E4FD8]"
            } ${className}`}
            {...props}
          />
          <span className="leading-snug text-slate-700 group-hover:text-slate-900 transition-colors">
            {label}
          </span>
        </label>

        {hasError && (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1.5 text-xs text-rose-600 font-medium pl-6.5 animate-in fade-in slide-in-from-top-1"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);

CheckboxField.displayName = "CheckboxField";
export default CheckboxField;
