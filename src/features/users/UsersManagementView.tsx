import React, { useState, useMemo } from "react";
import { useErp } from "../../context/ErpContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { ErpUserRole } from "../../types";
import { Modal } from "../../components/common/Modal";
import { Badge } from "../../components/common/Badge";
import { UserAvatar } from "../../components/common/UserAvatar";
import { getErpRoleLabel, normalizeToUserRole } from "../../lib/supabase";
import {
  UserCog,
  UserPlus,
  Search,
  Shield,
  GraduationCap,
  Users,
  BookOpen,
  RefreshCw,
  Eye,
  EyeOff,
  CheckCircle2,
  Mail,
  Lock,
  User as UserIcon,
} from "lucide-react";

const ROLE_DESCRIPTIONS: Record<ErpUserRole, { label: string; scope: string; badgeVariant: "purple" | "info" | "success" | "warning" }> = {
  admin: {
    label: "Administrador",
    scope: "Acceso completo: Dirección, Tesorería, Planillas, Admisión, Usuarios, SIAGIE y Académico.",
    badgeVariant: "purple",
  },
  docente: {
    label: "Docente",
    scope: "Dashboard, Mis Cursos, Asistencias, Calificaciones, Horarios y Observaciones (sin eliminación global).",
    badgeVariant: "info",
  },
  estudiante: {
    label: "Estudiante",
    scope: "Portal Académico en modo solo lectura: Mis Notas, Mis Asistencias, Horario, Estado de Cuenta y Comunicados.",
    badgeVariant: "warning",
  },
  apoderado: {
    label: "Apoderado",
    scope: "Portal Académico en modo solo lectura: Notas, Asistencias, Horario, Estado de Cuenta/Recibos y Comunicados.",
    badgeVariant: "success",
  },
};

export const UsersManagementView: React.FC = () => {
  const {
    systemUsers,
    isUsersLoading,
    refreshSystemUsers,
    createSystemUser,
    updateSystemUserRole,
  } = useErp();
  const { authUser, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | ErpUserRole>("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState<{
    displayName: string;
    email: string;
    password: string;
    role: ErpUserRole;
  }>({
    displayName: "",
    email: "",
    password: "",
    role: "docente",
  });

  const stats = useMemo(() => {
    return {
      total: systemUsers.length,
      admins: systemUsers.filter((u) => u.role === "admin").length,
      docentes: systemUsers.filter((u) => u.role === "docente").length,
      familias: systemUsers.filter((u) => u.role === "estudiante" || u.role === "apoderado").length,
    };
  }, [systemUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return systemUsers.filter((u) => {
      const matchRole = !roleFilter || u.role === roleFilter;
      const matchQuery =
        !q ||
        u.display_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        getErpRoleLabel(u.role).toLowerCase().includes(q);
      return matchRole && matchQuery;
    });
  }, [systemUsers, searchTerm, roleFilter]);

  const handleOpenModal = () => {
    setForm({
      displayName: "",
      email: "",
      password: "",
      role: "docente",
    });
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.displayName.trim() || !form.email.trim() || !form.password) {
      showToast("warning", "Campos requeridos", "Complete nombre, correo electrónico y contraseña.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createSystemUser({
        displayName: form.displayName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      showToast(
        "success",
        "Usuario registrado",
        res.needsEmailConfirmation
          ? `Se creó ${form.displayName} con rol ${getErpRoleLabel(form.role)}. Se envió correo de verificación.`
          : `Se creó ${form.displayName} con rol ${getErpRoleLabel(form.role)} correctamente.`
      );
      setIsModalOpen(false);
    } catch (err: any) {
      showToast("error", "No se pudo crear el usuario", err?.message || "Ocurrió un error inesperado.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: ErpUserRole) => {
    setUpdatingUserId(userId);
    try {
      await updateSystemUserRole(userId, newRole);
      showToast("success", "Rol actualizado", `El usuario ahora tiene el rol ${getErpRoleLabel(newRole)}.`);
    } catch (err: any) {
      showToast("error", "Error al actualizar rol", err?.message || "No se pudo cambiar el rol.");
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <div id="users-management-view" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <UserCog className="w-5 h-5 text-[#1890ff]" /> Gestión de Usuarios y Control de Acceso (RBAC)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Administración de cuentas institucionales en Supabase (public.users), asignación de roles y permisos por módulo.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refreshSystemUsers()}
            disabled={isUsersLoading}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isUsersLoading ? "animate-spin" : ""}`} />
            Actualizar
          </button>

          {isAdmin && (
            <button
              id="btn-create-system-user"
              type="button"
              onClick={handleOpenModal}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Nuevo Usuario
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Cuentas Registradas</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Administradores</p>
            <p className="text-2xl font-black text-purple-600 mt-1">{stats.admins}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Docentes</p>
            <p className="text-2xl font-black text-sky-600 mt-1">{stats.docentes}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Estudiantes & Apoderados</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{stats.familias}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, correo o rol..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          />
        </div>

        <div className="w-full sm:w-56">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as "" | ErpUserRole)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="">Todos los roles</option>
            <option value="admin">Administrador (admin)</option>
            <option value="docente">Docente (docente)</option>
            <option value="estudiante">Estudiante (estudiante)</option>
            <option value="apoderado">Apoderado (apoderado)</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Usuario</th>
                <th className="px-4 py-3.5">Correo Electrónico</th>
                <th className="px-4 py-3.5">Rol Actual</th>
                <th className="px-4 py-3.5">Permisos Asignados</th>
                <th className="px-5 py-3.5 text-right">Cambiar Rol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-400 text-xs">
                    {isUsersLoading
                      ? "Cargando usuarios desde Supabase..."
                      : "No se encontraron usuarios registrados con ese criterio."}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isSelf = authUser?.id === u.id;
                  const meta = ROLE_DESCRIPTIONS[u.role];
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            name={u.display_name}
                            role={normalizeToUserRole(u.role)}
                            size="md"
                          />
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{u.display_name}</span>
                              {isSelf && (
                                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                                  Tú
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-mono text-slate-400">
                              ID: {u.id.slice(0, 8)}...
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-700">{u.email}</td>

                      <td className="px-4 py-3">
                        <Badge variant={meta.badgeVariant} size="sm">
                          {meta.label}
                        </Badge>
                      </td>

                      <td className="px-4 py-3 text-[11px] text-slate-500 max-w-xs">
                        {meta.scope}
                      </td>

                      <td className="px-5 py-3 text-right">
                        <select
                          value={u.role}
                          disabled={isSelf || updatingUserId === u.id || !isAdmin}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as ErpUserRole)}
                          className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff] disabled:opacity-50"
                        >
                          <option value="admin">admin (Administrador)</option>
                          <option value="docente">docente (Docente)</option>
                          <option value="estudiante">estudiante (Estudiante)</option>
                          <option value="apoderado">apoderado (Apoderado)</option>
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Modal */}
      <Modal
        id="create-user-modal"
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Registrar Nuevo Usuario del Sistema"
        subtitle="El rol y nombre se envían en options.data de supabase.auth.signUp() para asignación automática."
        size="md"
      >
        <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Nombre Completo (display_name) *
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                placeholder="Ej: Prof. María Elena Quispe"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Correo Electrónico Institucional *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="usuario@institucion.edu.pe"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Contraseña Inicial (mínimo 6 caracteres) *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full pl-9 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Mostrar u ocultar contraseña"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Rol de Acceso (role) *
            </label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as ErpUserRole })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="admin">Administrador (admin)</option>
              <option value="docente">Docente (docente)</option>
              <option value="estudiante">Estudiante (estudiante)</option>
              <option value="apoderado">Apoderado (apoderado)</option>
            </select>

            <div className="mt-2 p-2.5 rounded-lg bg-blue-50/70 border border-blue-200/70 text-[11px] text-slate-700 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1890ff] shrink-0 mt-0.5" />
              <span>{ROLE_DESCRIPTIONS[form.role].scope}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Registrando..." : "Crear Usuario"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
