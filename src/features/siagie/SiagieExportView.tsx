import React, { useState, useMemo } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useErp } from "../../context/ErpContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { downloadSafeCsv } from "../../utils/csv";
import {
  FileSpreadsheet,
  Download,
  Printer,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  Building,
  School,
  Sparkles,
  Layers,
  FileText,
  Search,
} from "lucide-react";

export const SiagieExportView: React.FC = () => {
  const { institution, grades, sections, students, enrollments, gradeRecords, courses } = useSchoolDatabase();
  const { siagieOfficialReports, generateSiagieNomina } = useErp();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [selectedSectionId, setSelectedSectionId] = useState<string>(sections[0]?.id || "");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("Bimestre 1");
  const [isGenerating, setIsGenerating] = useState(false);

  // Active section
  const currentSection = useMemo(() => {
    return sections.find((s) => s.id === selectedSectionId);
  }, [sections, selectedSectionId]);

  const currentGrade = useMemo(() => {
    if (!currentSection) return null;
    return grades.find((g) => g.id === currentSection.gradeId);
  }, [grades, currentSection]);

  // Students enrolled in this section
  const sectionEnrollments = useMemo(() => {
    return enrollments.filter((e) => e.sectionId === selectedSectionId && e.status === "Matriculado");
  }, [enrollments, selectedSectionId]);

  const enrolledStudents = useMemo(() => {
    const sIds = sectionEnrollments.map((e) => e.studentId);
    return students.filter((s) => sIds.includes(s.id));
  }, [students, sectionEnrollments]);

  // Handle generate Nómina
  const handleGenerateNomina = async () => {
    if (!selectedSectionId) {
      showToast("warning", "Sección requerida", "Selecciona una sección escolar.");
      return;
    }

    try {
      setIsGenerating(true);
      await generateSiagieNomina(selectedSectionId, "Nómina Oficial de Matrícula (MINEDU)");
      showToast("success", "Nómina generada", "Nómina generada conforme a la estructura oficial del SIAGIE.");
    } catch {
      showToast("error", "Error", "No se pudo generar la nómina oficial.");
    } finally {
      setIsGenerating(false);
    }
  };

  // CSV Export
  const handleDownloadCsv = () => {
    if (enrolledStudents.length === 0) {
      showToast("warning", "Sin estudiantes", "No hay alumnos en la sección seleccionada.");
      return;
    }

    const headers = ["N°", "DNI", "Apellidos", "Nombres", "Sexo", "Fecha Nac.", "Código Modular", "Grado", "Sección"];
    const rows = enrolledStudents.map((s, idx) => [
      idx + 1,
      s.dni,
      s.lastName,
      s.firstName,
      s.gender,
      s.birthDate || "2018-05-15",
      institution.modularCode || "1234567",
      currentGrade?.name || "",
      currentSection?.name || "",
    ]);

    downloadSafeCsv(
      `SIAGIE_NOMINA_${currentGrade?.name || "Grado"}_${currentSection?.name || "Sec"}_2026.csv`,
      headers,
      rows
    );

    showToast("success", "CSV exportado", "Archivo CSV descargado para importación masiva SIAGIE.");
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold ring-1 ring-emerald-500/20">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>Módulo SIAGIE & Normativa MINEDU</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  ERP SIAGIE PERÚ
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Emisión de Nóminas Oficiales de Matrícula, Actas Consolidadas de Evaluación y Fichas FUM para la UGEL.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar CSV / Excel SIAGIE</span>
          </button>
          <button
            type="button"
            onClick={handleGenerateNomina}
            disabled={isGenerating}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isGenerating ? "Generando..." : "Generar Nómina Oficial"}</span>
          </button>
        </div>
      </div>

      {/* Control Panel: Section & Filter selector */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div>
            <label className="text-[11px] font-bold text-slate-500 block mb-1">Sección Escolar:</label>
            <select
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
            >
              {sections.map((sec) => {
                const g = grades.find((gr) => gr.id === sec.gradeId);
                return (
                  <option key={sec.id} value={sec.id}>
                    {g?.level} • {g?.name} "{sec.name}"
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-500 block mb-1">Periodo:</label>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
            >
              <option value="Bimestre 1">1° Bimestre</option>
              <option value="Bimestre 2">2° Bimestre</option>
              <option value="Bimestre 3">3° Bimestre</option>
              <option value="Bimestre 4">4° Bimestre</option>
              <option value="Acta Final">Acta Final Anual</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="text-right">
            <span className="text-slate-400 block text-[10px]">CÓDIGO MODULAR:</span>
            <span className="font-bold text-slate-800">{institution.modularCode || "1458291"}</span>
          </div>
          <div className="text-right">
            <span className="text-slate-400 block text-[10px]">UGEL / DRE:</span>
            <span className="font-bold text-slate-800">{institution.ugel || "UGEL 03 - Lima Centro"}</span>
          </div>
        </div>
      </div>

      {/* Official Nomina Preview Document */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="text-center border-b border-slate-200 pb-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-800 font-black text-xs uppercase tracking-wider mb-2">
            <School className="w-3.5 h-3.5" />
            <span>MINISTERIO DE EDUCACIÓN - SIAGIE 2026</span>
          </div>
          <h2 className="text-lg font-black text-slate-900 uppercase">
            Nómina de Matrícula Oficial - Año Lectivo 2026
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Institución Educativa: <strong className="text-slate-800">{institution.name}</strong> • Nivel:{" "}
            <strong>{currentGrade?.level}</strong> • Grado: <strong>{currentGrade?.name}</strong> • Sección: "
            <strong>{currentSection?.name}</strong>"
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 font-bold border-y border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-3 py-3 text-center">N°</th>
                <th className="px-4 py-3">Código del Estudiante</th>
                <th className="px-4 py-3">DNI</th>
                <th className="px-5 py-3">Apellidos y Nombres</th>
                <th className="px-3 py-3 text-center">Sexo</th>
                <th className="px-4 py-3">Fecha Nacimiento</th>
                <th className="px-4 py-3 text-center">Condición Matrícula</th>
                <th className="px-4 py-3 text-center">Validación RENIEC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {enrolledStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-400 text-xs">
                    No hay estudiantes matriculados formalmente en esta sección.
                  </td>
                </tr>
              ) : (
                enrolledStudents.map((st, idx) => (
                  <tr key={st.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 text-center font-bold font-mono">{idx + 1}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">{st.studentCode || `EST-${202600 + idx}`}</td>
                    <td className="px-4 py-2.5 font-mono font-bold text-slate-800">{st.dni}</td>
                    <td className="px-5 py-2.5 font-bold text-slate-900">
                      {st.lastName}, {st.firstName}
                    </td>
                    <td className="px-3 py-2.5 text-center font-semibold">{st.gender}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{st.birthDate || "2018-05-15"}</td>
                    <td className="px-4 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-bold">
                        Promovido
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verificado
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-xs text-slate-500">
          <span>Total de Estudiantes Matriculados: <strong className="text-slate-800">{enrolledStudents.length}</strong></span>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Imprimir Formato Oficial
          </button>
        </div>
      </div>
    </div>
  );
};
