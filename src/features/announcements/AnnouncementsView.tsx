import React, { useState } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { Announcement } from "../../types";
import { Modal } from "../../components/common/Modal";
import { Badge } from "../../components/common/Badge";
import { useToast } from "../../context/ToastContext";
import {
  Megaphone,
  Search,
  Plus,
  Share2,
  Users,
  AlertTriangle,
  FileText,
  Clock,
} from "lucide-react";

export const AnnouncementsView: React.FC = () => {
  const { announcements, addAnnouncement } = useSchoolDatabase();
  const { currentUser, isAdmin, isReadOnlyRole } = useAuth();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterAudience, setFilterAudience] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: "",
    content: "",
    targetRole: "all" as Announcement["targetRole"],
    priority: "Media" as Announcement["priority"],
  });

  const audienceLabels: Record<string, string> = {
    all: "Toda la Comunidad",
    teacher: "Docentes",
    guardian: "Padres / Tutores",
    student: "Alumnos",
  };

  const totalCount = announcements.length;
  const highPriorityCount = announcements.filter((a) => a.priority === "Alta").length;
  const forParentsCount = announcements.filter((a) => a.targetRole === "guardian" || a.targetRole === "all").length;
  const forTeachersCount = announcements.filter((a) => a.targetRole === "teacher" || a.targetRole === "all").length;

  const filteredAnnouncements = announcements.filter((a) => {
    if (isReadOnlyRole && a.targetRole !== "all" && a.targetRole !== currentUser.role) {
      return false;
    }
    const q = searchTerm.toLowerCase();
    const matchQ =
      !q || a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q);
    const matchAud = !filterAudience || a.targetRole === filterAudience || a.targetRole === "all";
    return matchQ && matchAud;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      showToast("warning", "Campos obligatorios", "Ingrese título y contenido del comunicado.");
      return;
    }
    try {
      await addAnnouncement({
        title: form.title.trim(),
        content: form.content.trim(),
        targetRole: form.targetRole,
        priority: form.priority,
        authorName: currentUser?.name || "Administrador",
        authorRole: currentUser?.role || "admin",
      });
      showToast("success", "Comunicado publicado", "Se ha enviado la circular institucional.");
      setIsModalOpen(false);
      setForm({
        title: "",
        content: "",
        targetRole: "all",
        priority: "Media",
      });
    } catch (err: any) {
      showToast("error", "Error", err?.message || "No se pudo publicar el comunicado.");
    }
  };

  return (
    <div id="announcements-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#1890ff]" /> Circulares y Comunicados Institucionales
            {isReadOnlyRole && (
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold uppercase border border-slate-200">
                Solo Lectura
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isReadOnlyRole
              ? "Avisos oficiales, cronogramas escolares y comunicados dirigidos a tu perfil."
              : "Publicación de avisos oficiales, cronogramas de exámenes y reuniones generales."}
          </p>
        </div>

        {isAdmin && (
          <button
            id="btn-new-announcement"
            onClick={() => setIsModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Nuevo Comunicado
          </button>
        )}
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Comunicados</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{totalCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center">
            <Megaphone className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Urgentes / Alta Prioridad</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">{highPriorityCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Circulares para Padres</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{forParentsCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Avisos Docentes</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1">{forTeachersCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar en comunicados..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          />
        </div>

        <div className="w-full sm:w-56">
          <select
            value={filterAudience}
            onChange={(e) => setFilterAudience(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff] font-medium"
          >
            <option value="">Toda la Comunidad</option>
            <option value="teacher">Dirigido a Docentes</option>
            <option value="guardian">Dirigido a Padres / Tutores</option>
            <option value="student">Dirigido a Alumnos</option>
          </select>
        </div>
      </div>

      {/* Announcements List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredAnnouncements.length === 0 ? (
          <div className="col-span-full py-16 px-6 text-center flex flex-col items-center justify-center space-y-3 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-[#1890ff]">
              <Megaphone className="w-6 h-6" />
            </div>
            <div className="max-w-md space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                No hay comunicados publicados
              </h3>
              <p className="text-xs text-slate-500">
                {announcements.length === 0
                  ? "La pizarra de avisos institucionales está vacía. Publique circulares para docentes, padres o estudiantes."
                  : "No se encontraron comunicados con los criterios de búsqueda."}
              </p>
            </div>
            {isAdmin && announcements.length === 0 && (
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Publicar Primer Comunicado
              </button>
            )}
          </div>
        ) : (
          filteredAnnouncements.map((ann) => (
            <div
              key={ann.id}
              className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-300 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={ann.priority === "Alta" ? "danger" : "info"} size="sm">
                      Prioridad {ann.priority}
                    </Badge>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      Para: {audienceLabels[ann.targetRole] || ann.targetRole}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {ann.publishedAt ? ann.publishedAt.substring(0, 10) : "Reciente"}
                  </span>
                </div>

                <h3 className="font-bold text-base text-slate-900 mt-2">{ann.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-2 whitespace-pre-line">
                  {ann.content}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span>
                  Publicado por: <strong className="text-slate-700">{ann.authorName}</strong>
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href);
                    showToast("info", "Enlace copiado", "Enlace al comunicado copiado al portapapeles.");
                  }}
                  className="text-[#1890ff] font-semibold hover:underline flex items-center gap-1 text-[11px] cursor-pointer"
                >
                  <Share2 className="w-3 h-3" /> Compartir
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      <Modal
        id="announcement-form-modal"
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Redactar Comunicado Institucional"
        size="md"
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Título del Comunicado *
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ej: Convocatoria a Primera Escuela de Padres 2026"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Destinatarios</label>
              <select
                value={form.targetRole}
                onChange={(e) => setForm({ ...form, targetRole: e.target.value as Announcement["targetRole"] })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff] font-medium"
              >
                <option value="all">Toda la Institución (Todos)</option>
                <option value="teacher">Solo Docentes</option>
                <option value="guardian">Solo Padres / Tutores</option>
                <option value="student">Solo Alumnos</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nivel de Prioridad</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                <option value="Baja">Baja (Informativo)</option>
                <option value="Media">Media (Regular)</option>
                <option value="Alta">Alta (Urgente / Obligatorio)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Cuerpo del Comunicado *
            </label>
            <textarea
              rows={5}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Escriba el contenido oficial de la circular..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff] resize-none leading-relaxed"
            />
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
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              Publicar Comunicado
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
