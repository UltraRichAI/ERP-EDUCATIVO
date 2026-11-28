import React, { useState, useMemo } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useErp } from "../../context/ErpContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { AdmissionApplicant, AdmissionStatus } from "../../types";
import {
  UserPlus,
  Search,
  CheckCircle2,
  Clock,
  FileCheck,
  Calendar,
  Layers,
  Sparkles,
  Phone,
  Mail,
  X,
  Plus,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  GraduationCap,
} from "lucide-react";

export const AdmissionsView: React.FC = () => {
  const { grades, sections } = useSchoolDatabase();
  const {
    admissionApplicants,
    createApplicant,
    updateApplicantStatus,
    deleteApplicant,
    convertApplicantToEnrolledStudent,
  } = useErp();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [enrollTarget, setEnrollTarget] = useState<{ applicant: AdmissionApplicant; sectionId: string; sectionName: string } | null>(null);

  // Form states
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dni, setDni] = useState("");
  const [birthDate, setBirthDate] = useState("2018-05-15");
  const [gender, setGender] = useState<"M" | "F">("M");
  const [targetLevel, setTargetLevel] = useState<"Inicial" | "Primaria" | "Secundaria">("Primaria");
  const [targetGradeId, setTargetGradeId] = useState(grades[0]?.id || "");
  const [prevSchool, setPrevSchool] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianDni, setGuardianDni] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [guardianRel, setGuardianRel] = useState("Padre");

  // Filtered applicants
  const filteredApplicants = useMemo(() => {
    return admissionApplicants.filter((app) => {
      const matchesSearch =
        `${app.studentLastName} ${app.studentFirstName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.dni.includes(searchTerm) ||
        app.applicantCode.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === "ALL" || app.status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [admissionApplicants, searchTerm, filterStatus]);

  // Handle create applicant
  const handleSaveApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !dni.trim() || !guardianName.trim()) {
      showToast("warning", "Campos obligatorios", "Completa los nombres, DNI y datos del apoderado.");
      return;
    }

    try {
      const newApp = await createApplicant({
        studentFirstName: firstName.trim(),
        studentLastName: lastName.trim(),
        dni: dni.trim(),
        birthDate,
        gender,
        targetLevel,
        targetGradeId: targetGradeId || grades[0]?.id || "grade-1",
        previousSchool: prevSchool.trim() || undefined,
        guardianName: guardianName.trim(),
        guardianDni: guardianDni.trim(),
        guardianPhone: guardianPhone.trim(),
        guardianEmail: guardianEmail.trim(),
        guardianRelationship: guardianRel,
        status: "Postulado",
        documentsChecked: {
          birthCertificate: true,
          previousGradesCard: true,
          dniCopies: true,
          medicalCertificate: false,
          psychologicalReport: false,
        },
      });

      showToast("success", "Postulante registrado", `Postulante ${newApp.applicantCode} registrado con éxito.`);
      setIsCreateModalOpen(false);
      setFirstName("");
      setLastName("");
      setDni("");
      setGuardianName("");
      setGuardianDni("");
      setGuardianPhone("");
      setGuardianEmail("");
    } catch {
      showToast("error", "Error", "No se pudo registrar al postulante.");
    }
  };

  // Handle 1-click enroll
  const handleDirectEnroll = (applicant: AdmissionApplicant) => {
    const availableSections = sections.filter((s) => s.gradeId === applicant.targetGradeId);
    const targetSection = availableSections[0];

    if (!targetSection) {
      showToast("warning", "Sin sección disponible", "No hay secciones creadas para este grado. Crea una sección primero en Grados y Cursos.");
      return;
    }

    setEnrollTarget({
      applicant,
      sectionId: targetSection.id,
      sectionName: targetSection.name,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold ring-1 ring-purple-500/20">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>Admisión & Prematrícula Online 2026</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-800 border border-purple-200">
                  ERP ADMISIONES
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Gestión de postulantes, verificación de requisitos, entrevistas y reserva de vacantes con matrícula en 1 clic.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar Nuevo Postulante</span>
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Total Postulantes</span>
          <p className="text-2xl font-black text-slate-900 mt-1">{admissionApplicants.length}</p>
          <span className="text-[10px] text-purple-600 font-semibold">Proceso de Admisión 2026</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">En Evaluación / Entrevista</span>
          <p className="text-2xl font-black text-amber-600 mt-1">
            {admissionApplicants.filter((a) => a.status === "En Evaluación" || a.status === "Postulado").length}
          </p>
          <span className="text-[10px] text-amber-700 font-semibold">Pendientes de dictamen</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Aprobados / Aptos</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">
            {admissionApplicants.filter((a) => a.status === "Aprobado").length}
          </p>
          <span className="text-[10px] text-emerald-700 font-semibold">Listos para matrícula</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Vacantes Reservadas</span>
          <p className="text-2xl font-black text-blue-600 mt-1">
            {admissionApplicants.filter((a) => a.status === "Vacante Reservada").length}
          </p>
          <span className="text-[10px] text-blue-700 font-semibold">Matriculados oficialmente</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre, DNI o código..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          {["ALL", "Postulado", "En Evaluación", "Aprobado", "Vacante Reservada"].map((statusKey) => (
            <button
              key={statusKey}
              type="button"
              onClick={() => setFilterStatus(statusKey)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                filterStatus === statusKey
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {statusKey === "ALL" ? "Todos" : statusKey}
            </button>
          ))}
        </div>
      </div>

      {/* Applicants Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Código & Postulante</th>
                <th className="px-4 py-3.5">Nivel & Grado</th>
                <th className="px-4 py-3.5">Apoderado & Contacto</th>
                <th className="px-4 py-3.5">Fecha Registro</th>
                <th className="px-4 py-3.5 text-center">Requisitos</th>
                <th className="px-4 py-3.5 text-center">Estado</th>
                <th className="px-4 py-3.5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredApplicants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400 text-xs">
                    <UserPlus className="w-8 h-8 mx-auto mb-2 opacity-40 text-purple-500" />
                    No se encontraron postulantes registrados con estos filtros.
                  </td>
                </tr>
              ) : (
                filteredApplicants.map((applicant) => {
                  const grade = grades.find((g) => g.id === applicant.targetGradeId);
                  return (
                    <tr key={applicant.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3">
                        <span className="font-mono font-bold text-purple-700 text-[11px] block">
                          {applicant.applicantCode}
                        </span>
                        <p className="font-bold text-slate-900">
                          {applicant.studentLastName}, {applicant.studentFirstName}
                        </p>
                        <span className="text-[10px] text-slate-400 font-mono">DNI: {applicant.dni}</span>
                      </td>

                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-800 block">
                          {grade?.name || "Grado"} ({applicant.targetLevel})
                        </span>
                        {applicant.previousSchool && (
                          <span className="text-[10px] text-slate-400 block truncate max-w-[140px]">
                            Col: {applicant.previousSchool}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{applicant.guardianName}</p>
                        <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                          <span className="flex items-center gap-1 font-mono">
                            <Phone className="w-3 h-3 text-slate-400" /> {applicant.guardianPhone || "-"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{applicant.submissionDate}</td>

                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {Object.values(applicant.documentsChecked).filter(Boolean).length}/5 docs
                        </span>
                      </td>

                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            applicant.status === "Vacante Reservada"
                              ? "bg-blue-100 text-blue-800"
                              : applicant.status === "Aprobado"
                              ? "bg-emerald-100 text-emerald-800"
                              : applicant.status === "En Evaluación"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          {applicant.status}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {applicant.status === "Postulado" && (
                            <button
                              type="button"
                              onClick={() => updateApplicantStatus(applicant.id, "En Evaluación")}
                              className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                            >
                              Evaluar
                            </button>
                          )}

                          {applicant.status === "En Evaluación" && (
                            <button
                              type="button"
                              onClick={() => updateApplicantStatus(applicant.id, "Aprobado")}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                            >
                              Aprobar
                            </button>
                          )}

                          {applicant.status === "Aprobado" && (
                            <button
                              type="button"
                              onClick={() => handleDirectEnroll(applicant)}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors flex items-center gap-1"
                            >
                              <GraduationCap className="w-3 h-3" /> Matricular
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => deleteApplicant(applicant.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Eliminar Postulación"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: CREATE APPLICANT */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveApplicant} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-purple-600" />
                <span>Registrar Postulante a Admisión</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200/80">
                <span className="font-bold text-purple-950 block">1. Datos del Estudiante Postulante</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nombres:</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Ej. Mateo Valentín"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Apellidos:</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Ej. Castillo Ramos"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">DNI:</label>
                  <input
                    type="text"
                    required
                    maxLength={8}
                    value={dni}
                    onChange={(e) => setDni(e.target.value)}
                    placeholder="8 dígitos"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha Nacimiento:</label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Sexo:</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                  >
                    <option value="M">Masculino (M)</option>
                    <option value="F">Femenino (F)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nivel Educativo:</label>
                  <select
                    value={targetLevel}
                    onChange={(e) => setTargetLevel(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                  >
                    <option value="Inicial">Inicial</option>
                    <option value="Primaria">Primaria</option>
                    <option value="Secundaria">Secundaria</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Grado al que postula:</label>
                  <select
                    value={targetGradeId}
                    onChange={(e) => setTargetGradeId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                  >
                    {grades.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.level} • {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200/80 mt-2">
                <span className="font-bold text-purple-950 block">2. Datos del Padre / Madre / Apoderado</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nombre Completo:</label>
                  <input
                    type="text"
                    required
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="Ej. Roberto Castillo Díaz"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">DNI Apoderado:</label>
                  <input
                    type="text"
                    required
                    maxLength={8}
                    value={guardianDni}
                    onChange={(e) => setGuardianDni(e.target.value)}
                    placeholder="8 dígitos"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Teléfono / WhatsApp:</label>
                  <input
                    type="text"
                    required
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    placeholder="999 888 777"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Correo Electrónico:</label>
                  <input
                    type="email"
                    value={guardianEmail}
                    onChange={(e) => setGuardianEmail(e.target.value)}
                    placeholder="apoderado@gmail.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
              >
                Registrar Postulación
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        id="confirm-direct-enroll"
        isOpen={!!enrollTarget}
        onClose={() => setEnrollTarget(null)}
        onConfirm={async () => {
          if (!enrollTarget) return;
          try {
            await convertApplicantToEnrolledStudent(enrollTarget.applicant.id, enrollTarget.sectionId);
            showToast(
              "success",
              "Matrícula completada",
              `${enrollTarget.applicant.studentFirstName} ${enrollTarget.applicant.studentLastName} fue matriculado en la sección "${enrollTarget.sectionName}".`
            );
          } catch {
            showToast("error", "Error de matrícula", "No se pudo procesar la matrícula del postulante.");
          } finally {
            setEnrollTarget(null);
          }
        }}
        title="Confirmar Matrícula Directa"
        message={
          enrollTarget
            ? `¿Deseas matricular formalmente a ${enrollTarget.applicant.studentFirstName} ${enrollTarget.applicant.studentLastName} en la sección "${enrollTarget.sectionName}"?`
            : ""
        }
        confirmText="Sí, matricular"
        variant="info"
      />
    </div>
  );
};
