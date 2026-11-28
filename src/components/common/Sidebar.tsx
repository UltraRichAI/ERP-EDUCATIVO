import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useErp } from "../../context/ErpContext";
import { getErpRoleLabel } from "../../lib/supabase";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  UserCog,
  GraduationCap,
  Layers,
  FileCheck2,
  CalendarCheck,
  FileText,
  Award,
  Clock,
  ClipboardList,
  Megaphone,
  BarChart3,
  ShieldCheck,
  Settings,
  X,
  School,
  ChevronRight,
  ChevronDown,
  Receipt,
  UserPlus,
  Briefcase,
  Boxes,
  HeartPulse,
  FileSpreadsheet,
  Home,
} from "lucide-react";

export type NavTab =
  | "dashboard"
  | "treasury"
  | "admissions"
  | "hr"
  | "logistics"
  | "wellness"
  | "siagie"
  | "guardian_portal"
  | "users"
  | "students"
  | "guardians"
  | "teachers"
  | "academics"
  | "enrollment"
  | "attendance"
  | "justifications"
  | "grades"
  | "schedules"
  | "observations"
  | "announcements"
  | "reports"
  | "audit"
  | "settings";

export interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isOpen?: boolean;
  onClose?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavGroup {
  title: string;
  items: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    roles: string[];
    badge?: string;
  }[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpen = false,
  onClose,
}) => {
  const { currentUser } = useAuth();
  const { userRole, displayName } = useErp();
  const role = currentUser?.role || "student";
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (title: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const isFamilyRole = role === "student" || role === "guardian";
  const isTeacherRole = role === "teacher";

  const navGroups: NavGroup[] = [
    {
      title: isFamilyRole ? "Portal Académico" : "Principal",
      items: [
        {
          id: "dashboard",
          label: isTeacherRole ? "Dashboard" : "Panel Principal",
          icon: LayoutDashboard,
          roles: ["admin", "teacher"],
        },
        {
          id: "guardian_portal",
          label: isFamilyRole ? "Portal Académico" : "Portal Apoderados",
          icon: Home,
          roles: ["admin", "guardian", "student"],
          badge: isFamilyRole ? "Solo Lectura" : "Familia",
        },
      ],
    },
    {
      title: "Dirección & ERP Escolar",
      items: [
        { id: "treasury", label: "Tesorería & Pagos", icon: Receipt, roles: ["admin"], badge: "Finanzas" },
        { id: "admissions", label: "Admisión & Prematrícula", icon: UserPlus, roles: ["admin"], badge: "2026" },
        { id: "hr", label: "Planillas & RRHH", icon: Briefcase, roles: ["admin"] },
        { id: "logistics", label: "Logística & Biblioteca", icon: Boxes, roles: ["admin"] },
        { id: "wellness", label: "Tópico & Bienestar", icon: HeartPulse, roles: ["admin"] },
        { id: "siagie", label: "SIAGIE & MINEDU", icon: FileSpreadsheet, roles: ["admin"], badge: "Oficial" },
      ],
    },
    {
      title: isTeacherRole ? "Gestión Docente" : "Gestión Institucional",
      items: [
        { id: "users", label: "Gestión de Usuarios", icon: UserCog, roles: ["admin"], badge: "RBAC" },
        { id: "students", label: "Alumnos", icon: Users, roles: ["admin"] },
        { id: "guardians", label: "Padres y Tutores", icon: UserCheck, roles: ["admin"] },
        { id: "teachers", label: "Docentes", icon: GraduationCap, roles: ["admin"] },
        {
          id: "academics",
          label: isTeacherRole ? "Mis Cursos" : "Grados y Cursos",
          icon: Layers,
          roles: ["admin", "teacher"],
        },
        { id: "enrollment", label: "Matrículas", icon: FileCheck2, roles: ["admin"] },
      ],
    },
    {
      title: isFamilyRole ? "Seguimiento Académico" : "Control & Registro",
      items: [
        {
          id: "attendance",
          label: isFamilyRole ? "Mis Asistencias" : isTeacherRole ? "Asistencias" : "Control de Asistencia",
          icon: CalendarCheck,
          roles: ["admin", "teacher", "guardian", "student"],
        },
        { id: "justifications", label: "Justificaciones", icon: FileText, roles: ["admin"] },
        {
          id: "grades",
          label: isFamilyRole ? "Mis Notas" : isTeacherRole ? "Calificaciones (Notas)" : "Calificaciones",
          icon: Award,
          roles: ["admin", "teacher", "guardian", "student"],
        },
        {
          id: "schedules",
          label: isFamilyRole ? "Horario" : "Horarios",
          icon: Clock,
          roles: ["admin", "teacher", "guardian", "student"],
        },
        {
          id: "observations",
          label: "Observaciones",
          icon: ClipboardList,
          roles: ["admin", "teacher"],
        },
      ],
    },
    {
      title: "Comunicación & Reportes",
      items: [
        {
          id: "announcements",
          label: "Comunicados",
          icon: Megaphone,
          roles: ["admin", "guardian", "student"],
        },
        { id: "reports", label: "Reportes & Boletas", icon: BarChart3, roles: ["admin"] },
      ],
    },
    {
      title: "Sistema & Auditoría",
      items: [
        { id: "audit", label: "Historial de Auditoría", icon: ShieldCheck, roles: ["admin"] },
        { id: "settings", label: "Configuración I.E.", icon: Settings, roles: ["admin"] },
      ],
    },
  ];

  const handleItemClick = (id: NavTab) => {
    onSelectTab(id);
    if (onClose) {
      onClose();
    }
  };

  const renderNavContent = () => (
    <div className="flex flex-col h-full bg-[#001529] text-slate-300">
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-5 shrink-0 bg-[#001529] border-b border-slate-800/40">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-blue-500 flex items-center justify-center text-white font-black text-sm shadow-sm">
            <School className="w-4 h-4" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight text-white block">
              SIGRE <span className="text-blue-400 font-semibold text-xs">ERP Escolar</span>
            </span>
          </div>
        </div>

        {onClose && (
          <button
            id="btn-close-sidebar"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 lg:hidden"
            aria-label="Cerrar barra lateral"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Role & Active User Badge Banner */}
      <div className="px-5 py-2.5 bg-[#000c17]/50 border-b border-slate-800/40 space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-400 font-medium">Rol Activo</span>
          <span className="font-bold text-sky-400 bg-sky-950/70 border border-sky-800/50 px-2 py-0.5 rounded text-[10px] uppercase tracking-wider">
            {getErpRoleLabel(userRole)}
          </span>
        </div>
        {displayName && (
          <p className="text-[11px] text-slate-300 font-semibold truncate">{displayName}</p>
        )}
      </div>

      {/* Navigation Group Items */}
      <div className="flex-1 overflow-y-auto py-3 px-0 space-y-3 custom-scrollbar">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter((item) => item.roles.includes(role));
          if (visibleItems.length === 0) return null;
          const isGroupCollapsed = !!collapsedGroups[group.title];

          return (
            <div key={group.title} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(group.title)}
                className="w-full px-5 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                <span>{group.title}</span>
                {isGroupCollapsed ? (
                  <ChevronRight className="w-3 h-3 opacity-70" />
                ) : (
                  <ChevronDown className="w-3 h-3 opacity-70" />
                )}
              </button>

              {!isGroupCollapsed &&
                visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      id={`nav-item-${item.id}`}
                      type="button"
                      onClick={() => handleItemClick(item.id)}
                      className={`w-full flex items-center justify-between px-5 py-2.5 text-xs font-medium transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#1890ff] text-white font-bold"
                          : "text-slate-300 hover:text-white hover:bg-slate-800/50 active:bg-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-slate-400"}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.badge && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-blue-500/30 text-blue-300 border border-blue-400/30">
                            {item.badge}
                          </span>
                        )}
                        {isActive && <ChevronRight className="w-3.5 h-3.5 text-white/80 shrink-0" />}
                      </div>
                    </button>
                  );
                })}
            </div>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800/60 bg-[#000c17]/60 text-[11px] text-slate-400 shrink-0">
        <div className="flex items-center justify-between">
          <span>ERP Escolar 2026</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Activo
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        id="app-sidebar-desktop"
        className="hidden lg:flex w-64 shrink-0 h-full flex-col border-r border-slate-800 z-20"
      >
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside
            id="app-sidebar-mobile"
            className="relative z-50 w-72 max-w-[85vw] h-full shadow-2xl animate-in slide-in-from-left duration-200"
          >
            {renderNavContent()}
          </aside>
        </div>
      )}
    </>
  );
};
