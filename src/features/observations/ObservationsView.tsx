import React, { useState, useMemo } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { StudentObservation } from "../../types";
import { Modal } from "../../components/common/Modal";
import { Badge } from "../../components/common/Badge";
import {
  ClipboardList,
  Plus,
  Search,
  Trash2,
  Award,
  AlertTriangle,
  BookOpen,
  Eye,
  Calendar,
} from "lucide-react";

const TYPE_VARIANTS: Record<StudentObservation["type"], "success" | "danger" | "warning" | "info"> = {
  Mérito: "success",
  Conducta: "danger",
  Atención: "warning",
  Académico: "info",
};

export const ObservationsView: React.FC = () => {
  const { observations, students, teachers, addObservation, deleteObservation } = useSchoolDatabase();
  const { currentUser, canRecordObservations, canDeleteGlobal } = useAuth();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"" | StudentObservation["type"]>("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState<{
    studentId: string;
    date: string;
    type: StudentObservation["type"];
    title: string;
    description: string;
    actionTaken: string;
  }>({
    studentId: "",
    date: new Date().toISOString().split("T")[0],
    type: "Académico",
    title: "",
    description: "",
    actionTaken: "",
  });

  const filteredObservations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return observations.filter((obs) => {
      if (filterType && obs.type !== filterType) return false;
      if (!q) return true;
      const stu = students.find((s) => s.id === obs.studentId);
      const stuName = stu ? `${stu.firstName} ${stu.lastName} ${stu.dni}`.toLowerCase() : "";
      return (
        obs.title.toLowerCase().includes(q) ||
        obs.description.toLowerCase().includes(q) ||
        stuName.includes(q)
      );
    });
  }, [observations, students, searchTerm, filterType]);

  const counts = useMemo(
    () => ({
      total: observations.length,
      merits: observations.filter((o) => o.type === "Mérito").length,
      conduct: observations.filter((o) => o.type === "Conducta" || o.type === "Atención").length,
      academic: observations.filter((o) => o.type === "Académico").length,
    }),
    [observations]
  );

  const handleOpenCreate = () => {
    setForm({
      studentId: students[0]?.id || "",
      date: new Date().toISOString().split("T")[0],
      type: "Académico",
      title: "",
      description: "",
      actionTaken: "",
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId || !form.title.trim() || !form.description.trim()) {
      showToast("warning", "Campos obligatorios", "Seleccione un estudiante y complete el título y detalle.");
      return;
    }

    setIsSaving(true);
    try {
      await addObservation({
        studentId: form.studentId,
        teacherId: currentUser.relatedEntityId || currentUser.id,
        date: form.date,
        type: form.type,
        title: form.title.trim(),
        description: form.description.trim(),
        actionTaken: form.actionTaken.trim() || undefined,
      });
      showToast("success", "Observación registrada", "El registro fue guardado en el historial del estudiante.");
      setIsModalOpen(false);
    } catch (err: any) {
      showToast("error", "Error al guardar", err?.message || "No se pudo registrar la observación.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canDeleteGlobal) return;
    try {
      await deleteObservation(id);
      showToast("info", "Observación eliminada", "El registro fue eliminado correctamente.");
    } catch (err: any) {
      showToast("error", "Error", err?.message || "No se pudo eliminar la observación.");
    }
  };

  return (
    <div id="observations-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#1890ff]" /> Registro de Observaciones y Seguimiento
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Anotaciones pedagógicas, méritos académicos, conducta y acciones de acompañamiento estudiantil.
          </p>
        </div>

        {canRecordObservations && (
          <button
            id="btn-new-observation"
            type="button"
            onClick={handleOpenCreate}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Nueva Observación
          </button>
        )}
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Observaciones</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{counts.total}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Méritos & Logros</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{counts.merits}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Conducta / Atención</p>
            <p className="text-2xl font-black text-amber-600 mt-1">{counts.conduct}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Seguimiento Académico</p>
            <p className="text-2xl font-black text-indigo-600 mt-1">{counts.academic}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por estudiante, título o descripción..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          />
        </div>
        <div className="w-full sm:w-52">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as "" | StudentObservation["type"])}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="">Todas las categorías</option>
            <option value="Mérito">Mérito</option>
            <option value="Académico">Académico</option>
            <option value="Conducta">Conducta</option>
            <option value="Atención">Atención</option>
          </select>
        </div>
      </div>

      {/* Observations List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredObservations.length === 0 ? (
          <div className="col-span-full py-14 px-6 text-center bg-white rounded-xl border border-slate-200/80 shadow-xs space-y-2">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1890ff] flex items-center justify-center mx-auto">
              <Eye className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">No hay observaciones registradas</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Registre observaciones académicas, méritos o seguimiento conductual de sus estudiantes.
            </p>
          </div>
        ) : (
          filteredObservations.map((obs) => {
            const stu = students.find((s) => s.id === obs.studentId);
            const teacher = teachers.find((t) => t.id === obs.teacherId);
            return (
              <div
                key={obs.id}
                className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between space-y-3 hover:border-blue-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={TYPE_VARIANTS[obs.type]} size="sm">
                        {obs.type}
                      </Badge>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {obs.date || "Sin fecha"}
                      </span>
                    </div>

                    {canDeleteGlobal && (
                      <button
                        type="button"
                        onClick={() => handleDelete(obs.id)}
                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Eliminar observación"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 mt-2">{obs.title}</h3>
                  <p className="text-xs font-semibold text-[#1890ff] mt-0.5">
                    Estudiante: {stu ? `${stu.lastName}, ${stu.firstName}` : "Estudiante registrado"}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed mt-2">{obs.description}</p>

                  {obs.actionTaken && (
                    <div className="mt-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-600">
                      <span className="font-bold text-slate-700">Acción tomada: </span>
                      {obs.actionTaken}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>
                    Docente:{" "}
                    <strong className="text-slate-600">
                      {teacher ? `${teacher.firstName} ${teacher.lastName}` : "Personal Docente"}
                    </strong>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Observation Modal */}
      <Modal
        id="observation-form-modal"
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Registrar Observación Estudiantil"
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Estudiante *</label>
            <select
              required
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">-- Seleccionar Estudiante --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.lastName}, {s.firstName} ({s.studentCode})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Categoría</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as StudentObservation["type"] })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                <option value="Académico">Académico</option>
                <option value="Mérito">Mérito</option>
                <option value="Conducta">Conducta</option>
                <option value="Atención">Atención</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fecha</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Título / Asunto *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ej: Destacada participación en exposición de ciencias"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Descripción *</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Detalle de la observación pedagógica o conductual..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 resize-none focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Acción Tomada / Recomendación</label>
            <input
              type="text"
              value={form.actionTaken}
              onChange={(e) => setForm({ ...form, actionTaken: e.target.value })}
              placeholder="Ej: Se felicitó al estudiante y se comunicó al apoderado"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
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
              disabled={isSaving}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              {isSaving ? "Guardando..." : "Guardar Observación"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
