import React, { useState, useEffect, useRef, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import { useSchoolDatabase } from "../../lib/db";
import { NavTab } from "./Sidebar";
import {
  Bell,
  Search,
  Menu,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ChevronDown,
  LogOut,
  Sparkles,
  School,
  Settings,
  Users,
  GraduationCap,
  UserCheck,
  Compass,
  X,
} from "lucide-react";
import { useErp } from "../../context/ErpContext";
import { UserAvatar } from "./UserAvatar";

interface HeaderProps {
  onToggleSidebar: () => void;
  onOpenSettings?: () => void;
  onNavigate?: (tab: NavTab) => void;
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
}

const SEARCHABLE_MODULES: Array<{ id: NavTab; label: string; keywords: string; roles: string[] }> = [
  { id: "dashboard", label: "Dashboard / Panel Principal", keywords: "inicio resumen kpi", roles: ["admin", "teacher"] },
  { id: "guardian_portal", label: "Portal Académico", keywords: "familia padres hijos carnet estado cuenta recibos", roles: ["admin", "guardian", "student"] },
  { id: "treasury", label: "Tesorería & Pagos", keywords: "caja pagos boletas facturas pensiones morosidad egresos", roles: ["admin"] },
  { id: "admissions", label: "Admisión & Prematrícula", keywords: "postulantes entrevistas vacantes", roles: ["admin"] },
  { id: "hr", label: "Planillas & RRHH", keywords: "planilla sueldos marcacion personal", roles: ["admin"] },
  { id: "logistics", label: "Logística & Biblioteca", keywords: "inventario activos libros prestamos almacen", roles: ["admin"] },
  { id: "wellness", label: "Tópico & Bienestar", keywords: "enfermeria medico psicopedagogia salud", roles: ["admin"] },
  { id: "siagie", label: "SIAGIE & MINEDU", keywords: "nomina oficial actas ugel", roles: ["admin"] },
  { id: "users", label: "Gestión de Usuarios", keywords: "usuarios roles permisos rbac cuentas", roles: ["admin"] },
  { id: "students", label: "Alumnos", keywords: "estudiantes padron dni", roles: ["admin"] },
  { id: "guardians", label: "Padres y Tutores", keywords: "apoderados familias", roles: ["admin"] },
  { id: "teachers", label: "Docentes", keywords: "profesores personal", roles: ["admin"] },
  { id: "academics", label: "Mis Cursos / Grados y Cursos", keywords: "cursos secciones aulas asignaturas", roles: ["admin", "teacher"] },
  { id: "enrollment", label: "Matrículas", keywords: "inscripcion vacantes constancia", roles: ["admin"] },
  { id: "attendance", label: "Asistencias", keywords: "faltas tardanzas asistencia mis asistencias", roles: ["admin", "teacher", "guardian", "student"] },
  { id: "justifications", label: "Justificaciones", keywords: "permisos certificados medicos", roles: ["admin"] },
  { id: "grades", label: "Calificaciones / Mis Notas", keywords: "notas bimestre competencias", roles: ["admin", "teacher", "guardian", "student"] },
  { id: "schedules", label: "Horarios", keywords: "clases calendario semanal horario", roles: ["admin", "teacher", "guardian", "student"] },
  { id: "observations", label: "Observaciones", keywords: "conducta meritos seguimiento notas aula", roles: ["admin", "teacher"] },
  { id: "announcements", label: "Comunicados", keywords: "avisos circulares noticias", roles: ["admin", "guardian", "student"] },
  { id: "reports", label: "Reportes & Boletas", keywords: "libretas pdf csv", roles: ["admin"] },
  { id: "audit", label: "Historial de Auditoría", keywords: "logs trazabilidad seguridad", roles: ["admin"] },
  { id: "settings", label: "Configuración I.E.", keywords: "colegio logo ugel codigo modular", roles: ["admin"] },
];

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  onOpenSettings,
  onNavigate,
  searchTerm = "",
  onSearchChange,
}) => {
  const {
    currentUser,
    isRealAdmin,
    loginAs,
    availableUsers,
    logout,
  } = useAuth();
  const { displayName: erpDisplayName } = useErp();
  const activeDisplayName = erpDisplayName || currentUser.name;
  const {
    institution,
    academicPeriods,
    notifications,
    announcements,
    students,
    teachers,
    guardians,
  } = useSchoolDatabase();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  const readStorageKey = `sigre_read_notifs_${currentUser.id}`;
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(readStorageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(readStorageKey);
      setReadIds(saved ? JSON.parse(saved) : []);
    } catch {
      setReadIds([]);
    }
  }, [readStorageKey]);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const roleMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (showRoleMenu && roleMenuRef.current && !roleMenuRef.current.contains(target)) {
        setShowRoleMenu(false);
      }
      if (showNotifications && notificationsRef.current && !notificationsRef.current.contains(target)) {
        setShowNotifications(false);
      }
      if (showSearchDropdown && searchRef.current && !searchRef.current.contains(target)) {
        setShowSearchDropdown(false);
      }
    };

    if (showRoleMenu || showNotifications || showSearchDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showRoleMenu, showNotifications, showSearchDropdown]);

  const currentPeriod = academicPeriods.find((p) => p.isCurrent) || academicPeriods[0];

  // Role-filtered notifications & announcements
  const visibleNotifications = useMemo(() => {
    return notifications
      .filter((n) => !n.recipientRole || n.recipientRole === currentUser.role || currentUser.role === "admin")
      .slice(0, 6);
  }, [notifications, currentUser.role]);

  const visibleAnnouncements = useMemo(() => {
    return announcements
      .filter((a) => a.targetRole === "all" || a.targetRole === currentUser.role || currentUser.role === "admin")
      .slice(0, 3);
  }, [announcements, currentUser.role]);

  const allFeedIds = useMemo(
    () => [
      ...visibleNotifications.map((n) => `n:${n.id}`),
      ...visibleAnnouncements.map((a) => `a:${a.id}`),
    ],
    [visibleNotifications, visibleAnnouncements]
  );

  const unreadCount = useMemo(
    () => allFeedIds.filter((fid) => !readIds.includes(fid)).length,
    [allFeedIds, readIds]
  );

  const handleMarkAllRead = () => {
    const merged = Array.from(new Set([...readIds, ...allFeedIds]));
    setReadIds(merged);
    try {
      localStorage.setItem(readStorageKey, JSON.stringify(merged));
    } catch {
      // ignore storage quota issues
    }
  };

  // Global search matches
  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || q.length < 2) return null;

    const matchedModules = SEARCHABLE_MODULES.filter(
      (m) =>
        m.roles.includes(currentUser.role) &&
        (m.label.toLowerCase().includes(q) || m.keywords.includes(q))
    ).slice(0, 4);

    const canSearchDirectory = currentUser.role === "admin";

    const matchedStudents = canSearchDirectory
      ? students
          .filter(
            (s) =>
              `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
              (s.dni || "").includes(q) ||
              (s.studentCode || "").toLowerCase().includes(q)
          )
          .slice(0, 4)
      : [];

    const matchedTeachers =
      currentUser.role === "admin"
        ? teachers
            .filter(
              (t) =>
                `${t.firstName} ${t.lastName}`.toLowerCase().includes(q) ||
                (t.dni || "").includes(q) ||
                (t.specialty || "").toLowerCase().includes(q)
            )
            .slice(0, 3)
        : [];

    const matchedGuardians = canSearchDirectory
      ? guardians
          .filter(
            (g) =>
              `${g.firstName} ${g.lastName}`.toLowerCase().includes(q) ||
              (g.dni || "").includes(q)
          )
          .slice(0, 3)
      : [];

    const total =
      matchedModules.length + matchedStudents.length + matchedTeachers.length + matchedGuardians.length;

    return { matchedModules, matchedStudents, matchedTeachers, matchedGuardians, total };
  }, [searchTerm, currentUser.role, students, teachers, guardians]);

  const handleSelectSearchTarget = (tab: NavTab) => {
    onNavigate?.(tab);
    onSearchChange?.("");
    setShowSearchDropdown(false);
  };

  const roleLabels: Record<string, { label: string; color: string }> = {
    admin: { label: "Administrador", color: "bg-purple-50 text-purple-700 border-purple-200" },
    teacher: { label: "Docente", color: "bg-blue-50 text-blue-700 border-blue-200" },
    guardian: { label: "Padre / Tutor", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    student: { label: "Estudiante", color: "bg-amber-50 text-amber-700 border-amber-200" },
  };

  return (
    <header
      id="main-header"
      className="sticky top-0 z-30 bg-white border-b border-slate-200 h-16 px-4 lg:px-6 flex items-center justify-between gap-4 shadow-xs"
    >
      {/* Left: Mobile Menu + School Info */}
      <div className="flex items-center gap-3">
        <button
          id="btn-toggle-sidebar"
          onClick={onToggleSidebar}
          className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          onClick={currentUser.role === "admin" ? onOpenSettings : undefined}
          title={currentUser.role === "admin" ? "Clic para configurar información de la institución" : institution.name}
          className={`flex items-center gap-2.5 text-left p-1 -ml-1 sm:-ml-1.5 rounded-lg transition-colors group ${
            currentUser.role === "admin" ? "hover:bg-slate-50 cursor-pointer" : "cursor-default"
          }`}
        >
          <div className="w-8 h-8 rounded-lg bg-[#1890ff] text-white flex items-center justify-center font-bold shadow-xs shrink-0">
            <School className="w-4 h-4" />
          </div>
          <div className="leading-tight overflow-hidden">
            <div className="flex items-center gap-1.5">
              <h1 className="text-xs sm:text-sm font-bold text-slate-900 truncate max-w-[130px] sm:max-w-[200px] md:max-w-xs group-hover:text-blue-600 transition-colors">
                {institution.name || "Institución Educativa"}
              </h1>
            </div>
            {institution.principalName && (
              <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 truncate max-w-[130px] sm:max-w-[200px] md:max-w-xs">
                Dir: {institution.principalName}
              </p>
            )}
          </div>
        </button>
      </div>

      {/* Center: Academic Period Badge & Global Search */}
      <div className="flex items-center gap-3 flex-1 max-w-lg justify-center">
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full border border-slate-200/80 text-xs font-medium text-slate-600 shrink-0">
          <Calendar className="w-3.5 h-3.5 text-blue-500" />
          <span>{currentPeriod?.name || "Periodo 2026"}</span>
        </div>

        {onSearchChange && (
          <div className="relative w-full hidden sm:block max-w-xs" ref={searchRef}>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="global-search-input"
              type="text"
              placeholder="Buscar módulo, alumno o DNI..."
              value={searchTerm}
              onFocus={() => setShowSearchDropdown(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setShowSearchDropdown(true);
              }}
              className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-full focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange("");
                  setShowSearchDropdown(false);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {showSearchDropdown && searchResults && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 max-h-80 overflow-y-auto">
                {searchResults.total === 0 ? (
                  <p className="text-center py-4 text-xs text-slate-400">
                    Sin resultados para "{searchTerm}"
                  </p>
                ) : (
                  <div className="space-y-2">
                    {searchResults.matchedModules.length > 0 && (
                      <div>
                        <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Módulos
                        </p>
                        {searchResults.matchedModules.map((mod) => (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => handleSelectSearchTarget(mod.id)}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-700 text-left cursor-pointer"
                          >
                            <Compass className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                            <span className="font-semibold truncate">{mod.label}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.matchedStudents.length > 0 && (
                      <div>
                        <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Estudiantes
                        </p>
                        {searchResults.matchedStudents.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => handleSelectSearchTarget("students")}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-slate-700 hover:bg-slate-50 text-left cursor-pointer"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <Users className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              <span className="font-medium truncate">
                                {st.lastName}, {st.firstName}
                              </span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">{st.dni}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.matchedTeachers.length > 0 && (
                      <div>
                        <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Docentes
                        </p>
                        {searchResults.matchedTeachers.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => handleSelectSearchTarget("teachers")}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-slate-700 hover:bg-slate-50 text-left cursor-pointer"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <GraduationCap className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span className="font-medium truncate">
                                {t.firstName} {t.lastName}
                              </span>
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">{t.specialty}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.matchedGuardians.length > 0 && (
                      <div>
                        <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Padres / Tutores
                        </p>
                        {searchResults.matchedGuardians.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => handleSelectSearchTarget("guardians")}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-slate-700 hover:bg-slate-50 text-left cursor-pointer"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <UserCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span className="font-medium truncate">
                                {g.firstName} {g.lastName}
                              </span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">{g.dni}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Notifications + User Role Switcher */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Notifications Dropdown */}
        <div className="relative" ref={notificationsRef}>
          <button
            id="btn-notifications-menu"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowRoleMenu(false);
            }}
            className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
            aria-label="Ver notificaciones"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-4 h-4 px-1 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              id="notifications-popover"
              className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-50 animate-in fade-in zoom-in-95 duration-100"
            >
              <div className="flex items-center justify-between px-2 pb-2 border-b border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Notificaciones Recientes
                </span>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
                  >
                    Marcar leídas
                  </button>
                ) : (
                  <span className="text-[10px] text-emerald-600 font-semibold">Al día</span>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 py-1">
                {visibleNotifications.length === 0 && visibleAnnouncements.length === 0 ? (
                  <p className="text-center py-6 text-xs text-slate-400">No hay notificaciones pendientes</p>
                ) : (
                  <>
                    {visibleNotifications.map((n) => {
                      const isUnread = !readIds.includes(`n:${n.id}`);
                      return (
                        <div
                          key={n.id}
                          className={`p-2.5 hover:bg-slate-50 rounded-xl transition-colors ${
                            isUnread ? "bg-blue-50/40" : ""
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            <div className="text-xs flex-1">
                              <p className="font-semibold text-slate-800">{n.title}</p>
                              <p className="text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
                              <span className="text-[10px] text-slate-400 mt-1 block">
                                Canal: {n.channel} • {n.sentAt ? n.sentAt.substring(11, 16) : "Hoy"}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {visibleAnnouncements.map((a) => {
                      const isUnread = !readIds.includes(`a:${a.id}`);
                      return (
                        <div
                          key={a.id}
                          onClick={() => {
                            onNavigate?.("announcements");
                            setShowNotifications(false);
                          }}
                          className={`p-2.5 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer ${
                            isUnread ? "bg-blue-50/40" : ""
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                            <div className="text-xs flex-1">
                              <p className="font-semibold text-slate-800">Comunicado: {a.title}</p>
                              <p className="text-slate-500 mt-0.5 line-clamp-2">{a.content}</p>
                              <span className="text-[10px] text-slate-400 mt-1 block">Por: {a.authorName}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Role Switcher Popover */}
        <div className="relative" ref={roleMenuRef}>
          <button
            id="btn-user-profile-menu"
            onClick={() => {
              setShowRoleMenu(!showRoleMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 p-1 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
          >
            <UserAvatar name={activeDisplayName} role={currentUser.role} size="md" />
            <span className="font-bold text-xs text-slate-800 hidden sm:block max-w-[120px] truncate">
              {activeDisplayName}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {showRoleMenu && (
            <div
              id="user-role-popover"
              className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-50 animate-in fade-in zoom-in-95 duration-100"
            >
              {/* Current Active Profile Card */}
              <div className="p-3 bg-slate-50 rounded-xl mb-2 flex items-center gap-3 border border-slate-100">
                <UserAvatar name={activeDisplayName} role={currentUser.role} size="lg" />
                <div className="overflow-hidden min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-800 truncate">{activeDisplayName}</p>
                  <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-400">Rol activo:</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${roleLabels[currentUser.role]?.color}`}>
                      {roleLabels[currentUser.role]?.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Profile Switcher: ONLY VISIBLE TO ADMINISTRATOR */}
              {isRealAdmin && (
                <>
                  <div className="px-2 pt-1 pb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-blue-500" /> Cambiar de Perfil
                    </span>
                  </div>

                  <div className="space-y-1 max-h-56 overflow-y-auto custom-scrollbar">
                    {availableUsers.map((u) => (
                      <button
                        key={u.id}
                        id={`switch-user-${u.id}`}
                        onClick={() => {
                          loginAs(u.role, u.id);
                          setShowRoleMenu(false);
                        }}
                        className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          currentUser.id === u.id
                            ? "bg-blue-50 text-blue-700 font-bold ring-1 ring-blue-500/20"
                            : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <UserAvatar name={u.name} role={u.role} size="xs" />
                          <div className="truncate">
                            <p className="truncate max-w-[140px] font-medium">{u.name}</p>
                            <p className="text-[10px] text-slate-400">{roleLabels[u.role]?.label}</p>
                          </div>
                        </div>
                        {currentUser.id === u.id && (
                          <span className="text-[10px] text-blue-600 font-bold shrink-0 bg-blue-100/80 px-1.5 py-0.5 rounded">
                            Activo
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="pt-2 mt-2 border-t border-slate-100 space-y-1">
                {isRealAdmin && onOpenSettings && (
                  <button
                    id="btn-profile-settings"
                    onClick={() => {
                      setShowRoleMenu(false);
                      onOpenSettings();
                    }}
                    className="w-full flex items-center gap-2 p-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-blue-600" />
                    <span>Configurar Institución</span>
                  </button>
                )}

                <button
                  id="btn-logout"
                  onClick={async () => {
                    setShowRoleMenu(false);
                    await logout();
                  }}
                  className="w-full flex items-center gap-2 p-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

