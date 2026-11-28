import React from "react";
import { AttendanceStatus, JustificationStatus, LiteralGrade, StudentStatus, EnrollmentStatus } from "../../types";

interface BadgeProps {
  status?: AttendanceStatus | JustificationStatus | LiteralGrade | StudentStatus | EnrollmentStatus | string;
  variant?: "default" | "success" | "danger" | "warning" | "info" | "purple" | "neutral";
  size?: "sm" | "md" | "lg";
  className?: string;
  children?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({ status, variant, size = "md", className = "", children }) => {
  let computedVariant = variant || "default";

  if (status) {
    switch (status) {
      case "PRESENTE":
      case "Aprobado":
      case "AD":
      case "Activo":
      case "Matriculado":
        computedVariant = "success";
        break;
      case "AUSENTE":
      case "Rechazado":
      case "C":
      case "Retirado":
        computedVariant = "danger";
        break;
      case "TARDANZA":
      case "Pendiente":
      case "B":
      case "Trasladado":
        computedVariant = "warning";
        break;
      case "PERMISO":
      case "A":
      case "Finalizado":
        computedVariant = "info";
        break;
      default:
        computedVariant = "neutral";
    }
  }

  const variantStyles = {
    default: "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
    danger: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
    warning: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
    info: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
    purple: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800",
    neutral: "bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700",
  };

  const sizeStyles = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-xs font-semibold",
    lg: "px-3 py-1.5 text-sm font-semibold",
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border tracking-wide whitespace-nowrap ${variantStyles[computedVariant]} ${sizeStyles[size]} ${className}`}
    >
      {children || status}
    </span>
  );
};
