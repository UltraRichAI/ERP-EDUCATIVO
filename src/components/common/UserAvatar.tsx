import React from "react";

export function getInitials(name?: string, firstName?: string, lastName?: string): string {
  if (firstName || lastName) {
    const f = (firstName || "").trim().charAt(0);
    const l = (lastName || "").trim().charAt(0);
    const combined = `${f}${l}`.toUpperCase();
    if (combined) return combined;
  }
  if (!name) return "U";
  // Remove parenthetical terms like (Docente), (Director/Admin), etc.
  const clean = name.replace(/\(.*?\)/g, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return "U";
}

// Generate consistent background color based on name
const AVATAR_COLORS = [
  "bg-blue-600 text-white",
  "bg-indigo-600 text-white",
  "bg-teal-600 text-white",
  "bg-emerald-600 text-white",
  "bg-violet-600 text-white",
  "bg-sky-600 text-white",
  "bg-amber-600 text-white",
  "bg-rose-600 text-white",
];

function getAvatarColor(keyString: string): string {
  let hash = 0;
  for (let i = 0; i < keyString.length; i++) {
    hash = keyString.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

interface UserAvatarProps {
  name?: string;
  firstName?: string;
  lastName?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  role?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name = "",
  firstName = "",
  lastName = "",
  size = "md",
  className = "",
  role,
}) => {
  const initials = getInitials(name, firstName, lastName);
  const identifier = firstName || lastName ? `${firstName} ${lastName}` : name;
  const colorClass = role === "admin" ? "bg-slate-900 text-blue-300 ring-1 ring-blue-500/30" : getAvatarColor(identifier || "default");

  const sizeClasses = {
    xs: "w-6 h-6 text-[10px]",
    sm: "w-7 h-7 text-[11px]",
    md: "w-8 h-8 text-xs",
    lg: "w-11 h-11 text-sm",
    xl: "w-14 h-14 text-base",
  };

  return (
    <div
      className={`inline-flex items-center justify-center font-bold tracking-tight rounded-xl select-none shrink-0 shadow-xs ${sizeClasses[size]} ${colorClass} ${className}`}
      title={identifier || name}
    >
      {initials}
    </div>
  );
};
