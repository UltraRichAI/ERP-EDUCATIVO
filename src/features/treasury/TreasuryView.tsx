import React, { useState, useMemo } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useErp } from "../../context/ErpContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { downloadSafeCsv } from "../../utils/csv";
import { PaymentReceipt, PaymentMethod, StudentFee, SchoolExpense } from "../../types";
import {
  DollarSign,
  Receipt,
  CreditCard,
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  Search,
  Printer,
  Calendar,
  AlertCircle,
  CheckCircle2,
  X,
  FileSpreadsheet,
  Building,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Layers,
  Banknote,
  RotateCcw,
  Check,
  Clock,
} from "lucide-react";

export const TreasuryView: React.FC = () => {
  const { students, grades, sections, institution } = useSchoolDatabase();
  const {
    studentFees,
    paymentReceipts,
    schoolExpenses,
    generateSectionFees,
    createStudentFee,
    updateStudentFee,
    deleteStudentFee,
    processPayment,
    cancelReceipt,
    addSchoolExpense,
    deleteSchoolExpense,
  } = useErp();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeSubTab, setActiveSubTab] = useState<"caja" | "pensiones" | "recibos" | "egresos" | "morosidad">("caja");

  // Filters & searches
  const [cajaSearch, setCajaSearch] = useState("");
  const [selectedStudentForPayment, setSelectedStudentForPayment] = useState<string | null>(null);
  const [selectedFeeIdsForPayment, setSelectedFeeIdsForPayment] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Efectivo");
  const [receiptType, setReceiptType] = useState<PaymentReceipt["receiptType"]>("Boleta Electrónica");
  const [referenceCode, setReferenceCode] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Receipt Preview / Print modal
  const [printedReceipt, setPrintedReceipt] = useState<PaymentReceipt | null>(null);
  const [receiptToCancel, setReceiptToCancel] = useState<PaymentReceipt | null>(null);

  // Batch fee generator modal
  const [isBatchFeeModalOpen, setIsBatchFeeModalOpen] = useState(false);
  const [batchSectionId, setBatchSectionId] = useState(sections[0]?.id || "");
  const [batchConcept, setBatchConcept] = useState("Pensión Marzo 2026");
  const [batchAmount, setBatchAmount] = useState(280);
  const [batchDueDate, setBatchDueDate] = useState("2026-03-31");

  // Expense modal
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseCategory, setExpenseCategory] = useState<SchoolExpense["category"]>("Servicios Básicos");
  const [expenseDesc, setExpenseDesc] = useState("");
  const [expenseAmount, setExpenseAmount] = useState(150);
  const [expenseSupplier, setExpenseSupplier] = useState("");
  const [expenseReceiptNo, setExpenseReceiptNo] = useState("");
  const [expenseMethod, setExpenseMethod] = useState<PaymentMethod>("Transferencia");

  // Financial Metrics Calculation
  const totalIncome = useMemo(() => {
    return paymentReceipts
      .filter((r) => r.status === "Emitido")
      .reduce((sum, r) => sum + r.totalPaid, 0);
  }, [paymentReceipts]);

  const totalExpenses = useMemo(() => {
    return schoolExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [schoolExpenses]);

  const netBalance = totalIncome - totalExpenses;

  const totalPendingReceivables = useMemo(() => {
    return studentFees
      .filter((f) => f.status === "Pendiente" || f.status === "Vencido")
      .reduce((sum, f) => sum + f.totalAmount, 0);
  }, [studentFees]);

  const overdueFees = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    return studentFees.filter((f) => (f.status === "Pendiente" || f.status === "Vencido") && f.dueDate < today);
  }, [studentFees]);

  // Selected student pending fees
  const selectedStudentPendingFees = useMemo(() => {
    if (!selectedStudentForPayment) return [];
    return studentFees.filter((f) => f.studentId === selectedStudentForPayment && f.status !== "Pagado");
  }, [selectedStudentForPayment, studentFees]);

  const selectedStudentObj = useMemo(() => {
    return students.find((s) => s.id === selectedStudentForPayment);
  }, [selectedStudentForPayment, students]);

  // Handle Process Payment
  const handleExecutePayment = async () => {
    if (!selectedStudentForPayment || selectedFeeIdsForPayment.length === 0) {
      showToast("warning", "Cuotas requeridas", "Selecciona al menos una cuota a pagar.");
      return;
    }

    try {
      setIsProcessingPayment(true);
      const receipt = await processPayment({
        studentId: selectedStudentForPayment,
        feeIds: selectedFeeIdsForPayment,
        paymentMethod,
        receiptType,
        referenceCode,
        notes: paymentNotes,
        cashierName: currentUser?.name || "Cajero Institucional",
      });

      showToast("success", "Pago procesado", `Comprobante ${receipt.receiptNumber} emitido correctamente.`);
      setSelectedFeeIdsForPayment([]);
      setReferenceCode("");
      setPaymentNotes("");
      setPrintedReceipt(receipt);
    } catch {
      showToast("error", "Error de caja", "No se pudo procesar el cobro.");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  // Handle Generate Batch Fees
  const handleGenerateBatch = async () => {
    if (!batchSectionId || !batchConcept || batchAmount <= 0) {
      showToast("warning", "Datos incompletos", "Completa los datos del cronograma con un monto válido.");
      return;
    }
    try {
      const count = await generateSectionFees(batchSectionId, batchConcept, batchAmount, batchDueDate);
      showToast("success", "Cuotas generadas", `Se generaron ${count} cuotas de pago para la sección seleccionada.`);
      setIsBatchFeeModalOpen(false);
    } catch {
      showToast("error", "Error", "No se pudieron generar las cuotas.");
    }
  };

  // Handle Create Expense
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseDesc || expenseAmount <= 0 || !expenseSupplier) {
      showToast("warning", "Campos obligatorios", "Ingresa la descripción, monto válido y proveedor.");
      return;
    }
    try {
      await addSchoolExpense({
        category: expenseCategory,
        description: expenseDesc,
        amount: Number(expenseAmount),
        expenseDate: new Date().toISOString().split("T")[0],
        supplierName: expenseSupplier,
        receiptNumber: expenseReceiptNo,
        paymentMethod: expenseMethod,
        recordedBy: currentUser?.name || "Administrador",
      });
      showToast("success", "Gasto registrado", "Gasto institucional registrado correctamente.");
      setIsExpenseModalOpen(false);
      setExpenseDesc("");
      setExpenseSupplier("");
      setExpenseReceiptNo("");
    } catch {
      showToast("error", "Error", "No se pudo registrar el gasto.");
    }
  };

  const handleExportOverdueCsv = () => {
    if (overdueFees.length === 0) {
      showToast("info", "Sin cuotas vencidas", "No hay estudiantes morosos para exportar.");
      return;
    }
    const headers = ["N°", "Código Alumno", "DNI", "Estudiante", "Concepto", "Fecha Vencimiento", "Monto (S/)", "Estado"];
    const rows = overdueFees.map((fee, idx) => {
      const st = students.find((s) => s.id === fee.studentId);
      return [
        idx + 1,
        st?.studentCode || "",
        st?.dni || "",
        st ? `${st.lastName}, ${st.firstName}` : "Estudiante",
        fee.concept,
        fee.dueDate,
        fee.totalAmount.toFixed(2),
        fee.status,
      ];
    });
    downloadSafeCsv(`Reporte_Morosidad_${new Date().toISOString().split("T")[0]}.csv`, headers, rows);
    showToast("success", "Reporte exportado", `Se descargaron ${overdueFees.length} cuotas vencidas en formato CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold ring-1 ring-emerald-500/20">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>Tesorería & Facturación Escolar</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  ERP FINANZAS
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Control de pensiones, caja chica, emisión de boletas/recibos, morosidad y balance institucional.
              </p>
            </div>
          </div>
        </div>

        {/* Quick action buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsBatchFeeModalOpen(true)}
            className="px-3.5 py-2 bg-blue-50 text-[#1890ff] hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Generar Pensiones en Lote</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpenseModalOpen(true)}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Registrar Gasto</span>
          </button>
        </div>
      </div>

      {/* Financial KPIs Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Recaudación Total */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Recaudado</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">S/ {totalIncome.toFixed(2)}</p>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-600 font-semibold">
            <CheckCircle2 className="w-3 h-3" />
            <span>{paymentReceipts.filter((r) => r.status === "Emitido").length} comprobantes emitidos</span>
          </div>
        </div>

        {/* Cuentas por Cobrar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Cuentas por Cobrar</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-600 mt-2">S/ {totalPendingReceivables.toFixed(2)}</p>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-amber-700 font-semibold">
            <AlertCircle className="w-3 h-3" />
            <span>{studentFees.filter((f) => f.status === "Pendiente").length} cuotas pendientes</span>
          </div>
        </div>

        {/* Egresos Institucionales */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Gastos / Egresos</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-rose-600 mt-2">S/ {totalExpenses.toFixed(2)}</p>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-slate-500">
            <span>{schoolExpenses.length} operaciones registradas</span>
          </div>
        </div>

        {/* Saldo Neto en Caja */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Saldo Neto Disponible</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <p className={`text-2xl font-black mt-2 ${netBalance >= 0 ? "text-slate-900" : "text-rose-600"}`}>
            S/ {netBalance.toFixed(2)}
          </p>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-blue-600 font-semibold">
            <span>Balance financiero operativo</span>
          </div>
        </div>
      </div>

      {/* Subtabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveSubTab("caja")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeSubTab === "caja"
              ? "bg-[#1890ff] text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Ventanilla de Cobranza (Caja)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("pensiones")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeSubTab === "pensiones"
              ? "bg-[#1890ff] text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Cronograma de Pensiones ({studentFees.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("recibos")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeSubTab === "recibos"
              ? "bg-[#1890ff] text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80"
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Comprobantes Emitidos ({paymentReceipts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("egresos")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeSubTab === "egresos"
              ? "bg-[#1890ff] text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80"
          }`}
        >
          <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />
          <span>Gastos / Egresos ({schoolExpenses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("morosidad")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeSubTab === "morosidad"
              ? "bg-rose-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80"
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
          <span>Control de Morosidad ({overdueFees.length})</span>
        </button>
      </div>

      {/* SUBTAB 1: VENTANILLA DE COBRANZA (CAJA) */}
      {activeSubTab === "caja" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Student Selector */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Search className="w-4 h-4 text-blue-500" />
                <span>1. Buscar Estudiante para Cobro</span>
              </h3>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={cajaSearch}
                  onChange={(e) => setCajaSearch(e.target.value)}
                  placeholder="Buscar por apellido, nombre o DNI..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                />
              </div>

              {/* Student Results List */}
              <div className="space-y-1.5 max-h-[360px] overflow-y-auto custom-scrollbar">
                {students
                  .filter((s) => {
                    if (!cajaSearch) return true;
                    const q = cajaSearch.toLowerCase();
                    return `${s.lastName} ${s.firstName}`.toLowerCase().includes(q) || s.dni?.includes(q);
                  })
                  .map((student) => {
                    const isSelected = selectedStudentForPayment === student.id;
                    const studentUnpaidCount = studentFees.filter((f) => f.studentId === student.id && f.status !== "Pagado").length;

                    return (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => {
                          setSelectedStudentForPayment(student.id);
                          setSelectedFeeIdsForPayment([]);
                        }}
                        className={`w-full text-left p-2.5 rounded-lg text-xs transition-all flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? "bg-blue-50/80 border border-blue-300 text-blue-900 shadow-2xs"
                            : "hover:bg-slate-50 border border-transparent text-slate-700"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-bold text-slate-900 truncate">
                            {student.lastName}, {student.firstName}
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono">DNI: {student.dni || "-"}</p>
                        </div>
                        <div className="shrink-0">
                          {studentUnpaidCount > 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              {studentUnpaidCount} pendientes
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              Al día
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>

          {/* Right: Fee Selection & Checkout Form */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-5">
              <h3 className="font-bold text-sm text-slate-900 flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-600" />
                  <span>2. Detalle de Cuotas & Emisión de Comprobante</span>
                </span>
                {selectedStudentObj && (
                  <span className="text-xs font-bold text-blue-600">
                    {selectedStudentObj.lastName}, {selectedStudentObj.firstName}
                  </span>
                )}
              </h3>

              {!selectedStudentForPayment ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <Search className="w-8 h-8 mx-auto mb-2 opacity-40 text-blue-500" />
                  Selecciona un estudiante del panel izquierdo para cargar sus cuotas de pensión o matrícula.
                </div>
              ) : selectedStudentPendingFees.length === 0 ? (
                <div className="py-12 text-center text-emerald-600 text-xs">
                  <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
                  <p className="font-bold text-slate-800">Este estudiante no tiene deudas ni cuotas pendientes.</p>
                  <p className="text-slate-400 mt-1">Puedes generar nuevas cuotas en la pestaña "Cronograma de Pensiones".</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Fee checkboxes */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">Selecciona las cuotas a pagar:</label>
                    <div className="space-y-2">
                      {selectedStudentPendingFees.map((fee) => {
                        const isChecked = selectedFeeIdsForPayment.includes(fee.id);
                        return (
                          <div
                            key={fee.id}
                            onClick={() => {
                              setSelectedFeeIdsForPayment((prev) =>
                                isChecked ? prev.filter((id) => id !== fee.id) : [...prev, fee.id]
                              );
                            }}
                            className={`p-3 rounded-xl border text-xs flex items-center justify-between cursor-pointer transition-all ${
                              isChecked
                                ? "bg-emerald-50/70 border-emerald-400 text-emerald-950 shadow-2xs"
                                : "bg-slate-50/50 border-slate-200 hover:border-slate-300 text-slate-700"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                                  isChecked ? "bg-emerald-600 border-emerald-600 text-white" : "border-slate-300 bg-white"
                                }`}
                              >
                                {isChecked && <Check className="w-3 h-3" />}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900">{fee.concept}</p>
                                <p className="text-[11px] text-slate-500">Vence: {fee.dueDate}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-black text-sm text-slate-900">S/ {fee.totalAmount.toFixed(2)}</p>
                              {fee.discountAmount > 0 && (
                                <p className="text-[10px] text-emerald-600 font-semibold">Desc: -S/ {fee.discountAmount}</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Payment Options Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Tipo de Comprobante</label>
                      <select
                        value={receiptType}
                        onChange={(e) => setReceiptType(e.target.value as any)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                      >
                        <option value="Boleta Electrónica">Boleta Electrónica (B001)</option>
                        <option value="Factura">Factura (F001 - Con IGV)</option>
                        <option value="Recibo de Caja">Recibo de Caja Simple</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Método de Pago</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as any)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                      >
                        <option value="Efectivo">Efectivo en Ventanilla</option>
                        <option value="Transferencia">Transferencia Bancaria (BCP/BBVA/Interbank)</option>
                        <option value="Yape / Plin">Yape / Plin</option>
                        <option value="Tarjeta">Tarjeta Débito / Crédito (POS)</option>
                        <option value="Depósito Bancario">Depósito en Agente / Ventanilla</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">N° de Operación / Referencia (Opcional)</label>
                      <input
                        type="text"
                        value={referenceCode}
                        onChange={(e) => setReferenceCode(e.target.value)}
                        placeholder="Ej. OP-489201"
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                      >
                      </input>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Observación</label>
                      <input
                        type="text"
                        value={paymentNotes}
                        onChange={(e) => setPaymentNotes(e.target.value)}
                        placeholder="Nota o detalle adicional..."
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                      >
                      </input>
                    </div>
                  </div>

                  {/* Total summary and action */}
                  <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
                    <div>
                      <span className="text-[11px] text-slate-400 block font-medium">Monto Total a Cobrar:</span>
                      <p className="text-2xl font-black text-white">
                        S/{" "}
                        {studentFees
                          .filter((f) => selectedFeeIdsForPayment.includes(f.id))
                          .reduce((sum, f) => sum + f.totalAmount, 0)
                          .toFixed(2)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleExecutePayment}
                      disabled={isProcessingPayment || selectedFeeIdsForPayment.length === 0}
                      className="w-full sm:w-auto px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-4 h-4 text-slate-950" />
                      <span>{isProcessingPayment ? "Procesando..." : "Confirmar & Emitir Boleta"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: CRONOGRAMA DE PENSIONES */}
      {activeSubTab === "pensiones" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50/50">
            <div>
              <h3 className="font-bold text-sm text-slate-800">Padrón de Obligaciones y Pensiones</h3>
              <p className="text-[11px] text-slate-400">Listado general de cuotas programadas para todos los estudiantes matriculados</p>
            </div>
            <button
              type="button"
              onClick={() => setIsBatchFeeModalOpen(true)}
              className="px-3 py-1.5 bg-[#1890ff] text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Generar Nuevas Cuotas
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Estudiante</th>
                  <th className="px-4 py-3.5">Concepto</th>
                  <th className="px-4 py-3.5">Vencimiento</th>
                  <th className="px-4 py-3.5 text-right">Monto Original</th>
                  <th className="px-4 py-3.5 text-right">Total a Pagar</th>
                  <th className="px-4 py-3.5 text-center">Estado</th>
                  <th className="px-4 py-3.5 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {studentFees.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-slate-400 text-xs">
                      <Wallet className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      No hay cuotas ni pensiones programadas. Haz clic en "Generar Nuevas Cuotas".
                    </td>
                  </tr>
                ) : (
                  studentFees.map((fee) => {
                    const student = students.find((s) => s.id === fee.studentId);
                    return (
                      <tr key={fee.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {student ? `${student.lastName}, ${student.firstName}` : "Estudiante N/A"}
                          <span className="text-[10px] text-slate-400 block font-mono">DNI: {student?.dni || "-"}</span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">{fee.concept}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{fee.dueDate}</td>
                        <td className="px-4 py-3 text-right font-mono text-slate-500">S/ {fee.originalAmount.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900 font-mono">S/ {fee.totalAmount.toFixed(2)}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              fee.status === "Pagado"
                                ? "bg-emerald-100 text-emerald-800"
                                : fee.status === "Vencido"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {fee.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {fee.status !== "Pagado" && (
                            <button
                              type="button"
                              onClick={() => deleteStudentFee(fee.id)}
                              className="text-rose-500 hover:text-rose-700 text-[11px] font-bold cursor-pointer"
                            >
                              Eliminar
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
        </div>
      )}

      {/* SUBTAB 3: COMPROBANTES EMITIDOS */}
      {activeSubTab === "recibos" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h3 className="font-bold text-sm text-slate-800">Libro de Comprobantes de Pago</h3>
              <p className="text-[11px] text-slate-400">Historial completo de boletas electrónicas y recibos emitidos</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">N° Comprobante</th>
                  <th className="px-4 py-3.5">Fecha</th>
                  <th className="px-4 py-3.5">Estudiante</th>
                  <th className="px-4 py-3.5">Conceptos Pagados</th>
                  <th className="px-4 py-3.5">Método</th>
                  <th className="px-4 py-3.5 text-right">Total Pagado</th>
                  <th className="px-4 py-3.5 text-center">Estado</th>
                  <th className="px-4 py-3.5 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {paymentReceipts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center text-slate-400 text-xs">
                      <Receipt className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      Aún no se han emitido comprobantes de pago.
                    </td>
                  </tr>
                ) : (
                  paymentReceipts.map((receipt) => {
                    const student = students.find((s) => s.id === receipt.studentId);
                    return (
                      <tr key={receipt.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3 font-mono font-bold text-slate-900">
                          {receipt.receiptNumber}
                          <span className="text-[10px] text-slate-400 block font-sans">{receipt.receiptType}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 font-mono">{receipt.paymentDate}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {student ? `${student.lastName}, ${student.firstName}` : "Estudiante"}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{receipt.concepts.join(", ")}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold">
                            {receipt.paymentMethod}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-black font-mono text-emerald-600">
                          S/ {receipt.totalPaid.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              receipt.status === "Emitido" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {receipt.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPrintedReceipt(receipt)}
                              className="p-1.5 bg-blue-50 text-[#1890ff] hover:bg-blue-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                              title="Imprimir / Ver Comprobante"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            {receipt.status === "Emitido" && (
                              <button
                                type="button"
                                onClick={() => setReceiptToCancel(receipt)}
                                className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold cursor-pointer"
                              >
                                Anular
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

      {/* SUBTAB 4: EGRESOS & GASTOS INSTITUCIONALES */}
      {activeSubTab === "egresos" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h3 className="font-bold text-sm text-slate-800">Registro de Egresos y Gastos Escolares</h3>
              <p className="text-[11px] text-slate-400">Control de pagos a proveedores, servicios básicos y mantenimiento</p>
            </div>
            <button
              type="button"
              onClick={() => setIsExpenseModalOpen(true)}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Nuevo Gasto
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Fecha</th>
                  <th className="px-4 py-3.5">Categoría</th>
                  <th className="px-4 py-3.5">Descripción</th>
                  <th className="px-4 py-3.5">Proveedor / Beneficiario</th>
                  <th className="px-4 py-3.5">N° Factura/Recibo</th>
                  <th className="px-4 py-3.5 text-right">Monto</th>
                  <th className="px-4 py-3.5 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {schoolExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-slate-400 text-xs">
                      <TrendingDown className="w-8 h-8 mx-auto mb-2 opacity-40 text-rose-500" />
                      No hay gastos ni egresos registrados.
                    </td>
                  </tr>
                ) : (
                  schoolExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3 font-mono text-slate-600">{exp.expenseDate}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800">
                          {exp.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{exp.description}</td>
                      <td className="px-4 py-3 text-slate-700">{exp.supplierName}</td>
                      <td className="px-4 py-3 font-mono text-slate-500">{exp.receiptNumber || "-"}</td>
                      <td className="px-4 py-3 text-right font-black font-mono text-rose-600">S/ {exp.amount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => deleteSchoolExpense(exp.id)}
                          className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold cursor-pointer"
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 5: CONTROL DE MOROSIDAD */}
      {activeSubTab === "morosidad" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-rose-50/40">
            <div>
              <h3 className="font-bold text-sm text-rose-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>Reporte de Cuotas Vencidas & Morosidad</span>
              </h3>
              <p className="text-[11px] text-rose-700">Estudiantes con pensiones pendientes que superaron la fecha límite de pago</p>
            </div>
            <button
              type="button"
              onClick={handleExportOverdueCsv}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Exportar CSV / Excel
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Estudiante</th>
                  <th className="px-4 py-3.5">Concepto Vencido</th>
                  <th className="px-4 py-3.5">Fecha de Vencimiento</th>
                  <th className="px-4 py-3.5 text-right">Monto Deuda</th>
                  <th className="px-4 py-3.5 text-center">Acción de Cobranza</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {overdueFees.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-emerald-600 text-xs">
                      <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
                      ¡Excelente! No existen pensiones vencidas en este momento.
                    </td>
                  </tr>
                ) : (
                  overdueFees.map((fee) => {
                    const student = students.find((s) => s.id === fee.studentId);
                    return (
                      <tr key={fee.id} className="hover:bg-rose-50/30 transition-colors">
                        <td className="px-5 py-3 font-bold text-slate-900">
                          {student ? `${student.lastName}, ${student.firstName}` : "Estudiante"}
                          <span className="text-[10px] text-slate-400 block font-mono">DNI: {student?.dni || "-"}</span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-rose-900">{fee.concept}</td>
                        <td className="px-4 py-3 font-mono text-rose-700 font-bold">{fee.dueDate}</td>
                        <td className="px-4 py-3 text-right font-black font-mono text-rose-600">S/ {fee.totalAmount.toFixed(2)}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStudentForPayment(fee.studentId);
                              setSelectedFeeIdsForPayment([fee.id]);
                              setActiveSubTab("caja");
                            }}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            Cobrar en Caja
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
      )}

      {/* MODAL: BATCH FEE GENERATOR */}
      {isBatchFeeModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-500" />
                <span>Generar Cronograma de Pensiones</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsBatchFeeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Sección Destino:</label>
                <select
                  value={batchSectionId}
                  onChange={(e) => setBatchSectionId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                >
                  {sections.map((sec) => {
                    const grade = grades.find((g) => g.id === sec.gradeId);
                    return (
                      <option key={sec.id} value={sec.id}>
                        {grade?.level} • {grade?.name} "{sec.name}"
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Concepto de Pago:</label>
                <input
                  type="text"
                  value={batchConcept}
                  onChange={(e) => setBatchConcept(e.target.value)}
                  placeholder="Ej. Pensión Abril 2026"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Monto (S/):</label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    value={batchAmount}
                    onChange={(e) => setBatchAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha de Vencimiento:</label>
                  <input
                    type="date"
                    value={batchDueDate}
                    onChange={(e) => setBatchDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsBatchFeeModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleGenerateBatch}
                className="px-5 py-2 bg-[#1890ff] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
              >
                Generar para toda la sección
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NEW EXPENSE */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddExpense} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-rose-500" />
                <span>Registrar Gasto Institucional</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsExpenseModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Categoría del Gasto:</label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                >
                  <option value="Servicios Básicos">Servicios Básicos (Luz / Agua / Internet)</option>
                  <option value="Mantenimiento">Mantenimiento e Infraestructura</option>
                  <option value="Material Educativo">Material Educativo & Didáctico</option>
                  <option value="Planilla Docente">Planilla Docente & Personal</option>
                  <option value="Impuestos">Impuestos / SUNAT</option>
                  <option value="Otros">Otros Gastos Operativos</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Descripción del Gasto:</label>
                <input
                  type="text"
                  required
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  placeholder="Ej. Pago de servicio de Internet Fibra Óptica"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Monto (S/):</label>
                  <input
                    type="number"
                    min="1"
                    step="0.1"
                    required
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Método de Pago:</label>
                  <select
                    value={expenseMethod}
                    onChange={(e) => setExpenseMethod(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                  >
                    <option value="Transferencia">Transferencia Bancaria</option>
                    <option value="Efectivo">Efectivo de Caja Chica</option>
                    <option value="Tarjeta">Tarjeta Débito Institucional</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Proveedor / Beneficiario:</label>
                  <input
                    type="text"
                    required
                    value={expenseSupplier}
                    onChange={(e) => setExpenseSupplier(e.target.value)}
                    placeholder="Ej. Telefónica del Perú S.A."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">N° Comprobante Proveedor:</label>
                  <input
                    type="text"
                    value={expenseReceiptNo}
                    onChange={(e) => setExpenseReceiptNo(e.target.value)}
                    placeholder="Ej. F001-92819"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsExpenseModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
              >
                Guardar Gasto
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: PRINTABLE RECEIPT / BOLETA OFICIAL */}
      {printedReceipt && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <h3 className="font-black text-slate-900 text-base">Comprobante Oficial de Pago</h3>
              </div>
              <button
                type="button"
                onClick={() => setPrintedReceipt(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Receipt Printable Visual Frame */}
            <div className="p-5 rounded-xl border border-slate-300 bg-slate-50/50 space-y-4 font-mono text-xs">
              <div className="text-center border-b border-slate-200 pb-3">
                <h4 className="font-black text-base text-slate-900 font-sans">{institution.name}</h4>
                <p className="text-[11px] text-slate-500">Cód. Modular: {institution.modularCode || "N/A"} • UGEL: {institution.ugel || "N/A"}</p>
                <p className="text-[11px] text-slate-500">{institution.address || "Dirección Institucional"}</p>
                <div className="mt-2 inline-block px-3 py-1 rounded bg-slate-900 text-white font-bold text-xs">
                  {printedReceipt.receiptType.toUpperCase()} {printedReceipt.receiptNumber}
                </div>
              </div>

              <div className="space-y-1 text-[11px] border-b border-slate-200 pb-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">Fecha de Emisión:</span>
                  <span className="font-bold text-slate-800">{printedReceipt.paymentDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Estudiante:</span>
                  <span className="font-bold text-slate-800">
                    {(() => {
                      const s = students.find((st) => st.id === printedReceipt.studentId);
                      return s ? `${s.lastName}, ${s.firstName}` : "Estudiante";
                    })()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Forma de Pago:</span>
                  <span className="font-bold text-slate-800">{printedReceipt.paymentMethod}</span>
                </div>
                {printedReceipt.referenceCode && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">N° Operación:</span>
                    <span className="font-bold text-slate-800">{printedReceipt.referenceCode}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Cajero(a):</span>
                  <span className="font-bold text-slate-800">{printedReceipt.cashierName}</span>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-1.5 border-b border-slate-200 pb-3">
                {printedReceipt.concepts.map((concept, idx) => (
                  <div key={idx} className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-800">{concept}</span>
                    <span className="text-slate-900 font-bold">
                      S/ {(printedReceipt.totalPaid / printedReceipt.concepts.length).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="space-y-1 text-right text-xs">
                {printedReceipt.taxAmount > 0 && (
                  <p className="text-slate-500">IGV (18%): S/ {printedReceipt.taxAmount.toFixed(2)}</p>
                )}
                <p className="text-base font-black text-slate-900">TOTAL: S/ {printedReceipt.totalPaid.toFixed(2)}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPrintedReceipt(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Comprobante</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        id="confirm-cancel-receipt"
        isOpen={!!receiptToCancel}
        onClose={() => setReceiptToCancel(null)}
        onConfirm={async () => {
          if (!receiptToCancel) return;
          await cancelReceipt(receiptToCancel.id, "Anulado por caja");
          showToast("info", "Comprobante anulado", `El comprobante ${receiptToCancel.receiptNumber} fue anulado y sus cuotas volvieron a Pendiente.`);
          setReceiptToCancel(null);
        }}
        title="Anular Comprobante de Pago"
        message={
          receiptToCancel
            ? `¿Estás seguro de anular el comprobante ${receiptToCancel.receiptNumber} por S/ ${receiptToCancel.totalPaid.toFixed(2)}? Las cuotas asociadas volverán al estado Pendiente.`
            : ""
        }
        confirmText="Sí, anular comprobante"
        variant="danger"
      />
    </div>
  );
};
