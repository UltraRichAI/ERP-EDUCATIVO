import React, { useState } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { Justification } from "../../types";
import { Modal } from "../../components/common/Modal";
import { Badge } from "../../components/common/Badge";
import { useToast } from "../../context/ToastContext";
import {
  FileCheck2,
  Search,
  Plus,
  Paperclip,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileText,
} from "lucide-react";

export const JustificationsView: React.FC = () => {
  const {
    justifications,
    students,
    guardians,
    submitJustification,
    reviewJustification,
  } = useSchoolDatabase();
  const { currentUser, canApproveJustifications } = useAuth();
  const { showToast } = useToast();

  const [filterStatus, setFilterStatus] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");

  // Modals
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [submitForm, setSubmitForm] = useState({
    studentId: "",
    date: new Date().toISOString().split("T")[0],
    type: "Salud" as Justification["type"],
    reason: "",
    documentUrl: "",
  });

  const [selectedJustificationForReview, setSelectedJustificationForReview] = useState<Justification | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewNotes, setReviewNotes] = useState("");

  const pendingCount = justifications.filter((j) => j.status === "Pendiente").length;
  const approvedCount = justifications.filter((j) => j.status === "Aprobado").length;
  const rejectedCount = justifications.filter((j) => j.status === "Rechazado").length;
  const totalCount = justifications.length;

  const filteredJustifications = justifications.filter((j) => {
    const student = students.find((s) => s.id === j.studentId);
    const q = searchTerm.toLowerCase();
    const matchQ =
      !q ||
      j.reason.toLowerCase().includes(q) ||
      (student && (student.firstName.toLowerCase().includes(q) || student.lastName.toLowerCase().includes(q)));

    const matchStatus = !filterStatus || j.status === filterStatus;
    return matchQ && matchStatus;
  });

  const handleSubmitJustification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitForm.studentId || !submitForm.reason.trim()) {
      showToast("warning", "Campos requeridos", "Seleccione el alumno e ingrese el motivo justificado.");
      return;
    }

    try {
      await submitJustification({
        studentId: submitForm.studentId,
        guardianId: currentUser.relatedEntityId || currentUser.id,
        targetDate: submitForm.date,
        type: submitForm.type,
        reason: submitForm.reason.trim(),
        documentUrl: submitForm.documentUrl.trim() || undefined,
      });

      showToast("success", "Justificación enviada", "La solicitud fue ingresada y pasará a revisión de dirección.");
      setIsSubmitModalOpen(false);
      setSubmitForm({
        studentId: "",
        date: new Date().toISOString().split("T")[0],
        type: "Salud",
        reason: "",
        documentUrl: "",
      });
    } catch (err: any) {
      showToast("error", "Error al enviar", err?.message || "No se pudo registrar la justificación.");
    }
  };

  const handleResolve = async (status: "Aprobado" | "Rechazado") => {
    if (!selectedJustificationForReview) return;
    try {
      await reviewJustification(
        selectedJustificationForReview.id,
        status,
        reviewNotes,
        currentUser.name
      );
      showToast(
        status === "Aprobado" ? "success" : "info",
        `Justificación ${status === "Aprobado" ? "Aprobada" : "Rechazada"}`,
        `La solicitud fue marcada como ${status}. Se actualizó la asistencia respectiva.`
      );
      setIsReviewModalOpen(false);
      setSelectedJustificationForReview(null);
      setReviewNotes("");
    } catch (err: any) {
      showToast("error", "Error", err?.message || "No se pudo evaluar la solicitud.");
    }
  };

  return (
    <div id="justifications-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-[#1890ff]" /> Justificaciones de Inasistencia y Tardanza
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Flujo de solicitud por apoderados, adjuntos de certificados médicos y resolución administrativa.
          </p>
        </div>

        <button
          id="btn-new-justification"
          onClick={() => setIsSubmitModalOpen(true)}
          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Enviar Justificación
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Solicitudes</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{totalCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Pendientes de Revisión</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{pendingCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Aprobadas</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{approvedCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Rechazadas</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">{rejectedCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por estudiante o motivo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          />
        </div>

        <div className="w-full sm:w-56">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="">Todos los Estados</option>
            <option value="Pendiente">Pendientes</option>
            <option value="Aprobado">Aprobadas</option>
            <option value="Rechazado">Rechazadas</option>
          </select>
        </div>
      </div>

      {/* Grid of Justifications */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredJustifications.length === 0 ? (
          <div className="col-span-full py-16 px-6 text-center flex flex-col items-center justify-center space-y-3 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-[#1890ff]">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <div className="max-w-md space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                No hay solicitudes de justificación
              </h3>
              <p className="text-xs text-slate-500">
                {justifications.length === 0
                  ? "No se han emitido justificaciones de inasistencia o tardanza en el sistema."
                  : "No se encontraron justificaciones con los filtros aplicados."}
              </p>
            </div>
            <button
              onClick={() => setIsSubmitModalOpen(true)}
              className="mt-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Enviar Justificación
            </button>
          </div>
        ) : (
          filteredJustifications.map((j) => {
            const student = students.find((s) => s.id === j.studentId);
            const guardian = guardians.find((g) => g.id === j.guardianId);

            return (
              <div
                key={j.id}
                className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between space-y-3 hover:border-blue-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">
                        {student?.firstName} {student?.lastName}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Fecha: <strong>{j.targetDate || j.date || "Fecha no especificada"}</strong> • <span className="font-semibold text-slate-700">{j.type}</span>
                      </p>
                    </div>
                    <Badge status={j.status} size="sm" />
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs text-slate-600 space-y-2">
                    <p className="font-medium text-slate-800">"{j.reason}"</p>
                    {j.documentUrl && (
                      <div className="flex items-center gap-1.5 text-[#1890ff] text-[11px]">
                        <Paperclip className="w-3.5 h-3.5" />
                        <span className="font-semibold underline cursor-pointer">{j.documentName || "Certificado Médico Adjunto.pdf"}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 text-[11px] text-slate-400 space-y-1">
                    <p>
                      <strong>Solicitado por:</strong> {guardian ? `${guardian.firstName} ${guardian.lastName}` : "Apoderado"}
                    </p>
                    <p>
                      <strong>Enviado:</strong> {(j.dateSubmitted || j.createdAt || "").substring(0, 10) || "Hoy"}
                    </p>
                    {j.reviewedAt && (
                      <p className="text-slate-600 font-medium">
                        <strong>Resuelto:</strong> {j.reviewedAt.substring(0, 10)} {j.reviewNotes && `("${j.reviewNotes}")`}
                      </p>
                    )}
                  </div>
                </div>

                {/* Review button if admin/teacher */}
                {canApproveJustifications && j.status === "Pendiente" && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
                    <button
                      onClick={() => {
                        setSelectedJustificationForReview(j);
                        setIsReviewModalOpen(true);
                      }}
                      className="px-3 py-1.5 bg-[#1890ff] hover:bg-blue-600 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
                    >
                      Evaluar Solicitud
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Submit Justification Modal */}
      <Modal
        id="submit-justification-modal"
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        title="Ingresar Justificación de Inasistencia"
        subtitle="Complete los detalles del motivo y adjunte evidencia médica o justificación legal."
        size="md"
      >
        <form onSubmit={handleSubmitJustification} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Seleccione Estudiante *
            </label>
            <select
              value={submitForm.studentId}
              onChange={(e) => setSubmitForm({ ...submitForm, studentId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">-- Seleccionar Alumno --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} (Cód: {s.studentCode})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fecha de la Falta *</label>
              <input
                type="date"
                value={submitForm.date}
                onChange={(e) => setSubmitForm({ ...submitForm, date: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tipo de Evento</label>
              <select
                value={submitForm.type}
                onChange={(e) => setSubmitForm({ ...submitForm, type: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                <option value="Salud">Salud / Certificado Médico</option>
                <option value="Familiar">Motivo Familiar</option>
                <option value="Trámite">Trámite / Citación</option>
                <option value="Climático">Emergencia / Climático</option>
                <option value="Otro">Otro Motivo</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Motivo Detallado de la Falta *
            </label>
            <textarea
              rows={3}
              value={submitForm.reason}
              onChange={(e) => setSubmitForm({ ...submitForm, reason: e.target.value })}
              placeholder="Explique detalladamente la causa médica, de salud o fuerza mayor..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff] resize-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Documento de Sustento (Opcional / URL Certificado)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={submitForm.documentUrl}
                onChange={(e) => setSubmitForm({ ...submitForm, documentUrl: e.target.value })}
                placeholder="https://documentos.hospital/certificado.pdf"
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
              <button
                type="button"
                onClick={() => setSubmitForm({ ...submitForm, documentUrl: "https://minedu.gob.pe/descargas/certificado_medico_val.pdf" })}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
              >
                Adjuntar Demo
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsSubmitModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              Registrar Justificación
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        id="review-justification-modal"
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        title="Evaluación de Justificación"
        size="md"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600">
            Revise los antecedentes de la inasistencia y emita una resolución formal:
          </p>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Observación / Resolución Administrativa
            </label>
            <textarea
              rows={2}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Ej: Se aprueba por adjuntar certificado médico formal. Se exonera de falta."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff] resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => handleResolve("Rechazado")}
              className="px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors cursor-pointer"
            >
              Rechazar Solicitud
            </button>
            <button
              type="button"
              onClick={() => handleResolve("Aprobado")}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              Aprobar y Justificar Falta
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
