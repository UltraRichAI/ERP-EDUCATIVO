import React, { useState, useMemo, useEffect } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useErp } from "../../context/ErpContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { UserAvatar } from "../../components/common/UserAvatar";
import {
  Users,
  Award,
  CalendarCheck,
  Receipt,
  FileText,
  QrCode,
  Sparkles,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  Send,
  Download,
  Printer,
  ShieldCheck,
  School,
} from "lucide-react";

export const GuardianPortalView: React.FC = () => {
  const {
    students,
    guardians,
    studentGuardians,
    enrollments,
    grades,
    sections,
    attendances,
    gradeRecords,
    courses,
    justifications,
    submitJustification,
    institution,
  } = useSchoolDatabase();
  const { studentFees, paymentReceipts } = useErp();
  const { currentUser, isReadOnlyRole, isAdmin } = useAuth();
  const { showToast } = useToast();

  // Determine linked students for this guardian, student, or admin preview
  const linkedStudents = useMemo(() => {
    const userEmail = (currentUser?.email || "").toLowerCase().trim();
    if (currentUser?.role === "student") {
      const byId = currentUser.relatedEntityId
        ? students.filter((s) => s.id === currentUser.relatedEntityId)
        : [];
      if (byId.length > 0) return byId;
      const byEmail = userEmail
        ? students.filter((s) => (s.email || "").toLowerCase().trim() === userEmail)
        : [];
      if (byEmail.length > 0) return byEmail;
      return students.slice(0, 1);
    }
    if (currentUser?.role === "guardian") {
      const guardianId =
        currentUser.relatedEntityId ||
        guardians.find((g) => (g.email || "").toLowerCase().trim() === userEmail)?.id;
      if (guardianId) {
        const relations = studentGuardians.filter((r) => r.guardianId === guardianId);
        const sIds = relations.map((r) => r.studentId);
        const matched = students.filter((s) => sIds.includes(s.id));
        if (matched.length > 0) return matched;
      }
      return students.slice(0, 1);
    }
    // If admin previewing, show first students in database
    return students.slice(0, 4);
  }, [currentUser, guardians, studentGuardians, students]);

  const [selectedStudentId, setSelectedStudentId] = useState<string>(linkedStudents[0]?.id || "");

  useEffect(() => {
    if (linkedStudents.length > 0 && !linkedStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(linkedStudents[0].id);
    }
  }, [linkedStudents, selectedStudentId]);

  // Active student object
  const activeStudent = useMemo(() => {
    return students.find((s) => s.id === selectedStudentId) || linkedStudents[0];
  }, [students, selectedStudentId, linkedStudents]);

  // Enrollment & section of active student
  const activeEnrollment = useMemo(() => {
    if (!activeStudent) return null;
    return enrollments.find((e) => e.studentId === activeStudent.id && e.status === "Matriculado");
  }, [enrollments, activeStudent]);

  const activeSection = useMemo(() => {
    if (!activeEnrollment) return null;
    return sections.find((s) => s.id === activeEnrollment.sectionId);
  }, [sections, activeEnrollment]);

  const activeGrade = useMemo(() => {
    if (!activeSection) return null;
    return grades.find((g) => g.id === activeSection.gradeId);
  }, [grades, activeSection]);

  // Active student attendances
  const studentAttendances = useMemo(() => {
    if (!activeStudent) return [];
    return attendances.filter((a) => a.studentId === activeStudent.id);
  }, [attendances, activeStudent]);

  const attendanceStats = useMemo(() => {
    const total = studentAttendances.length;
    if (total === 0) return { percent: 100, present: 0, late: 0, absent: 0 };
    const present = studentAttendances.filter((a) => a.status === "PRESENTE").length;
    const late = studentAttendances.filter((a) => a.status === "TARDANZA").length;
    const absent = studentAttendances.filter((a) => a.status === "AUSENTE").length;
    const percent = Math.round(((present + late * 0.5) / total) * 100);
    return { percent, present, late, absent };
  }, [studentAttendances]);

  // Active student grades
  const studentGrades = useMemo(() => {
    if (!activeStudent) return [];
    return gradeRecords.filter((g) => g.studentId === activeStudent.id);
  }, [gradeRecords, activeStudent]);

  // Active student fees & receipts
  const activeStudentFees = useMemo(() => {
    if (!activeStudent) return [];
    return studentFees.filter((f) => f.studentId === activeStudent.id);
  }, [studentFees, activeStudent]);

  const activeStudentReceipts = useMemo(() => {
    if (!activeStudent) return [];
    return paymentReceipts.filter((r) => r.studentId === activeStudent.id);
  }, [paymentReceipts, activeStudent]);

  // Justification submission state
  const [isJustificationModalOpen, setIsJustificationModalOpen] = useState(false);
  const [justReason, setJustReason] = useState("");
  const [justType, setJustType] = useState<"Salud" | "Familiar" | "Trámite" | "Otro">("Salud");
  const [justDate, setJustDate] = useState(new Date().toISOString().split("T")[0]);
  const [isSubmittingJust, setIsSubmittingJust] = useState(false);

  const handleSendJustification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !justReason.trim()) {
      showToast("warning", "Motivo requerido", "Ingresa el motivo de la justificación.");
      return;
    }

    try {
      setIsSubmittingJust(true);
      await submitJustification({
        studentId: activeStudent.id,
        guardianId: currentUser?.relatedEntityId,
        type: justType,
        reason: justReason.trim(),
        targetDate: justDate,
      });

      showToast("success", "Justificación enviada", "Tu solicitud fue enviada al colegio para revisión.");
      setIsJustificationModalOpen(false);
      setJustReason("");
    } catch {
      showToast("error", "Error", "No se pudo enviar la justificación.");
    } finally {
      setIsSubmittingJust(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-[#001529] to-blue-950 p-6 rounded-2xl text-white shadow-lg relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center font-bold text-white shadow-inner">
              <Users className="w-6 h-6 text-blue-300" />
            </div>
            <div>
              <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 font-extrabold text-[10px] uppercase tracking-wider border border-blue-400/30">
                {currentUser?.role === "student"
                  ? "PORTAL ACADÉMICO DEL ESTUDIANTE • SOLO LECTURA"
                  : isReadOnlyRole
                  ? "PORTAL ACADÉMICO PARA APODERADOS • SOLO LECTURA"
                  : "PORTAL PARA FAMILIAS & APODERADOS"}
              </span>
              <h1 className="text-xl font-black text-white tracking-tight mt-0.5">
                Seguimiento Escolar & Estado de Cuenta
              </h1>
              <p className="text-xs text-slate-300">
                Consulta en tiempo real el rendimiento académico, asistencia, cronograma de pagos, recibos emitidos y carnet digital.
              </p>
            </div>
          </div>

          {isAdmin && !isReadOnlyRole && (
            <button
              type="button"
              onClick={() => setIsJustificationModalOpen(true)}
              className="px-4 py-2.5 bg-blue-500 hover:bg-blue-400 text-slate-950 font-black rounded-xl text-xs transition-all flex items-center gap-2 shadow-sm cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Enviar Justificación de Falta</span>
            </button>
          )}
        </div>
      </div>

      {/* Multi-Child Selector Pills */}
      {linkedStudents.length > 1 && (
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-bold text-slate-500 px-2 shrink-0">Hijos registrados:</span>
          {linkedStudents.map((child) => {
            const isSelected = (activeStudent?.id || "") === child.id;
            return (
              <button
                key={child.id}
                type="button"
                onClick={() => setSelectedStudentId(child.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  isSelected
                    ? "bg-[#1890ff] text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <UserAvatar firstName={child.firstName} lastName={child.lastName} size="xs" />
                <span>
                  {child.firstName} {child.lastName}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Student Dashboard Overview */}
      {!activeStudent ? (
        <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
          <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
          No se encontraron estudiantes asociados a tu cuenta de apoderado.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Digital Student ID & Quick Metrics */}
          <div className="lg:col-span-4 space-y-6">
            {/* Student ID Card (Fotocheck Digital) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden relative">
              <div className="h-20 bg-gradient-to-r from-blue-700 to-indigo-800 p-3 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <School className="w-4 h-4 text-blue-200" />
                  <span className="text-[11px] font-black tracking-tight">{institution.name}</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-white/20 text-[10px] font-bold">2026</span>
              </div>

              <div className="p-5 pt-0 text-center relative">
                {/* Avatar floating */}
                <div className="-mt-10 mb-3 flex justify-center">
                  <div className="w-20 h-20 rounded-2xl bg-white p-1 shadow-lg ring-2 ring-blue-500/20 flex items-center justify-center">
                    <UserAvatar firstName={activeStudent.firstName} lastName={activeStudent.lastName} size="xl" />
                  </div>
                </div>

                <h2 className="text-base font-black text-slate-900">
                  {activeStudent.lastName}, {activeStudent.firstName}
                </h2>
                <p className="text-xs text-blue-600 font-bold mt-0.5">
                  {activeGrade?.name} "{activeSection?.name}" • {activeGrade?.level}
                </p>
                <p className="text-[11px] text-slate-400 font-mono mt-1">Cód: {activeStudent.studentCode || "EST-2026"}</p>

                {/* QR Code container */}
                <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-center gap-3">
                  <div className="w-12 h-12 bg-white p-1 rounded-lg border border-slate-200 flex items-center justify-center">
                    <QrCode className="w-10 h-10 text-slate-900" />
                  </div>
                  <div className="text-left text-[10px]">
                    <span className="font-bold text-slate-800 block">Fotocheck Digital QR</span>
                    <span className="text-slate-500 block">Válido para control de asistencia e ingreso escolar</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <span className="text-[11px] text-slate-500 font-semibold block">Asistencia Global</span>
                <p className="text-xl font-black text-emerald-600 mt-1">{attendanceStats.percent}%</p>
                <span className="text-[10px] text-slate-400">{attendanceStats.present} asistencias</span>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <span className="text-[11px] text-slate-500 font-semibold block">Estado de Cuenta</span>
                <p className="text-xl font-black text-slate-900 mt-1">
                  {activeStudentFees.filter((f) => f.status !== "Pagado").length === 0 ? (
                    <span className="text-emerald-600">Al Día</span>
                  ) : (
                    <span className="text-amber-600">
                      {activeStudentFees.filter((f) => f.status !== "Pagado").length} Pendiente(s)
                    </span>
                  )}
                </p>
                <span className="text-[10px] text-slate-400">Pensiones 2026</span>
              </div>
            </div>
          </div>

          {/* Right Column: Grades, Financial Summary & Excuses */}
          <div className="lg:col-span-8 space-y-6">
            {/* 1. Academic Grades Summary */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-blue-600" />
                  <span>Rendimiento Académico por Competencias</span>
                </h3>
                <span className="text-[11px] font-semibold text-slate-400">Bimestre Actual</span>
              </div>

              {studentGrades.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Aún no se han publicado calificaciones oficiales para el periodo.
                </p>
              ) : (
                <div className="space-y-2">
                  {courses.map((course) => {
                    const cGrades = studentGrades.filter((g) => g.courseId === course.id);
                    if (cGrades.length === 0) return null;
                    const latest = cGrades[cGrades.length - 1];

                    return (
                      <div
                        key={course.id}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{course.name}</p>
                          <p className="text-[10px] text-slate-500">{latest.competency}</p>
                        </div>
                        <div className="text-right">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-black ${
                              latest.literalScore === "AD"
                                ? "bg-emerald-100 text-emerald-800"
                                : latest.literalScore === "A"
                                ? "bg-blue-100 text-blue-800"
                                : latest.literalScore === "B"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {latest.literalScore || latest.numericScore}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Financial Fees & Receipts Summary (Read-Only) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-600" />
                  <span>Estado de Cuenta y Recibos Emitidos</span>
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                  Solo Lectura
                </span>
              </div>

              {activeStudentFees.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">
                  No hay obligaciones ni cuotas registradas para este estudiante.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeStudentFees.map((fee) => (
                    <div
                      key={fee.id}
                      className="p-3 rounded-xl border border-slate-200/70 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{fee.concept}</p>
                        <p className="text-[10px] text-slate-400">Vencimiento: {fee.dueDate}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-black text-slate-900 font-mono">S/ {fee.totalAmount.toFixed(2)}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            fee.status === "Pagado"
                              ? "bg-emerald-100 text-emerald-800"
                              : fee.status === "Vencido"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {fee.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Issued Receipts List (Read-Only) */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Recibos y Comprobantes de Pago ({activeStudentReceipts.length})
                </p>
                {activeStudentReceipts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">
                    Aún no se registran comprobantes emitidos.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeStudentReceipts.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-800">
                            {rec.receiptType} • <span className="font-mono text-blue-700">{rec.receiptNumber}</span>
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {rec.paymentDate} • {rec.paymentMethod} • {rec.concepts.join(", ")}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-black text-emerald-700 font-mono">S/ {rec.totalPaid.toFixed(2)}</p>
                          <span className="text-[10px] font-semibold text-slate-500">{rec.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SUBMIT JUSTIFICATION */}
      {isJustificationModalOpen && activeStudent && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSendJustification} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-500" />
                <span>Justificar Inasistencia</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsJustificationModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-950">
                <p className="font-bold">Estudiante: {activeStudent.lastName}, {activeStudent.firstName}</p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Fecha de la Falta:</label>
                <input
                  type="date"
                  required
                  value={justDate}
                  onChange={(e) => setJustDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Motivo Principal:</label>
                <select
                  value={justType}
                  onChange={(e) => setJustType(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                >
                  <option value="Salud">Motivo de Salud / Médico</option>
                  <option value="Familiar">Urgencia Familiar</option>
                  <option value="Trámite">Trámite Documentario</option>
                  <option value="Otro">Otro Motivo</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Explicación Detallada:</label>
                <textarea
                  required
                  rows={3}
                  value={justReason}
                  onChange={(e) => setJustReason(e.target.value)}
                  placeholder="Describe brevemente el motivo..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsJustificationModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmittingJust}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
              >
                {isSubmittingJust ? "Enviando..." : "Enviar a Dirección"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
