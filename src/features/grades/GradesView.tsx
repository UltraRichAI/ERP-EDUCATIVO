import React, { useState, useEffect } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { LiteralScore } from "../../types";
import { useToast } from "../../context/ToastContext";
import {
  Award,
  Save,
  Users,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
} from "lucide-react";

export const GradesView: React.FC = () => {
  const {
    students,
    guardians,
    studentGuardians,
    courses,
    sections,
    grades,
    enrollments,
    gradeRecords,
    bulkRecordGrades,
  } = useSchoolDatabase();
  const { currentUser, canRecordGrades, isReadOnlyRole } = useAuth();
  const { showToast } = useToast();

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedTerm, setSelectedTerm] = useState<"Bimestre I" | "Bimestre II" | "Bimestre III" | "Bimestre IV">("Bimestre I");
  const [selectedCompetency, setSelectedCompetency] = useState("Resuelve problemas de cantidad y regularidad");

  // Grades entry matrix state
  const [gradesMatrix, setGradesMatrix] = useState<
    Record<string, { literal: LiteralScore; numeric: number; remarks: string }>
  >({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (courses.length > 0 && !selectedCourseId) setSelectedCourseId(courses[0].id);
    if (sections.length > 0 && !selectedSectionId) setSelectedSectionId(sections[0].id);
  }, [courses, sections]);

  const currentCourse = courses.find((c) => c.id === selectedCourseId);
  const currentSection = sections.find((s) => s.id === selectedSectionId);
  const currentGrade = currentSection ? grades.find((g) => g.id === currentSection.gradeId) : undefined;

  // Students in selected section (scoped for student/guardian read-only portal)
  const enrolledStudents = (() => {
    let list = students.filter((s) => {
      return enrollments.some(
        (e) => e.studentId === s.id && e.sectionId === selectedSectionId && e.status === "Matriculado"
      );
    });
    if (isReadOnlyRole) {
      const userEmail = (currentUser.email || "").toLowerCase().trim();
      if (currentUser.role === "student") {
        const own = list.filter(
          (s) =>
            (currentUser.relatedEntityId && s.id === currentUser.relatedEntityId) ||
            (userEmail && (s.email || "").toLowerCase().trim() === userEmail)
        );
        if (own.length > 0) list = own;
      } else if (currentUser.role === "guardian") {
        const gId =
          currentUser.relatedEntityId ||
          guardians.find((g) => (g.email || "").toLowerCase().trim() === userEmail)?.id;
        if (gId) {
          const childIds = studentGuardians.filter((r) => r.guardianId === gId).map((r) => r.studentId);
          const children = list.filter((s) => childIds.includes(s.id));
          if (children.length > 0) list = children;
        }
      }
    }
    return list;
  })();

  // Load existing grade records into matrix
  useEffect(() => {
    if (!selectedCourseId || !selectedSectionId) return;

    const initialMatrix: Record<string, { literal: LiteralScore; numeric: number; remarks: string }> = {};

    enrolledStudents.forEach((stu) => {
      const existing = gradeRecords.find(
        (g) =>
          g.studentId === stu.id &&
          g.courseId === selectedCourseId &&
          g.term === selectedTerm
      );

      if (existing) {
        initialMatrix[stu.id] = {
          literal: existing.literalScore,
          numeric: existing.numericScore || 16,
          remarks: existing.remarks || "",
        };
      } else {
        initialMatrix[stu.id] = {
          literal: "A",
          numeric: 16,
          remarks: "",
        };
      }
    });

    setGradesMatrix(initialMatrix);
  }, [selectedCourseId, selectedSectionId, selectedTerm, enrolledStudents, gradeRecords]);

  const handleScoreChange = (studentId: string, literal: LiteralScore) => {
    const numMap: Record<LiteralScore, number> = { AD: 19, A: 16, B: 12, C: 9 };
    setGradesMatrix((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        literal,
        numeric: numMap[literal],
      },
    }));
  };

  const handleRemarksChange = (studentId: string, remarks: string) => {
    setGradesMatrix((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        remarks,
      },
    }));
  };

  const handleSaveAllGrades = async () => {
    if (!selectedCourseId || !selectedSectionId) return;

    setIsSaving(true);
    try {
      const records = enrolledStudents.map((stu) => {
        const item = gradesMatrix[stu.id] || { literal: "A" as LiteralScore, numeric: 16, remarks: "" };
        return {
          studentId: stu.id,
          literalScore: item.literal,
          numericScore: item.numeric,
          remarks: item.remarks,
        };
      });

      await bulkRecordGrades(
        selectedCourseId,
        selectedSectionId,
        selectedTerm,
        selectedCompetency,
        records,
        currentUser.relatedEntityId || currentUser.id
      );
      showToast("success", "Calificaciones guardadas", "Las notas por competencias fueron sincronizadas en la base de datos.");
    } catch (err: any) {
      showToast("error", "Error al guardar", err?.message || "No se pudieron guardar las calificaciones.");
    } finally {
      setIsSaving(false);
    }
  };

  const countAD = Object.values(gradesMatrix).filter((g: { literal: LiteralScore }) => g.literal === "AD").length;
  const countA = Object.values(gradesMatrix).filter((g: { literal: LiteralScore }) => g.literal === "A").length;
  const countB = Object.values(gradesMatrix).filter((g: { literal: LiteralScore }) => g.literal === "B").length;
  const countC = Object.values(gradesMatrix).filter((g: { literal: LiteralScore }) => g.literal === "C").length;

  return (
    <div id="grades-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-[#1890ff]" />{" "}
            {isReadOnlyRole ? "Mis Notas y Logros de Aprendizaje" : "Registro de Calificaciones por Competencias"}
            {isReadOnlyRole && (
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold uppercase border border-slate-200">
                Solo Lectura
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isReadOnlyRole
              ? "Consulta de calificaciones oficiales por curso, bimestre y competencia evaluada."
              : "Evaluación formativa (Escala Nacional AD, A, B, C / 0-20) y registro de logros de aprendizaje."}
          </p>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Alumnos Evaluados</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{enrolledStudents.length}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Destacados (AD)</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{countAD}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Esperados (A)</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{countA}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Requieren Apoyo (B / C)</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{countB + countC}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Matrix Selectors */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Curso / Asignatura</label>
          <select
            id="grades-course-select"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.level})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Grado y Sección</label>
          <select
            id="grades-section-select"
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            {sections.map((sec) => {
              const gr = grades.find((g) => g.id === sec.gradeId);
              return (
                <option key={sec.id} value={sec.id}>
                  {gr?.name} - Sección "{sec.name}"
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Periodo / Bimestre</label>
          <select
            id="grades-term-select"
            value={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value as any)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-[#1890ff] focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="Bimestre I">Bimestre I</option>
            <option value="Bimestre II">Bimestre II</option>
            <option value="Bimestre III">Bimestre III</option>
            <option value="Bimestre IV">Bimestre IV</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Competencia Evaluada</label>
          <input
            type="text"
            value={selectedCompetency}
            disabled={!canRecordGrades}
            onChange={(e) => setSelectedCompetency(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff] disabled:opacity-70"
          />
        </div>
      </div>

      {/* Grade Scale Reference Card */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-black text-xs flex items-center justify-center">
            AD
          </span>
          <div>
            <span className="font-bold text-xs text-emerald-800">Logro Destacado</span>
            <p className="text-[10px] text-emerald-600">18 - 20 pts</p>
          </div>
        </div>

        <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg bg-[#1890ff] text-white font-black text-xs flex items-center justify-center">
            A
          </span>
          <div>
            <span className="font-bold text-xs text-blue-800">Logro Esperado</span>
            <p className="text-[10px] text-blue-600">14 - 17 pts</p>
          </div>
        </div>

        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg bg-amber-500 text-white font-black text-xs flex items-center justify-center">
            B
          </span>
          <div>
            <span className="font-bold text-xs text-amber-800">En Proceso</span>
            <p className="text-[10px] text-amber-600">11 - 13 pts</p>
          </div>
        </div>

        <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg bg-rose-600 text-white font-black text-xs flex items-center justify-center">
            C
          </span>
          <div>
            <span className="font-bold text-xs text-rose-800">En Inicio</span>
            <p className="text-[10px] text-rose-600">0 - 10 pts</p>
          </div>
        </div>
      </div>

      {/* Grades Matrix Sheet */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-800">
              {currentCourse?.name} • {currentGrade?.name} Sección "{currentSection?.name}" ({selectedTerm})
            </h3>
            <p className="text-xs text-slate-500">{selectedCompetency}</p>
          </div>

          {canRecordGrades && (
            <button
              id="btn-save-grades-matrix"
              onClick={handleSaveAllGrades}
              disabled={isSaving || enrolledStudents.length === 0}
              className="px-3.5 py-2 bg-[#1890ff] hover:bg-blue-600 text-white font-semibold text-xs rounded-lg shadow-xs transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" /> {isSaving ? "Guardando..." : "Guardar Calificaciones"}
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">N° / Estudiante</th>
                <th className="px-4 py-3.5">Código</th>
                <th className="px-5 py-3.5 text-center">Nivel de Logro</th>
                <th className="px-5 py-3.5">Conclusión Descriptiva / Observación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {enrolledStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-400 text-xs">
                    No hay estudiantes matriculados en esta sección.
                  </td>
                </tr>
              ) : (
                enrolledStudents.map((student, idx) => {
                  const currentScore = gradesMatrix[student.id]?.literal || "A";
                  const currentRemarks = gradesMatrix[student.id]?.remarks || "";

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-slate-400 w-5">{idx + 1}.</span>
                          <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-blue-100">
                            {(student.firstName?.[0] || "").toUpperCase()}
                            {(student.lastName?.[0] || "").toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900">
                              {student.lastName}, {student.firstName}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{student.studentCode}</td>

                      {/* Literal Grade Selector Buttons (or Read-Only Badge) */}
                      <td className="px-5 py-3">
                        {!canRecordGrades ? (
                          <div className="flex items-center justify-center">
                            <span
                              className={`px-3 py-1 rounded-lg font-black text-xs ${
                                currentScore === "AD"
                                  ? "bg-emerald-600 text-white"
                                  : currentScore === "A"
                                  ? "bg-[#1890ff] text-white"
                                  : currentScore === "B"
                                  ? "bg-amber-500 text-white"
                                  : "bg-rose-600 text-white"
                              }`}
                            >
                              {currentScore} ({gradesMatrix[student.id]?.numeric ?? 16})
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1.5">
                            {(["AD", "A", "B", "C"] as LiteralScore[]).map((gradeVal) => {
                              const isSelected = currentScore === gradeVal;
                              const colors: Record<LiteralScore, { active: string; inactive: string }> = {
                                AD: { active: "bg-emerald-600 text-white", inactive: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" },
                                A: { active: "bg-[#1890ff] text-white", inactive: "bg-blue-50 text-blue-700 hover:bg-blue-100" },
                                B: { active: "bg-amber-500 text-white", inactive: "bg-amber-50 text-amber-700 hover:bg-amber-100" },
                                C: { active: "bg-rose-600 text-white", inactive: "bg-rose-50 text-rose-700 hover:bg-rose-100" },
                              };

                              return (
                                <button
                                  key={gradeVal}
                                  type="button"
                                  onClick={() => handleScoreChange(student.id, gradeVal)}
                                  className={`w-8 h-8 rounded-lg font-black text-xs transition-all cursor-pointer ${
                                    isSelected ? `${colors[gradeVal].active} shadow-xs scale-105` : colors[gradeVal].inactive
                                  }`}
                                >
                                  {gradeVal}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </td>

                      {/* Descriptive Remarks */}
                      <td className="px-5 py-3">
                        {!canRecordGrades ? (
                          <span className="text-xs text-slate-600">
                            {currentRemarks || "Sin observación descriptiva"}
                          </span>
                        ) : (
                          <input
                            type="text"
                            value={currentRemarks}
                            onChange={(e) => handleRemarksChange(student.id, e.target.value)}
                            placeholder="Conclusión descriptiva del logro..."
                            className="w-full px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                          />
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
    </div>
  );
};
