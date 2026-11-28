import React, { useState, useMemo } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useErp } from "../../context/ErpContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { InfirmaryAttention, PsychopedagogyCase, StudentMedicalRecord } from "../../types";
import {
  HeartPulse,
  Stethoscope,
  Brain,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Phone,
  ShieldAlert,
  X,
  FileText,
  UserCheck,
} from "lucide-react";

export const WellnessView: React.FC = () => {
  const { students } = useSchoolDatabase();
  const {
    medicalRecords,
    infirmaryAttentions,
    psychopedagogyCases,
    saveMedicalRecord,
    recordInfirmaryVisit,
    updateInfirmaryVisitStatus,
    createPsychopedagogyCase,
    updatePsychopedagogyCase,
  } = useErp();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeSubTab, setActiveSubTab] = useState<"topico" | "fichas" | "psicopedagogia">("topico");

  // Infirmary visit modal
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [visitStudentId, setVisitStudentId] = useState(students[0]?.id || "");
  const [visitReason, setVisitReason] = useState<InfirmaryAttention["reason"]>("Dolor de Cabeza / Estómago");
  const [visitSymptoms, setVisitSymptoms] = useState("");
  const [visitTreatment, setVisitTreatment] = useState("");
  const [visitTemp, setVisitTemp] = useState(36.5);
  const [visitRestMin, setVisitRestMin] = useState(20);
  const [visitNotifiedGuardian, setVisitNotifiedGuardian] = useState(false);

  // Psycho case modal
  const [isPsychoModalOpen, setIsPsychoModalOpen] = useState(false);
  const [psychoStudentId, setPsychoStudentId] = useState(students[0]?.id || "");
  const [psychoCategory, setPsychoCategory] = useState<PsychopedagogyCase["category"]>("Adaptación & Social");
  const [psychoDesc, setPsychoDesc] = useState("");
  const [psychoRecs, setPsychoRecs] = useState("");

  // Medical Record modal
  const [isMedicalModalOpen, setIsMedicalModalOpen] = useState(false);
  const [medStudentId, setMedStudentId] = useState(students[0]?.id || "");
  const [medBlood, setMedBlood] = useState<StudentMedicalRecord["bloodType"]>("O+");
  const [medAllergies, setMedAllergies] = useState("");
  const [medInsurance, setMedInsurance] = useState("EsSalud");
  const [medEmergContact, setMedEmergContact] = useState("");
  const [medEmergPhone, setMedEmergPhone] = useState("");

  // Handle create visit
  const handleSaveVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitSymptoms || !visitTreatment) {
      showToast("warning", "Datos incompletos", "Ingresa los síntomas y el tratamiento aplicado.");
      return;
    }
    try {
      await recordInfirmaryVisit({
        studentId: visitStudentId,
        date: new Date().toISOString().split("T")[0],
        time: new Date().toTimeString().slice(0, 5),
        reason: visitReason,
        symptoms: visitSymptoms,
        treatmentGiven: visitTreatment,
        temperature: Number(visitTemp),
        restMinutes: Number(visitRestMin),
        notifiedGuardian: visitNotifiedGuardian,
        attendedBy: currentUser?.name || "Lic. Enfermería Escolar",
        status: "En Tópico",
      });
      showToast("success", "Atención registrada", "Atención médica registrada en el Tópico Escolar.");
      setIsVisitModalOpen(false);
      setVisitSymptoms("");
      setVisitTreatment("");
    } catch {
      showToast("error", "Error", "No se pudo registrar la atención médica.");
    }
  };

  // Handle create psycho case
  const handleSavePsycho = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!psychoDesc) {
      showToast("warning", "Campo obligatorio", "Ingresa la descripción del caso.");
      return;
    }
    try {
      await createPsychopedagogyCase({
        studentId: psychoStudentId,
        referralDate: new Date().toISOString().split("T")[0],
        referredBy: "Tutor de Aula",
        category: psychoCategory,
        description: psychoDesc,
        status: "En Seguimiento",
        sessionsHeld: 1,
        recommendationsForTeachers: psychoRecs,
        specialistName: currentUser?.name || "Dpto. Psicopedagógico",
      });
      showToast("success", "Expediente abierto", "Expediente psicopedagógico abierto con éxito.");
      setIsPsychoModalOpen(false);
      setPsychoDesc("");
      setPsychoRecs("");
    } catch {
      showToast("error", "Error", "No se pudo registrar el caso psicopedagógico.");
    }
  };

  // Handle save medical record
  const handleSaveMedical = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveMedicalRecord({
        studentId: medStudentId,
        bloodType: medBlood,
        allergies: medAllergies ? medAllergies.split(",").map((s) => s.trim()) : [],
        chronicConditions: [],
        healthInsurance: medInsurance,
        emergencyContactName: medEmergContact || "Apoderado",
        emergencyContactPhone: medEmergPhone || "999 888 777",
        vaccinesComplete: true,
      });
      showToast("success", "Ficha actualizada", "Ficha médica actualizada correctamente.");
      setIsMedicalModalOpen(false);
    } catch {
      showToast("error", "Error", "No se pudo guardar la ficha médica.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold ring-1 ring-rose-500/20">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>Bienestar Estudiantil & Tópico Escolar</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">
                  ERP BIENESTAR
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Atención médica en enfermería, ficha de salud/alergias y expedientes psicopedagógicos de convivencia escolar.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {activeSubTab === "topico" && (
            <button
              type="button"
              onClick={() => setIsVisitModalOpen(true)}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" /> Registrar Atención Médica
            </button>
          )}

          {activeSubTab === "fichas" && (
            <button
              type="button"
              onClick={() => setIsMedicalModalOpen(true)}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" /> Nueva Ficha Médica
            </button>
          )}

          {activeSubTab === "psicopedagogia" && (
            <button
              type="button"
              onClick={() => setIsPsychoModalOpen(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" /> Nuevo Caso Psicopedagógico
            </button>
          )}
        </div>
      </div>

      {/* Subtabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveSubTab("topico")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === "topico"
              ? "bg-rose-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5" />
          <span>Tópico & Atenciones Diarias ({infirmaryAttentions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("fichas")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === "fichas"
              ? "bg-rose-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Fichas Médicas & Alergias ({medicalRecords.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("psicopedagogia")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === "psicopedagogia"
              ? "bg-purple-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <Brain className="w-3.5 h-3.5" />
          <span>Psicopedagogía & Tutoría ({psychopedagogyCases.length})</span>
        </button>
      </div>

      {/* SUBTAB 1: TÓPICO */}
      {activeSubTab === "topico" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Código & Hora</th>
                <th className="px-4 py-3.5">Estudiante</th>
                <th className="px-4 py-3.5">Motivo / Diagnóstico</th>
                <th className="px-4 py-3.5">Tratamiento & Reposo</th>
                <th className="px-4 py-3.5 text-center">Apoderado</th>
                <th className="px-4 py-3.5 text-center">Estado</th>
                <th className="px-4 py-3.5 text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {infirmaryAttentions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400 text-xs">
                    <HeartPulse className="w-8 h-8 mx-auto mb-2 opacity-40 text-rose-500" />
                    No hay atenciones médicas registradas hoy en el tópico escolar.
                  </td>
                </tr>
              ) : (
                infirmaryAttentions.map((att) => {
                  const student = students.find((s) => s.id === att.studentId);
                  return (
                    <tr key={att.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3 font-mono">
                        <span className="font-bold text-rose-700 block">{att.attentionCode}</span>
                        <span className="text-[10px] text-slate-400">{att.date} • {att.time}</span>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {student ? `${student.lastName}, ${student.firstName}` : "Estudiante"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-800 block">{att.reason}</span>
                        <span className="text-[10px] text-slate-500">{att.symptoms}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <p>{att.treatmentGiven}</p>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Temp: {att.temperature || "36.5"}°C • Reposo: {att.restMinutes} min
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {att.notifiedGuardian ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Avisado
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                            No requerido
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            att.status === "Retornado al Aula"
                              ? "bg-emerald-100 text-emerald-800"
                              : att.status === "En Tópico"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {att.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {att.status === "En Tópico" && (
                          <button
                            type="button"
                            onClick={() => {
                              updateInfirmaryVisitStatus(att.id, "Retornado al Aula");
                              showToast("success", "Alta médica", "Estudiante dado de alta y retornado a su aula.");
                            }}
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer"
                          >
                            Dar de Alta
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* SUBTAB 2: FICHAS MÉDICAS */}
      {activeSubTab === "fichas" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {medicalRecords.length === 0 ? (
            <div className="col-span-3 bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
              No hay fichas médicas registradas. Haz clic en "Nueva Ficha Médica".
            </div>
          ) : (
            medicalRecords.map((record) => {
              const student = students.find((s) => s.id === record.studentId);
              return (
                <div key={record.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        {student ? `${student.lastName}, ${student.firstName}` : "Estudiante"}
                      </h4>
                      <span className="text-[11px] text-slate-400 font-mono">DNI: {student?.dni || "-"}</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 font-black font-mono text-xs">
                      {record.bloodType}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1.5 text-slate-600">
                    <div className="flex justify-between">
                      <span className="font-semibold">Seguro Médico:</span>
                      <span className="font-bold text-slate-900">{record.healthInsurance}</span>
                    </div>
                    <div>
                      <span className="font-semibold block">Alergias Conocidas:</span>
                      <span className="text-rose-700 font-bold">
                        {record.allergies.length > 0 ? record.allergies.join(", ") : "Ninguna registrada"}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-200/80">
                      <span>Contacto Urgencia:</span>
                      <span className="font-bold text-slate-800">{record.emergencyContactPhone}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SUBTAB 3: PSICOPEDAGOGÍA */}
      {activeSubTab === "psicopedagogia" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">N° Caso</th>
                <th className="px-4 py-3.5">Estudiante</th>
                <th className="px-4 py-3.5">Área / Categoría</th>
                <th className="px-4 py-3.5">Descripción & Sesiones</th>
                <th className="px-4 py-3.5 text-center">Estado</th>
                <th className="px-4 py-3.5 text-center">Especialista</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {psychopedagogyCases.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400 text-xs">
                    <Brain className="w-8 h-8 mx-auto mb-2 opacity-40 text-purple-500" />
                    No hay casos psicopedagógicos activos.
                  </td>
                </tr>
              ) : (
                psychopedagogyCases.map((cs) => {
                  const student = students.find((s) => s.id === cs.studentId);
                  return (
                    <tr key={cs.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3 font-mono font-bold text-purple-700">{cs.caseNumber}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {student ? `${student.lastName}, ${student.firstName}` : "Estudiante"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{cs.category}</td>
                      <td className="px-4 py-3 text-slate-600">
                        <p>{cs.description}</p>
                        <span className="text-[10px] text-purple-600 font-semibold">{cs.sessionsHeld} sesiones realizadas</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            cs.status === "Cerrado"
                              ? "bg-slate-100 text-slate-800"
                              : "bg-purple-100 text-purple-800"
                          }`}
                        >
                          {cs.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-slate-700">{cs.specialistName}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: INFIRMARY ATTENTION */}
      {isVisitModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveVisit} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">Atención en Tópico Escolar</h3>
              <button type="button" onClick={() => setIsVisitModalOpen(false)} className="text-slate-400 cursor-pointer">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Estudiante Atendido:</label>
                <select
                  value={visitStudentId}
                  onChange={(e) => setVisitStudentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.lastName}, {s.firstName} ({s.dni})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Motivo de Consulta:</label>
                <select
                  value={visitReason}
                  onChange={(e) => setVisitReason(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  <option value="Dolor de Cabeza / Estómago">Dolor de Cabeza / Estómago</option>
                  <option value="Fiebre">Fiebre / Temperatura Alta</option>
                  <option value="Caída / Golpe">Caída / Golpe / Traumatismo</option>
                  <option value="Herida Leve">Herida Leve / Raspadura</option>
                  <option value="Reacción Alérgica">Reacción Alérgica</option>
                  <option value="Otro">Otro Síntoma</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Síntomas Reportados:</label>
                <input
                  type="text"
                  required
                  value={visitSymptoms}
                  onChange={(e) => setVisitSymptoms(e.target.value)}
                  placeholder="Ej. Cefalea intensa y mareos..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Tratamiento / Medicación Administrada:</label>
                <input
                  type="text"
                  required
                  value={visitTreatment}
                  onChange={(e) => setVisitTreatment(e.target.value)}
                  placeholder="Ej. Reposo 20 min, hidratación..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Temperatura (°C):</label>
                  <input
                    type="number"
                    step="0.1"
                    value={visitTemp}
                    onChange={(e) => setVisitTemp(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Minutos Reposo:</label>
                  <input
                    type="number"
                    value={visitRestMin}
                    onChange={(e) => setVisitRestMin(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="notify-guard"
                  checked={visitNotifiedGuardian}
                  onChange={(e) => setVisitNotifiedGuardian(e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600"
                />
                <label htmlFor="notify-guard" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Se notificó telefónicamente al apoderado
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setIsVisitModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer">
                Registrar Atención
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: PSYCHO CASE */}
      {isPsychoModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSavePsycho} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">Nuevo Caso Psicopedagógico</h3>
              <button type="button" onClick={() => setIsPsychoModalOpen(false)} className="text-slate-400 cursor-pointer">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Estudiante:</label>
                <select
                  value={psychoStudentId}
                  onChange={(e) => setPsychoStudentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.lastName}, {s.firstName} ({s.dni})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Área / Categoría:</label>
                <select
                  value={psychoCategory}
                  onChange={(e) => setPsychoCategory(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  <option value="Adaptación & Social">Adaptación & Social</option>
                  <option value="Conductual">Conductual</option>
                  <option value="Dificultad de Aprendizaje">Dificultad de Aprendizaje</option>
                  <option value="Convivencia Escolar">Convivencia Escolar</option>
                  <option value="Orientación Vocacional">Orientación Vocacional</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Descripción del Caso:</label>
                <textarea
                  rows={3}
                  required
                  value={psychoDesc}
                  onChange={(e) => setPsychoDesc(e.target.value)}
                  placeholder="Detalles de la observación o entrevista inicial..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Recomendaciones para Docentes / Tutores:</label>
                <textarea
                  rows={2}
                  value={psychoRecs}
                  onChange={(e) => setPsychoRecs(e.target.value)}
                  placeholder="Pautas de acompañamiento pedagógico..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setIsPsychoModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer">
                Abrir Expediente
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: MEDICAL RECORD */}
      {isMedicalModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveMedical} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">Ficha Médica del Alumno</h3>
              <button type="button" onClick={() => setIsMedicalModalOpen(false)} className="text-slate-400 cursor-pointer">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Estudiante:</label>
                <select
                  value={medStudentId}
                  onChange={(e) => setMedStudentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.lastName}, {s.firstName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Grupo Sanguíneo:</label>
                  <select
                    value={medBlood}
                    onChange={(e) => setMedBlood(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-bold"
                  >
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Seguro de Salud:</label>
                  <select
                    value={medInsurance}
                    onChange={(e) => setMedInsurance(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  >
                    <option value="EsSalud">EsSalud</option>
                    <option value="SIS">SIS (Seguro Integral)</option>
                    <option value="Rímac Seguros">Rímac</option>
                    <option value="Pacífico">Pacífico</option>
                    <option value="Particular">Particular</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Alergias (Separadas por comas):</label>
                <input
                  type="text"
                  value={medAllergies}
                  onChange={(e) => setMedAllergies(e.target.value)}
                  placeholder="Ej. Penicilina, Maní, Polvo"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contacto de Emergencia:</label>
                  <input
                    type="text"
                    value={medEmergContact}
                    onChange={(e) => setMedEmergContact(e.target.value)}
                    placeholder="Nombre del apoderado"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Teléfono Emergencia:</label>
                  <input
                    type="text"
                    value={medEmergPhone}
                    onChange={(e) => setMedEmergPhone(e.target.value)}
                    placeholder="999 888 777"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setIsMedicalModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer">
                Guardar Ficha
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
