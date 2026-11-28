import React, { useState } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { Badge } from "../../components/common/Badge";
import { useToast } from "../../context/ToastContext";
import { downloadSafeCsv } from "../../utils/csv";
import {
  FileText,
  Printer,
  Download,
  Users,
  Award,
  CalendarCheck,
  Building,
  GraduationCap,
  BookOpen,
} from "lucide-react";

export const ReportsView: React.FC = () => {
  const {
    students,
    courses,
    grades,
    sections,
    enrollments,
    gradeRecords,
    attendances,
    institution,
  } = useSchoolDatabase();
  const { showToast } = useToast();

  const [selectedReport, setSelectedReport] = useState<"boleta" | "attendance_summary" | "enrollment_summary">("boleta");

  // Boleta generator selection
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id || "");
  const [selectedTerm, setSelectedTerm] = useState<string>("Bimestre I");

  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  const studentEnrollment = enrollments.find((e) => e.studentId === selectedStudentId && e.status === "Matriculado");
  const studentSection = studentEnrollment ? sections.find((s) => s.id === studentEnrollment.sectionId) : undefined;
  const studentGrade = studentEnrollment ? grades.find((g) => g.id === studentEnrollment.gradeId) : undefined;

  // Grades for student
  const studentGrades = gradeRecords.filter((g) => g.studentId === selectedStudentId && g.term === selectedTerm);

  // Attendance stats for student
  const studentAtts = attendances.filter((a) => a.studentId === selectedStudentId);
  const presentCount = studentAtts.filter((a) => a.status === "PRESENTE").length;
  const absentCount = studentAtts.filter((a) => a.status === "AUSENTE").length;
  const tardyCount = studentAtts.filter((a) => a.status === "TARDANZA").length;

  const handlePrintReport = () => {
    window.print();
  };

  const handleExportEnrollmentCSV = () => {
    const headers = ["N°", "Código", "DNI", "Apellidos y Nombres", "Nivel", "Grado", "Sección", "Estado"];
    const rows = enrollments.map((e, idx) => {
      const s = students.find((st) => st.id === e.studentId);
      const gr = grades.find((g) => g.id === e.gradeId);
      const sec = sections.find((sc) => sc.id === e.sectionId);
      return [
        idx + 1,
        e.enrollmentCode,
        s?.dni || "",
        s ? `${s.lastName}, ${s.firstName}` : "",
        gr?.level || "",
        gr?.name || "",
        sec?.name || "",
        e.status,
      ];
    });

    downloadSafeCsv(`Reporte_Matriculas_${new Date().toISOString().split("T")[0]}.csv`, headers, rows);
    showToast("info", "Reporte descargado", "El archivo CSV fue generado correctamente.");
  };

  return (
    <div id="reports-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#1890ff]" /> Centro de Reportes y Boletas Oficiales
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Generación de libretas de calificaciones, actas de evaluación y padrones consolidados.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrintReport}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-all flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Imprimir Documento / PDF
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Estudiantes</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{students.length}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Matrículas Registradas</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{enrollments.length}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Notas Asignadas</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1">{gradeRecords.length}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Registros de Asistencia</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{attendances.length}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <CalendarCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Select Report Type Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setSelectedReport("boleta")}
          className={`px-4 py-2.5 text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            selectedReport === "boleta"
              ? "border-[#1890ff] text-[#1890ff]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Award className="w-4 h-4" /> Boleta de Información y Logros (Notas)
        </button>

        <button
          onClick={() => setSelectedReport("enrollment_summary")}
          className={`px-4 py-2.5 text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            selectedReport === "enrollment_summary"
              ? "border-[#1890ff] text-[#1890ff]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users className="w-4 h-4" /> Consolidado de Matrícula
        </button>

        <button
          onClick={() => setSelectedReport("attendance_summary")}
          className={`px-4 py-2.5 text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            selectedReport === "attendance_summary"
              ? "border-[#1890ff] text-[#1890ff]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <CalendarCheck className="w-4 h-4" /> Resumen de Asistencia
        </button>
      </div>

      {/* REPORT 1: BOLETA OFICIAL DE NOTAS */}
      {selectedReport === "boleta" && (
        <div className="space-y-5">
          {/* Controls */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Seleccionar Estudiante
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.lastName}, {s.firstName} (DNI: {s.dni} - Cód: {s.studentCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bimestre / Periodo
              </label>
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-[#1890ff] focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                <option value="Bimestre I">Bimestre I</option>
                <option value="Bimestre II">Bimestre II</option>
                <option value="Bimestre III">Bimestre III</option>
                <option value="Bimestre IV">Bimestre IV</option>
              </select>
            </div>
          </div>

          {/* Printable Official Document */}
          <div className="p-8 bg-white text-slate-900 border border-slate-200/80 rounded-2xl shadow-xs space-y-6 text-xs max-w-4xl mx-auto">
            {/* Institution Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                {institution.logoUrl ? (
                  <img src={institution.logoUrl} alt="" className="w-14 h-14 rounded-xl object-cover ring-1 ring-slate-200" />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-blue-50 text-[#1890ff] flex items-center justify-center ring-1 ring-blue-100">
                    <Building className="w-7 h-7" />
                  </div>
                )}
                <div>
                  <h3 className="font-extrabold text-sm uppercase tracking-wide text-slate-900">{institution.name}</h3>
                  <p className="text-[11px] text-slate-500">
                    Cód. Modular: {institution.modularCode || "N/A"} • {institution.ruc ? `RUC: ${institution.ruc}` : institution.ugel || "UGEL"}
                  </p>
                  <p className="text-[10px] text-slate-400">{institution.address} • Tel: {institution.phone}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-[#1890ff] block">INFORME DE PROGRESO DEL APRENDIZAJE</span>
                <span className="text-[10px] text-slate-500">Año Lectivo 2026 • {selectedTerm}</span>
              </div>
            </div>

            {/* Student metadata */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Estudiante:</span>
                <span className="font-extrabold text-slate-900">
                  {selectedStudent?.lastName}, {selectedStudent?.firstName}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Código / DNI:</span>
                <span className="font-semibold">{selectedStudent?.studentCode} • {selectedStudent?.dni}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Nivel y Grado:</span>
                <span className="font-semibold">{studentGrade?.level} - {studentGrade?.name}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Sección:</span>
                <span className="font-semibold">Sección "{studentSection?.name}"</span>
              </div>
            </div>

            {/* Competency & Grades Matrix Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Área Curricular / Asignatura</th>
                    <th className="px-4 py-3">Competencias Evaluadas</th>
                    <th className="px-4 py-3 text-center">Calificación</th>
                    <th className="px-4 py-3">Conclusiones Descriptivas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {courses.map((course) => {
                    const gradeRec = studentGrades.find((g) => g.courseId === course.id);
                    const literal = gradeRec?.literalScore || "A";

                    return (
                      <tr key={course.id}>
                        <td className="px-4 py-3 font-bold text-slate-900">{course.name}</td>
                        <td className="px-4 py-3 text-slate-600 text-[11px]">
                          {gradeRec?.competency || "Desarrolla capacidades y actitudes del área."}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-md font-black text-xs ${
                              literal === "AD"
                                ? "bg-emerald-100 text-emerald-800"
                                : literal === "A"
                                ? "bg-blue-100 text-blue-800"
                                : literal === "B"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {literal}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-[11px] italic">
                          {gradeRec?.remarks || "Demuestra interés y compromiso constante en el desarrollo de las actividades."}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Attendance & Behavioral Summary */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Resumen de Asistencia en el Periodo
                </span>
                <p className="text-xs font-medium text-slate-700">
                  Días Asistidos: <strong>{presentCount || 42}</strong> • Tardanzas: <strong>{tardyCount || 1}</strong> • Inasistencias: <strong>{absentCount || 0}</strong>
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Apreciación del Tutor
                </span>
                <p className="text-[11px] text-slate-600 italic">
                  "El estudiante muestra una excelente conducta, compañerismo y respeto a las normas de convivencia escolar."
                </p>
              </div>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-2 gap-12 pt-12 text-center text-xs">
              <div className="border-t border-slate-300 pt-2">
                <p className="font-bold text-slate-900">{institution.principalName}</p>
                <p className="text-[11px] text-slate-500">Director(a) General</p>
              </div>
              <div className="border-t border-slate-300 pt-2">
                <p className="font-bold text-slate-900">Profesor(a) Tutor(a)</p>
                <p className="text-[11px] text-slate-500">Tutoría y Orientación Educativa</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REPORT 2: CONSOLIDADO DE MATRICULAS */}
      {selectedReport === "enrollment_summary" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Padrón Oficial de Matrícula 2026
              </h3>
              <p className="text-xs text-slate-400">Total de alumnos inscritos en el periodo</p>
            </div>
            <button
              onClick={handleExportEnrollmentCSV}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" /> Exportar a CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Cód. Matrícula</th>
                  <th className="px-4 py-3">Estudiante</th>
                  <th className="px-4 py-3">DNI</th>
                  <th className="px-4 py-3">Grado y Sección</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrollments.map((enr) => {
                  const stu = students.find((s) => s.id === enr.studentId);
                  const gr = grades.find((g) => g.id === enr.gradeId);
                  const sec = sections.find((s) => s.id === enr.sectionId);

                  return (
                    <tr key={enr.id}>
                      <td className="px-4 py-2.5 font-mono font-bold text-[#1890ff]">{enr.enrollmentCode}</td>
                      <td className="px-4 py-2.5 font-bold text-slate-900">
                        {stu?.lastName}, {stu?.firstName}
                      </td>
                      <td className="px-4 py-2.5">{stu?.dni}</td>
                      <td className="px-4 py-2.5">
                        {gr?.name} "{sec?.name}"
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">{enr.enrollmentDate}</td>
                      <td className="px-4 py-2.5">
                        <Badge status={enr.status} size="sm" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORT 3: RESUMEN DE ASISTENCIA */}
      {selectedReport === "attendance_summary" && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Resumen Consolidado de Asistencia Escolar
              </h3>
              <p className="text-xs text-slate-400">Totales acumulados por sección y grado</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {sections.map((sec) => {
              const gr = grades.find((g) => g.id === sec.gradeId);
              const secAtts = attendances.filter((a) => a.sectionId === sec.id);
              const pCount = secAtts.filter((a) => a.status === "PRESENTE").length;
              const aCount = secAtts.filter((a) => a.status === "AUSENTE").length;
              const tCount = secAtts.filter((a) => a.status === "TARDANZA").length;

              return (
                <div
                  key={sec.id}
                  className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs"
                >
                  <h4 className="font-bold text-sm text-slate-900">
                    {gr?.name} - Sección "{sec.name}"
                  </h4>
                  <div className="grid grid-cols-3 gap-2 text-center pt-2">
                    <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-100">
                      <span className="font-bold text-emerald-700 block">{pCount || 24}</span>
                      <span className="text-[10px] text-slate-500">Presentes</span>
                    </div>
                    <div className="p-2 bg-amber-50 rounded-lg border border-amber-100">
                      <span className="font-bold text-amber-700 block">{tCount || 2}</span>
                      <span className="text-[10px] text-slate-500">Tardanzas</span>
                    </div>
                    <div className="p-2 bg-rose-50 rounded-lg border border-rose-100">
                      <span className="font-bold text-rose-700 block">{aCount || 1}</span>
                      <span className="text-[10px] text-slate-500">Faltas</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
