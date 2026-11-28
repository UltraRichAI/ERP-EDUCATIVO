import React, { useState, useMemo } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useErp } from "../../context/ErpContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { StaffPayrollItem, StaffAttendanceLog, PaymentMethod } from "../../types";
import { UserAvatar } from "../../components/common/UserAvatar";
import {
  Briefcase,
  Calendar,
  Clock,
  DollarSign,
  FileText,
  Printer,
  Sparkles,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Plus,
  Building,
  UserCheck,
  ShieldAlert,
} from "lucide-react";

export const HumanResourcesView: React.FC = () => {
  const { teachers, institution } = useSchoolDatabase();
  const {
    staffPayrolls,
    staffAttendanceLogs,
    generateMonthlyPayroll,
    updatePayrollItem,
    recordStaffAttendance,
    markPayrollAsPaid,
  } = useErp();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeSubTab, setActiveSubTab] = useState<"planilla" | "asistencia" | "legajo">("planilla");

  // Payroll selection
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [isGeneratingPayroll, setIsGeneratingPayroll] = useState(false);

  // Payslip print modal
  const [printedSlip, setPrintedSlip] = useState<StaffPayrollItem | null>(null);

  // Staff Time Clock modal
  const [isClockModalOpen, setIsClockModalOpen] = useState(false);
  const [clockTeacherId, setClockTeacherId] = useState(teachers[0]?.id || "");
  const [clockTime, setClockTime] = useState("07:45");
  const [clockStatus, setClockStatus] = useState<"Puntual" | "Tardanza" | "Falta" | "Permiso">("Puntual");
  const [clockMinutesLate, setClockMinutesLate] = useState(0);

  // Current month payroll items
  const currentMonthPayrolls = useMemo(() => {
    return staffPayrolls.filter((p) => p.month === selectedMonth && p.year === selectedYear);
  }, [staffPayrolls, selectedMonth, selectedYear]);

  // Payroll totals
  const payrollTotals = useMemo(() => {
    const totalGross = currentMonthPayrolls.reduce((sum, p) => sum + p.baseSalary + p.bonusAmount, 0);
    const totalDeductions = currentMonthPayrolls.reduce((sum, p) => sum + p.totalDeductions, 0);
    const totalNet = currentMonthPayrolls.reduce((sum, p) => sum + p.netPayable, 0);
    return { totalGross, totalDeductions, totalNet };
  }, [currentMonthPayrolls]);

  // Handle generate payroll
  const handleRunPayroll = async () => {
    try {
      setIsGeneratingPayroll(true);
      const count = await generateMonthlyPayroll(selectedMonth, selectedYear);
      showToast("success", "Planilla calculada", `Se calcularon ${count} registros de planilla para el mes seleccionado.`);
    } catch {
      showToast("error", "Error de planilla", "No se pudo procesar la planilla docente.");
    } finally {
      setIsGeneratingPayroll(false);
    }
  };

  // Handle record clock attendance
  const handleSaveClock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clockTeacherId) {
      showToast("warning", "Docente requerido", "Selecciona un docente para registrar la marcación.");
      return;
    }
    try {
      await recordStaffAttendance({
        teacherId: clockTeacherId,
        date: new Date().toISOString().split("T")[0],
        checkInTime: clockTime,
        status: clockStatus,
        minutesLate: Number(clockMinutesLate),
      });
      showToast("success", "Marcación registrada", "Marcación horaria registrada en el reloj de personal.");
      setIsClockModalOpen(false);
    } catch {
      showToast("error", "Error de marcación", "No se pudo registrar la marcación horaria.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold ring-1 ring-indigo-500/20">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>Recursos Humanos & Planillas Docentes</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-100 text-indigo-800 border border-indigo-200">
                  ERP RRHH & NÓMINA
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Cálculo de haberes, liquidación mensual, retenciones AFP/ONP, control de asistencia y boletas de pago.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsClockModalOpen(true)}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Reloj Marcador de Personal</span>
          </button>

          <button
            type="button"
            onClick={handleRunPayroll}
            disabled={isGeneratingPayroll}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isGeneratingPayroll ? "Calculando..." : "Calcular Planilla del Mes"}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Total Remuneración Bruta</span>
          <p className="text-2xl font-black text-slate-900 mt-1">S/ {payrollTotals.totalGross.toFixed(2)}</p>
          <span className="text-[10px] text-indigo-600 font-semibold">{currentMonthPayrolls.length} docentes calculados</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Total Retenciones (AFP / ONP / Faltas)</span>
          <p className="text-2xl font-black text-rose-600 mt-1">S/ {payrollTotals.totalDeductions.toFixed(2)}</p>
          <span className="text-[10px] text-rose-700 font-semibold">Aportes previsionales y descuentos</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Total Neto a Pagar</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">S/ {payrollTotals.totalNet.toFixed(2)}</p>
          <span className="text-[10px] text-emerald-700 font-semibold">Presupuesto mensual de haberes</span>
        </div>
      </div>

      {/* Subtabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveSubTab("planilla")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === "planilla"
              ? "bg-indigo-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Planilla Mensual de Haberes</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("asistencia")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === "asistencia"
              ? "bg-indigo-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Registro de Marcación ({staffAttendanceLogs.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("legajo")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === "legajo"
              ? "bg-indigo-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Legajo & Contratos ({teachers.length})</span>
        </button>
      </div>

      {/* SUBTAB 1: PLANILLA MENSUAL */}
      {activeSubTab === "planilla" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50/50">
            <div>
              <h3 className="font-bold text-sm text-slate-800">Liquidación de Haberes del Personal Docente</h3>
              <p className="text-[11px] text-slate-400">Detalle de sueldo básico, bonificaciones, descuentos y neto a pagar</p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    Mes {m}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
              >
                <option value={2026}>2026</option>
                <option value={2025}>2025</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Docente / Personal</th>
                  <th className="px-4 py-3.5">Régimen Pensión</th>
                  <th className="px-4 py-3.5 text-right">Básico</th>
                  <th className="px-4 py-3.5 text-right">Bonificación</th>
                  <th className="px-4 py-3.5 text-right">Descuentos</th>
                  <th className="px-4 py-3.5 text-right">Neto a Pagar</th>
                  <th className="px-4 py-3.5 text-center">Estado</th>
                  <th className="px-4 py-3.5 text-center">Boleta & Pago</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {currentMonthPayrolls.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center text-slate-400 text-xs">
                      <Briefcase className="w-8 h-8 mx-auto mb-2 opacity-40 text-indigo-500" />
                      No se ha calculado la planilla para este mes. Haz clic en "Calcular Planilla del Mes".
                    </td>
                  </tr>
                ) : (
                  currentMonthPayrolls.map((item) => {
                    const teacher = teachers.find((t) => t.id === item.teacherId);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3">
                          <p className="font-bold text-slate-900">
                            {teacher ? `${teacher.lastName}, ${teacher.firstName}` : "Docente"}
                          </p>
                          <span className="text-[10px] text-slate-400 font-mono">DNI: {teacher?.dni || "-"}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            {item.pensionSystemName || "AFP Integra"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-slate-700">
                          S/ {item.baseSalary.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-600">
                          +S/ {item.bonusAmount.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-rose-600">
                          -S/ {item.totalDeductions.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-black text-slate-900">
                          S/ {item.netPayable.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              item.status === "Pagado"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPrintedSlip(item)}
                              className="p-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                              title="Ver Boleta de Pago"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            {item.status !== "Pagado" && (
                              <button
                                type="button"
                                onClick={() => {
                                  markPayrollAsPaid(item.id, "Transferencia");
                                  showToast("success", "Pago registrado", "Haberes marcados como pagados.");
                                }}
                                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                              >
                                Pagar
                              </button>
                            )}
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
      )}

      {/* SUBTAB 2: REGISTRO DE MARCACIÓN */}
      {activeSubTab === "asistencia" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h3 className="font-bold text-sm text-slate-800">Reloj Marcador & Control de Asistencia del Personal</h3>
              <p className="text-[11px] text-slate-400">Puntualidad, minutos de tardanza y justificaciones de jornada</p>
            </div>
            <button
              type="button"
              onClick={() => setIsClockModalOpen(true)}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Nueva Marcación
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Fecha</th>
                  <th className="px-4 py-3.5">Docente</th>
                  <th className="px-4 py-3.5">Hora Ingreso</th>
                  <th className="px-4 py-3.5">Tardanza (Minutos)</th>
                  <th className="px-4 py-3.5 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {staffAttendanceLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-slate-400 text-xs">
                      <Clock className="w-8 h-8 mx-auto mb-2 opacity-40 text-indigo-500" />
                      No hay registros de marcación horaria todavía.
                    </td>
                  </tr>
                ) : (
                  staffAttendanceLogs.map((log) => {
                    const teacher = teachers.find((t) => t.id === log.teacherId);
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3 font-mono text-slate-600">{log.date}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {teacher ? `${teacher.lastName}, ${teacher.firstName}` : "Docente"}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-indigo-700">{log.checkInTime}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">
                          {log.minutesLate > 0 ? `${log.minutesLate} min` : "0 min (A tiempo)"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              log.status === "Puntual"
                                ? "bg-emerald-100 text-emerald-800"
                                : log.status === "Tardanza"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 3: LEGAJO & CONTRATOS */}
      {activeSubTab === "legajo" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {teachers.map((teacher) => (
            <div key={teacher.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center gap-3">
                <UserAvatar firstName={teacher.firstName} lastName={teacher.lastName} size="md" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    {teacher.lastName}, {teacher.firstName}
                  </h4>
                  <p className="text-xs text-indigo-600 font-semibold">{teacher.specialty || "Docente"}</p>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1 font-mono text-slate-600">
                <div className="flex justify-between">
                  <span>DNI:</span>
                  <span className="font-bold text-slate-800">{teacher.dni}</span>
                </div>
                <div className="flex justify-between">
                  <span>Teléfono:</span>
                  <span className="text-slate-800">{teacher.phone || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Fecha Ingreso:</span>
                  <span className="text-slate-800">{teacher.hireDate || "2024-03-01"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: TIME CLOCK RECORD */}
      {isClockModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveClock} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-600" />
                <span>Registrar Marcación de Personal</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsClockModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Docente / Empleado:</label>
                <select
                  value={clockTeacherId}
                  onChange={(e) => setClockTeacherId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.lastName}, {t.firstName} ({t.dni})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Hora de Ingreso:</label>
                  <input
                    type="time"
                    required
                    value={clockTime}
                    onChange={(e) => setClockTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Estado de Asistencia:</label>
                  <select
                    value={clockStatus}
                    onChange={(e) => setClockStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                  >
                    <option value="Puntual">Puntual</option>
                    <option value="Tardanza">Tardanza</option>
                    <option value="Falta">Falta</option>
                    <option value="Permiso">Permiso Oficial</option>
                  </select>
                </div>
              </div>

              {clockStatus === "Tardanza" && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Minutos de Tardanza:</label>
                  <input
                    type="number"
                    min="1"
                    value={clockMinutesLate}
                    onChange={(e) => setClockMinutesLate(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono font-bold"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsClockModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
              >
                Registrar Marcación
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: PRINTABLE PAYSLIP (BOLETA DE HABERES) */}
      {printedSlip && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h3 className="font-black text-slate-900 text-base">Boleta Oficial de Remuneraciones</h3>
              </div>
              <button
                type="button"
                onClick={() => setPrintedSlip(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 rounded-xl border border-slate-300 bg-slate-50/50 space-y-4 font-mono text-xs">
              <div className="text-center border-b border-slate-200 pb-3">
                <h4 className="font-black text-base text-slate-900 font-sans">{institution.name}</h4>
                <p className="text-[11px] text-slate-500">Régimen Laboral Privado / Docente Escolar</p>
                <div className="mt-2 inline-block px-3 py-1 rounded bg-slate-900 text-white font-bold text-xs">
                  BOLETA DE PAGO • MES {printedSlip.month} / {printedSlip.year}
                </div>
              </div>

              <div className="space-y-1 text-[11px] border-b border-slate-200 pb-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">Docente:</span>
                  <span className="font-bold text-slate-900">
                    {(() => {
                      const t = teachers.find((tc) => tc.id === printedSlip.teacherId);
                      return t ? `${t.lastName}, ${t.firstName}` : "Docente";
                    })()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Régimen Pensionario:</span>
                  <span className="font-bold text-slate-800">{printedSlip.pensionSystemName || "AFP Integra"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Horas Pedagógicas Semanales:</span>
                  <span className="font-bold text-slate-800">{printedSlip.pedagogicalHours} hrs</span>
                </div>
              </div>

              {/* Items Breakdown */}
              <div className="space-y-1.5 border-b border-slate-200 pb-3">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-800">Sueldo Básico:</span>
                  <span className="text-slate-900 font-bold">S/ {printedSlip.baseSalary.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-emerald-700">Bonificación por Preparación:</span>
                  <span className="text-emerald-700 font-bold">+S/ {printedSlip.bonusAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-rose-700">Aporte Previsional Obligatorio (13%):</span>
                  <span className="text-rose-700 font-bold">-S/ {printedSlip.deductionPensionSystem.toFixed(2)}</span>
                </div>
              </div>

              <div className="text-right text-xs">
                <p className="text-base font-black text-emerald-700">
                  NETO A COBRAR: S/ {printedSlip.netPayable.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPrintedSlip(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Boleta</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
