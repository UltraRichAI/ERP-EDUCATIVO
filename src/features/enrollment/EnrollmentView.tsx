import React, { useState } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { Enrollment, Student } from "../../types";
import { Modal } from "../../components/common/Modal";
import { Badge } from "../../components/common/Badge";
import { useToast } from "../../context/ToastContext";
import {
  FileCheck2,
  Search,
  Plus,
  Printer,
  Calendar,
  Layers,
  Users,
  AlertTriangle,
  FileText,
  Building,
} from "lucide-react";

export const EnrollmentView: React.FC = () => {
  const {
    enrollments,
    students,
    grades,
    sections,
    academicPeriods,
    institution,
    enrollStudent,
    updateEnrollmentStatus,
  } = useSchoolDatabase();
  const { canManageAcademics } = useAuth();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGradeId, setSelectedGradeId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  // Modals
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [enrollForm, setEnrollForm] = useState({
    studentId: "",
    academicPeriodId: "period-2026",
    gradeId: "",
    sectionId: "",
    remarks: "Matrícula regular",
  });

  const [selectedEnrollmentForPrint, setSelectedEnrollmentForPrint] = useState<Enrollment | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const filteredEnrollments = enrollments.filter((enr) => {
    const student = students.find((s) => s.id === enr.studentId);
    const q = searchTerm.toLowerCase();
    const matchQ =
      !q ||
      enr.enrollmentCode.toLowerCase().includes(q) ||
      (student &&
        (student.firstName.toLowerCase().includes(q) ||
          student.lastName.toLowerCase().includes(q) ||
          student.dni.includes(q) ||
          student.studentCode.toLowerCase().includes(q)));

    const matchGrade = !selectedGradeId || enr.gradeId === selectedGradeId;
    const matchSection = !selectedSectionId || enr.sectionId === selectedSectionId;
    const matchStatus = !selectedStatus || enr.status === selectedStatus;

    return matchQ && matchGrade && matchSection && matchStatus;
  });

  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollForm.studentId || !enrollForm.gradeId || !enrollForm.sectionId) {
      showToast("warning", "Campos incompletos", "Seleccione alumno, grado y sección.");
      return;
    }

    try {
      await enrollStudent({
        studentId: enrollForm.studentId,
        academicPeriodId: enrollForm.academicPeriodId,
        gradeId: enrollForm.gradeId,
        sectionId: enrollForm.sectionId,
        remarks: enrollForm.remarks,
      });
      showToast("success", "Matrícula procesada", "El alumno ha sido matriculado satisfactoriamente.");
      setIsEnrollModalOpen(false);
      setEnrollForm({
        studentId: "",
        academicPeriodId: "period-2026",
        gradeId: "",
        sectionId: "",
        remarks: "Matrícula regular",
      });
    } catch (err: any) {
      showToast("error", "Error en matrícula", err.message || "No se pudo registrar la matrícula.");
    }
  };

  const handleStatusChange = async (enrId: string, newStatus: Enrollment["status"]) => {
    try {
      await updateEnrollmentStatus(enrId, newStatus);
      showToast("info", "Estado actualizado", `La matrícula ahora está en estado: ${newStatus}`);
    } catch (err: any) {
      showToast("error", "Error", err.message);
    }
  };

  return (
    <div id="enrollment-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-[#1890ff]" /> Registro y Control de Matrículas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Inscripción escolar por periodo lectivo, validación de vacantes y constancias oficiales.
          </p>
        </div>

        {canManageAcademics && (
          <button
            id="btn-new-enrollment"
            onClick={() => setIsEnrollModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Nueva Matrícula
          </button>
        )}
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Total Matrículas</span>
            <FileCheck2 className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{enrollments.length}</div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Periodo lectivo 2026
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Matriculados Activos</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {enrollments.filter((e) => e.status === "Matriculado").length}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Estudiantes regulares
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Trasladados / Retirados</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {enrollments.filter((e) => e.status === "Trasladado" || e.status === "Retirado").length}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Movimientos escolares
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Aulas Ocupadas</span>
            <Layers className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {new Set(enrollments.map((e) => e.sectionId)).size} / {sections.length}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Secciones con vacantes
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            id="search-enrollments-input"
            type="text"
            placeholder="Buscar por alumno, DNI o código..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          />
        </div>

        <div>
          <select
            id="filter-enroll-grade"
            value={selectedGradeId}
            onChange={(e) => setSelectedGradeId(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="">Todos los Grados</option>
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.level} - {g.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            id="filter-enroll-section"
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="">Todas las Secciones</option>
            {sections.map((s) => {
              const gr = grades.find((g) => g.id === s.gradeId);
              return (
                <option key={s.id} value={s.id}>
                  {gr?.name} - Sección "{s.name}"
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <select
            id="filter-enroll-status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="">Todos los Estados</option>
            <option value="Matriculado">Matriculado</option>
            <option value="Trasladado">Trasladado</option>
            <option value="Retirado">Retirado</option>
            <option value="Anulado">Anulado</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Cód. Matrícula</th>
                <th className="px-4 py-3.5">Estudiante</th>
                <th className="px-4 py-3.5">Grado y Sección</th>
                <th className="px-4 py-3.5">Fecha y Observación</th>
                <th className="px-4 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Constancia & Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredEnrollments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400 text-xs">
                    No se registraron matrículas con los criterios especificados.
                  </td>
                </tr>
              ) : (
                filteredEnrollments.map((enr) => {
                  const student = students.find((s) => s.id === enr.studentId);
                  const grade = grades.find((g) => g.id === enr.gradeId);
                  const section = sections.find((s) => s.id === enr.sectionId);

                  return (
                    <tr key={enr.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3 font-mono font-bold text-[#1890ff]">
                        {enr.enrollmentCode}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-blue-100">
                            {(student?.firstName?.[0] || "").toUpperCase()}
                            {(student?.lastName?.[0] || "").toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900">
                              {student?.firstName} {student?.lastName}
                            </span>
                            <span className="block text-[10px] text-slate-400">DNI: {student?.dni}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-800">
                          {grade?.name} "{section?.name}"
                        </span>
                        <span className="block text-[10px] text-slate-400">{grade?.level}</span>
                      </td>

                      <td className="px-4 py-3">
                        <span className="text-slate-800 font-medium">{enr.enrollmentDate}</span>
                        {enr.remarks && <p className="text-[11px] text-slate-400">{enr.remarks}</p>}
                      </td>

                      <td className="px-4 py-3">
                        {canManageAcademics ? (
                          <select
                            value={enr.status}
                            onChange={(e) => handleStatusChange(enr.id, e.target.value as any)}
                            className="px-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold"
                          >
                            <option value="Matriculado">Matriculado</option>
                            <option value="Trasladado">Trasladado</option>
                            <option value="Retirado">Retirado</option>
                            <option value="Anulado">Anulado</option>
                          </select>
                        ) : (
                          <Badge status={enr.status} size="sm" />
                        )}
                      </td>

                      <td className="px-5 py-3 text-right">
                        <button
                          id={`print-constancia-${enr.id}`}
                          onClick={() => {
                            setSelectedEnrollmentForPrint(enr);
                            setIsPrintModalOpen(true);
                          }}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#1890ff] rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" /> Constancia
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Enrollment Modal */}
      <Modal
        id="new-enrollment-modal"
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        title="Registrar Matrícula de Alumno"
        subtitle="Asigne al alumno a un grado y sección dentro del periodo académico activo."
        size="md"
      >
        <form onSubmit={handleEnrollSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Estudiante a Matricular *
            </label>
            <select
              value={enrollForm.studentId}
              onChange={(e) => setEnrollForm({ ...enrollForm, studentId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">-- Seleccionar Alumno --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} (DNI: {s.dni} - Cód: {s.studentCode})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Grado *</label>
              <select
                value={enrollForm.gradeId}
                onChange={(e) => setEnrollForm({ ...enrollForm, gradeId: e.target.value, sectionId: "" })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                <option value="">-- Seleccionar Grado --</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.level} - {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Sección *</label>
              <select
                value={enrollForm.sectionId}
                onChange={(e) => setEnrollForm({ ...enrollForm, sectionId: e.target.value })}
                disabled={!enrollForm.gradeId}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg disabled:opacity-50 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                <option value="">-- Seleccionar Sección --</option>
                {sections
                  .filter((s) => !enrollForm.gradeId || s.gradeId === enrollForm.gradeId)
                  .map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      Sección "{sec.name}" (Capacidad: {sec.capacity})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Observaciones</label>
            <input
              type="text"
              value={enrollForm.remarks}
              onChange={(e) => setEnrollForm({ ...enrollForm, remarks: e.target.value })}
              placeholder="Ej: Matrícula regular, convalidación de documentos..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEnrollModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all cursor-pointer"
            >
              Confirmar Matrícula
            </button>
          </div>
        </form>
      </Modal>

      {/* Constancia de Matrícula Printable Modal */}
      {selectedEnrollmentForPrint && (
        <Modal
          id="constancia-print-modal"
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          title="Constancia Oficial de Matrícula"
          size="lg"
          footer={
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] text-slate-400">Documento con valor administrativo institucional</span>
              <button
                onClick={() => window.print()}
                className="px-3.5 py-2 bg-[#1890ff] hover:bg-blue-600 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Imprimir Documento
              </button>
            </div>
          }
        >
          {(() => {
            const student = students.find((s) => s.id === selectedEnrollmentForPrint.studentId);
            const grade = grades.find((g) => g.id === selectedEnrollmentForPrint.gradeId);
            const section = sections.find((s) => s.id === selectedEnrollmentForPrint.sectionId);

            return (
              <div className="p-6 bg-white text-slate-900 border border-slate-200 rounded-xl space-y-6 text-xs shadow-inner">
                {/* Header with institution */}
                <div className="flex items-center justify-between border-b pb-4">
                  <div className="flex items-center gap-3">
                    {institution.logoUrl && (
                      <img src={institution.logoUrl} alt="" className="w-12 h-12 rounded-lg object-cover" />
                    )}
                    <div>
                      <h3 className="font-extrabold text-sm uppercase tracking-wide">{institution.name}</h3>
                      <p className="text-[11px] text-slate-500">
                        Cód. Modular: {institution.modularCode || "N/A"} • {institution.ruc ? `RUC: ${institution.ruc}` : institution.ugel || "UGEL"}
                      </p>
                      <p className="text-[10px] text-slate-400">{institution.address} • Tel: {institution.phone}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-xs font-bold text-[#1890ff] block">{selectedEnrollmentForPrint.enrollmentCode}</span>
                    <span className="text-[10px] text-slate-400">Año Lectivo 2026</span>
                  </div>
                </div>

                <div className="text-center py-2">
                  <h4 className="text-base font-black uppercase tracking-widest text-slate-900">
                    CONSTANCIA DE MATRÍCULA
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">La Dirección General de la Institución Educativa certifica que:</p>
                </div>

                {/* Student details */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <p>
                      <strong>Apellidos y Nombres:</strong> {student?.lastName}, {student?.firstName}
                    </p>
                    <p>
                      <strong>DNI / Documento:</strong> {student?.dni}
                    </p>
                    <p>
                      <strong>Código Estudiantil:</strong> {student?.studentCode}
                    </p>
                    <p>
                      <strong>Fecha de Nacimiento:</strong> {student?.birthDate}
                    </p>
                  </div>
                  <div className="border-t pt-2 grid grid-cols-2 gap-2">
                    <p>
                      <strong>Nivel y Grado:</strong> {grade?.level} - {grade?.name}
                    </p>
                    <p>
                      <strong>Sección Asignada:</strong> Sección "{section?.name}"
                    </p>
                    <p>
                      <strong>Fecha de Matrícula:</strong> {selectedEnrollmentForPrint.enrollmentDate}
                    </p>
                    <p>
                      <strong>Condición:</strong> {selectedEnrollmentForPrint.status}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-slate-600 leading-relaxed text-justify">
                  El estudiante se encuentra formalmente matriculado para cursar el Periodo Lectivo 2026,
                  habiendo cumplido con todos los requisitos establecidos en el Reglamento Interno y la normativa escolar
                  vigente.
                </p>

                {/* Signatures */}
                <div className="grid grid-cols-2 gap-10 pt-10 text-center">
                  <div className="border-t border-slate-400 pt-2">
                    <p className="font-bold text-slate-800">{institution.principalName}</p>
                    <p className="text-[10px] text-slate-500">Director(a) General</p>
                  </div>
                  <div className="border-t border-slate-400 pt-2">
                    <p className="font-bold text-slate-800">Secretaría Académica</p>
                    <p className="text-[10px] text-slate-500">Mesa de Matrículas y Registros</p>
                  </div>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}
    </div>
  );
};
