import React, { useState, useEffect, useMemo } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { AttendanceStatus, Student } from "../../types";
import { Badge } from "../../components/common/Badge";
import { UserAvatar } from "../../components/common/UserAvatar";
import { useToast } from "../../context/ToastContext";
import { exportAttendanceToExcel } from "./attendanceExcel";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  UserX,
  ShieldAlert,
  Save,
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Filter,
  TrendingUp,
  Search,
  FileSpreadsheet,
  Download,
  Info,
  AlertTriangle,
  Layers,
  GraduationCap,
  BookOpen,
  Check,
  CheckCheck,
  X,
  RotateCcw,
  Sparkles,
} from "lucide-react";

type AttendanceViewMode = "daily" | "weekly" | "monthly" | "history";

export const AttendanceView: React.FC = () => {
  const {
    students,
    guardians,
    studentGuardians,
    grades,
    sections,
    courses,
    attendances,
    enrollments,
    teacherAssignments,
    teachers,
    bulkRecordAttendance,
    activeTeacherId,
  } = useSchoolDatabase();
  const { currentUser, canRecordAttendance, isReadOnlyRole } = useAuth();
  const { showToast } = useToast();

  // Date States
  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");

  // Mode Selection: Daily, Weekly, Monthly, History
  const [viewMode, setViewMode] = useState<AttendanceViewMode>("daily");

  // Weekly Navigation (Monday of current selected week)
  const [weekStartDate, setWeekStartDate] = useState<string>(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day; // Monday
    const monday = new Date(d);
    monday.setDate(d.getDate() + diff);
    return monday.toISOString().split("T")[0];
  });

  // Monthly Navigation (Year and Month 1-12)
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);

  // Daily search filter
  const [dailySearch, setDailySearch] = useState<string>("");

  // History & Filter search state
  const [historySearch, setHistorySearch] = useState<string>("");
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>("");
  const [historyStartDate, setHistoryStartDate] = useState<string>("");
  const [historyEndDate, setHistoryEndDate] = useState<string>("");

  // Attendance worksheet state (studentId -> { status, remarks })
  const [attendanceSheet, setAttendanceSheet] = useState<
    Record<string, { status: AttendanceStatus; remarks: string }>
  >({});
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Excel Export Modal / Menu state
  const [showExportModal, setShowExportModal] = useState(false);

  // Set default section on load
  useEffect(() => {
    if (sections.length > 0 && !selectedSectionId) {
      setSelectedSectionId(sections[0].id);
    }
  }, [sections, selectedSectionId]);

  // Current Section & Grade Data
  const currentSection = useMemo(() => {
    return sections.find((s) => s.id === selectedSectionId);
  }, [sections, selectedSectionId]);

  const currentGrade = useMemo(() => {
    return currentSection ? grades.find((g) => g.id === currentSection.gradeId) : undefined;
  }, [grades, currentSection]);

  const currentCourse = useMemo(() => {
    return courses.find((c) => c.id === selectedCourseId);
  }, [courses, selectedCourseId]);

  // Active Teacher
  const currentTeacher = useMemo(() => {
    return teachers.find((t) => t.id === (activeTeacherId || currentUser.id)) || {
      firstName: currentUser.name || "Docente",
      lastName: "",
    };
  }, [teachers, activeTeacherId, currentUser]);

  // Students enrolled in selected section (scoped for student/guardian read-only portal)
  const enrolledStudents = useMemo(() => {
    if (!selectedSectionId) return [];
    let list = students
      .filter((s) => {
        return enrollments.some(
          (e) => e.studentId === s.id && e.sectionId === selectedSectionId && e.status === "Matriculado"
        );
      })
      .sort((a, b) => a.lastName.localeCompare(b.lastName));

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
  }, [students, enrollments, selectedSectionId, isReadOnlyRole, currentUser, guardians, studentGuardians]);

  // Filtered students for daily view search
  const filteredDailyStudents = useMemo(() => {
    if (!dailySearch.trim()) return enrolledStudents;
    const query = dailySearch.toLowerCase().trim();
    return enrolledStudents.filter((s) => {
      const fullName = `${s.lastName} ${s.firstName}`.toLowerCase();
      const dni = s.dni || "";
      const code = (s.studentCode || "").toLowerCase();
      return fullName.includes(query) || dni.includes(query) || code.includes(query);
    });
  }, [enrolledStudents, dailySearch]);

  // Check if attendance has already been recorded for this section & date
  const isDateAlreadyRecorded = useMemo(() => {
    if (!selectedSectionId || !selectedDate) return false;
    return attendances.some(
      (a) =>
        a.date === selectedDate &&
        a.sectionId === selectedSectionId &&
        (!selectedCourseId || a.courseId === selectedCourseId)
    );
  }, [attendances, selectedDate, selectedSectionId, selectedCourseId]);

  // Load existing attendances when date or section changes
  useEffect(() => {
    if (!selectedSectionId) return;

    const initialSheet: Record<string, { status: AttendanceStatus; remarks: string }> = {};

    enrolledStudents.forEach((student) => {
      const existing = attendances.find(
        (a) =>
          a.studentId === student.id &&
          a.date === selectedDate &&
          a.sectionId === selectedSectionId &&
          (!selectedCourseId || a.courseId === selectedCourseId)
      );

      if (existing) {
        initialSheet[student.id] = {
          status: existing.status,
          remarks: existing.remarks || "",
        };
      } else {
        // default to PRESENTE for easy roll-call
        initialSheet[student.id] = {
          status: "PRESENTE",
          remarks: "",
        };
      }
    });

    setAttendanceSheet(initialSheet);
    setHasUnsavedChanges(false);
  }, [selectedDate, selectedSectionId, selectedCourseId, attendances, enrolledStudents]);

  // -------------------------------------------------------------
  // HANDLERS FOR DAILY ATTENDANCE
  // -------------------------------------------------------------
  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceSheet((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
    setHasUnsavedChanges(true);
  };

  const handleRemarksChange = (studentId: string, remarks: string) => {
    setAttendanceSheet((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        remarks,
      },
    }));
    setHasUnsavedChanges(true);
  };

  const handleMarkAllPresent = () => {
    const updated: Record<string, { status: AttendanceStatus; remarks: string }> = {};
    enrolledStudents.forEach((s) => {
      updated[s.id] = {
        status: "PRESENTE",
        remarks: attendanceSheet[s.id]?.remarks || "",
      };
    });
    setAttendanceSheet(updated);
    setHasUnsavedChanges(true);
    showToast("info", "Todos Marcados", "Se asignó el estado 'PRESENTE' a todos los estudiantes.");
  };

  const handleResetToRecorded = () => {
    const initialSheet: Record<string, { status: AttendanceStatus; remarks: string }> = {};
    enrolledStudents.forEach((student) => {
      const existing = attendances.find(
        (a) =>
          a.studentId === student.id &&
          a.date === selectedDate &&
          a.sectionId === selectedSectionId &&
          (!selectedCourseId || a.courseId === selectedCourseId)
      );
      initialSheet[student.id] = {
        status: existing?.status || "PRESENTE",
        remarks: existing?.remarks || "",
      };
    });
    setAttendanceSheet(initialSheet);
    setHasUnsavedChanges(false);
    showToast("info", "Valores Restaurados", "Se volvieron a cargar los datos originales de la sesión.");
  };

  const handleSaveAttendance = async () => {
    if (!selectedSectionId) {
      showToast("warning", "Seleccione Sección", "Debe elegir una sección antes de guardar.");
      return;
    }
    if (enrolledStudents.length === 0) {
      showToast("warning", "Sin Alumnos", "No hay alumnos matriculados en esta sección para registrar asistencia.");
      return;
    }

    setIsSaving(true);
    try {
      const records = enrolledStudents.map((s) => ({
        studentId: s.id,
        status: attendanceSheet[s.id]?.status || "PRESENTE",
        remarks: attendanceSheet[s.id]?.remarks || "",
      }));

      await bulkRecordAttendance(
        selectedSectionId,
        selectedDate,
        records,
        activeTeacherId || currentUser.id,
        selectedCourseId || undefined
      );

      setHasUnsavedChanges(false);

      const absentCount = records.filter((r) => r.status === "AUSENTE").length;
      const tardyCount = records.filter((r) => r.status === "TARDANZA").length;

      showToast(
        "success",
        `Asistencia Registrada (${selectedDate})`,
        `Se guardó correctamente la asistencia de ${records.length} estudiantes (${absentCount} inasistencias, ${tardyCount} tardanzas).`
      );
    } catch (err: any) {
      showToast("error", "Error al Guardar", err.message || "No se pudo guardar la asistencia en la base de datos.");
    } finally {
      setIsSaving(false);
    }
  };

  // Date Navigation Helpers
  const shiftDate = (days: number) => {
    const d = new Date(`${selectedDate}T12:00:00`);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split("T")[0]);
  };

  const formatDisplayDateLong = (dateStr: string) => {
    const d = new Date(`${dateStr}T12:00:00`);
    return d.toLocaleDateString("es-PE", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // -------------------------------------------------------------
  // STATS FOR CURRENT SHEET
  // -------------------------------------------------------------
  const sheetValues = Object.values(attendanceSheet) as { status: AttendanceStatus; remarks: string }[];
  const totalInSheet = enrolledStudents.length;
  const presentCount = sheetValues.filter((v) => v.status === "PRESENTE").length;
  const tardyCount = sheetValues.filter((v) => v.status === "TARDANZA").length;
  const absentCount = sheetValues.filter((v) => v.status === "AUSENTE").length;
  const permissionCount = sheetValues.filter((v) => v.status === "PERMISO").length;
  const dailyAttendanceRate = totalInSheet > 0 ? Math.round(((presentCount + tardyCount * 0.7) / totalInSheet) * 100) : 0;

  // -------------------------------------------------------------
  // WEEKLY MATRIX DATA COMPUTATION
  // -------------------------------------------------------------
  const weekDays = useMemo(() => {
    const base = new Date(`${weekStartDate}T12:00:00`);
    const dayOfWeek = base.getDay();
    const distanceToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(base);
    monday.setDate(base.getDate() + distanceToMonday);

    const days: { dateStr: string; dayName: string; dayNumber: string; isToday: boolean }[] = [];
    const dayNames = ["Lun", "Mar", "Mié", "Jue", "Vie"];

    for (let i = 0; i < 5; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const iso = d.toISOString().split("T")[0];
      const dd = d.getDate().toString().padStart(2, "0");
      const mm = (d.getMonth() + 1).toString().padStart(2, "0");

      days.push({
        dateStr: iso,
        dayName: dayNames[i],
        dayNumber: `${dd}/${mm}`,
        isToday: iso === todayStr,
      });
    }
    return days;
  }, [weekStartDate, todayStr]);

  const shiftWeek = (weeks: number) => {
    const d = new Date(`${weekStartDate}T12:00:00`);
    d.setDate(d.getDate() + weeks * 7);
    setWeekStartDate(d.toISOString().split("T")[0]);
  };

  // -------------------------------------------------------------
  // MONTHLY CONSOLIDATED DATA COMPUTATION
  // -------------------------------------------------------------
  const monthlyDates = useMemo(() => {
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const dates: { dateStr: string; dayNum: number; weekdayName: string; isWeekday: boolean; hasRecord: boolean }[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dStr = `${selectedYear}-${selectedMonth.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
      const dObj = new Date(`${dStr}T12:00:00`);
      const isWeekday = dObj.getDay() >= 1 && dObj.getDay() <= 5;
      const weekdayName = dObj.toLocaleDateString("es-PE", { weekday: "short" });

      const hasRecord = attendances.some(
        (a) => a.date === dStr && (!selectedSectionId || a.sectionId === selectedSectionId)
      );

      if (isWeekday || hasRecord) {
        dates.push({
          dateStr: dStr,
          dayNum: day,
          weekdayName,
          isWeekday,
          hasRecord,
        });
      }
    }
    return dates;
  }, [selectedYear, selectedMonth, attendances, selectedSectionId]);

  const monthNameStr = useMemo(() => {
    const d = new Date(selectedYear, selectedMonth - 1, 1);
    return d.toLocaleDateString("es-PE", { month: "long", year: "numeric" });
  }, [selectedYear, selectedMonth]);

  // -------------------------------------------------------------
  // FILTERED HISTORY RECORDS
  // -------------------------------------------------------------
  const filteredHistoryAttendances = useMemo(() => {
    return attendances.filter((att) => {
      // section filter
      if (selectedSectionId && att.sectionId !== selectedSectionId) return false;
      // course filter
      if (selectedCourseId && att.courseId !== selectedCourseId) return false;
      // status filter
      if (historyStatusFilter && att.status !== historyStatusFilter) return false;
      // date range
      if (historyStartDate && att.date < historyStartDate) return false;
      if (historyEndDate && att.date > historyEndDate) return false;
      // search query (student name or dni)
      if (historySearch.trim()) {
        const student = students.find((s) => s.id === att.studentId);
        const term = historySearch.toLowerCase();
        const fullName = `${student?.firstName || ""} ${student?.lastName || ""}`.toLowerCase();
        const dni = student?.dni || "";
        const code = student?.studentCode || "";
        if (!fullName.includes(term) && !dni.includes(term) && !code.toLowerCase().includes(term)) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [
    attendances,
    selectedSectionId,
    selectedCourseId,
    historyStatusFilter,
    historyStartDate,
    historyEndDate,
    historySearch,
    students,
  ]);

  // -------------------------------------------------------------
  // EXCEL EXPORT TRIGGER
  // -------------------------------------------------------------
  const handleTriggerExport = (type: "daily" | "weekly" | "monthly" | "custom") => {
    try {
      exportAttendanceToExcel({
        type,
        date: selectedDate,
        startDate: type === "weekly" ? weekDays[0].dateStr : historyStartDate || undefined,
        endDate: type === "weekly" ? weekDays[4].dateStr : historyEndDate || undefined,
        monthName: monthNameStr,
        year: selectedYear,
        grade: currentGrade,
        section: currentSection,
        course: currentCourse,
        courses,
        enrollments,
        teacherAssignments,
        teacher: currentTeacher,
        students: enrolledStudents,
        attendances: type === "custom" ? filteredHistoryAttendances : attendances,
      });

      showToast("success", "Excel Generado", `Se descargó el reporte ${type} con formato institucional.`);
      setShowExportModal(false);
    } catch (err: any) {
      showToast("error", "Error al exportar", err.message || "No se pudo generar el archivo Excel.");
    }
  };

  return (
    <div id="attendance-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* ========================================================= */}
      {/* HEADER WITH REAL-TIME TITLE AND EXCEL EXPORT BUTTON       */}
      {/* ========================================================= */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-[#1890ff]" />{" "}
            {isReadOnlyRole ? "Mis Asistencias y Puntualidad" : "Control de Asistencia y Puntualidad"}
            {isReadOnlyRole && (
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold uppercase border border-slate-200">
                Solo Lectura
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isReadOnlyRole
              ? "Consulta histórica diaria, semanal y mensual de asistencia registrada."
              : "Registro diario por fechas, consulta semanal/mensual y exportación profesional a Excel."}
          </p>
        </div>

        {/* View Mode Segmented Tabs & Excel Button */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-start md:justify-end">
          {/* Main View Mode Selector */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs font-semibold">
            <button
              id="tab-view-daily"
              type="button"
              onClick={() => setViewMode("daily")}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "daily"
                  ? "bg-white text-[#1890ff] shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Por Día</span>
            </button>

            <button
              id="tab-view-weekly"
              type="button"
              onClick={() => setViewMode("weekly")}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "weekly"
                  ? "bg-white text-[#1890ff] shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Por Semana</span>
            </button>

            <button
              id="tab-view-monthly"
              type="button"
              onClick={() => setViewMode("monthly")}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "monthly"
                  ? "bg-white text-[#1890ff] shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5" />
              <span>Por Mes</span>
            </button>

            <button
              id="tab-view-history"
              type="button"
              onClick={() => setViewMode("history")}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "history"
                  ? "bg-white text-[#1890ff] shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Búsqueda / Historial</span>
            </button>
          </div>

          {/* Export to Excel Main Action Button */}
          {canRecordAttendance && (
            <button
              id="btn-export-excel-main"
              type="button"
              onClick={() => setShowExportModal(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Exportar a Excel</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* TOP FILTERS BAR (GRADO, SECCIÓN, CURSO)                   */}
      {/* ========================================================= */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Grado & Section */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
            <GraduationCap className="w-3.5 h-3.5 text-[#1890ff]" />
            Grado y Sección *
          </label>
          <select
            id="attendance-section-select"
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            {sections.map((sec) => {
              const gr = grades.find((g) => g.id === sec.gradeId);
              return (
                <option key={sec.id} value={sec.id}>
                  {gr?.level || "Nivel"} • {gr?.name || "Grado"} - Sección "{sec.name}"
                </option>
              );
            })}
          </select>
        </div>

        {/* Curso / Asignatura */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
            Curso / Asignatura
          </label>
          <select
            id="attendance-course-select"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          >
            <option value="">-- Todos los cursos matriculados --</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code || "Curso"})
              </option>
            ))}
          </select>
        </div>

        {/* Aula / Docente Info */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200/80">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400">Padrón de Aula</span>
            <p className="text-xs font-bold text-slate-800">
              {enrolledStudents.length} Alumnos Matriculados
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400">Docente a Cargo</span>
            <p className="text-xs font-bold text-[#1890ff] truncate max-w-[140px]">
              {currentTeacher.firstName} {currentTeacher.lastName}
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 1. VISTA DIARIA (TOMA DE ASISTENCIA Y CONTROL POR FECHA)  */}
      {/* ========================================================= */}
      {viewMode === "daily" && (
        <div className="space-y-4">
          {/* Prominent Daily Date Navigator Bar */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                id="btn-prev-day"
                type="button"
                onClick={() => shiftDate(-1)}
                className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-700 transition-colors cursor-pointer"
                title="Día anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2">
                <input
                  id="attendance-date-picker-daily"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                />
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayStr)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    selectedDate === todayStr
                      ? "bg-[#1890ff] text-white shadow-xs"
                      : "bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  Hoy
                </button>
              </div>

              <button
                id="btn-next-day"
                type="button"
                onClick={() => shiftDate(1)}
                className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-700 transition-colors cursor-pointer"
                title="Día siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Display formatted date banner & status badge */}
            <div className="flex items-center gap-3 text-right">
              <div className="text-left sm:text-right">
                <p className="text-xs font-bold text-slate-900 capitalize">
                  📅 {formatDisplayDateLong(selectedDate)}
                </p>
                <span className="text-[11px] text-slate-400">
                  {selectedDate === todayStr ? "Sesión del día de hoy" : "Registro de fecha histórica"}
                </span>
              </div>

              {isDateAlreadyRecorded ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Registrado
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  Pendiente
                </span>
              )}
            </div>
          </div>

          {/* Real-time KPI summary bar for the selected day */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white border border-slate-200/80 p-3.5 rounded-xl flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[11px] font-semibold text-slate-500">Matriculados</span>
                <p className="text-xl font-black text-slate-900">{totalInSheet}</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 p-3.5 rounded-xl flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[11px] font-semibold text-emerald-700">Presentes (P)</span>
                <p className="text-xl font-black text-emerald-600">{presentCount}</p>
              </div>
              <CheckCircle2 className="w-6 h-6 text-emerald-500 opacity-70" />
            </div>

            <div className="bg-white border border-slate-200/80 p-3.5 rounded-xl flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[11px] font-semibold text-amber-700">Tardanzas (T)</span>
                <p className="text-xl font-black text-amber-600">{tardyCount}</p>
              </div>
              <Clock className="w-6 h-6 text-amber-500 opacity-70" />
            </div>

            <div className="bg-white border border-slate-200/80 p-3.5 rounded-xl flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[11px] font-semibold text-rose-700">Inasistencias (A)</span>
                <p className="text-xl font-black text-rose-600">{absentCount}</p>
              </div>
              <UserX className="w-6 h-6 text-rose-500 opacity-70" />
            </div>

            <div className="bg-white border border-slate-200/80 p-3.5 rounded-xl flex items-center justify-between shadow-xs col-span-2 sm:col-span-1">
              <div>
                <span className="text-[11px] font-semibold text-sky-700">Asistencia %</span>
                <p className="text-xl font-black text-[#1890ff]">{dailyAttendanceRate}%</p>
              </div>
              <TrendingUp className="w-6 h-6 text-sky-500 opacity-70" />
            </div>
          </div>

          {/* Attendance Table */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 bg-slate-50/50">
              <div>
                <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <span>Padrón de Asistencia del Día: {selectedDate}</span>
                  {hasUnsavedChanges && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full animate-pulse">
                      Cambios sin guardar
                    </span>
                  )}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {currentGrade?.name} "{currentSection?.name}" • {enrolledStudents.length} alumnos matriculados
                </p>
              </div>

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-start lg:justify-end">
                {/* Search in daily list */}
                <div className="relative min-w-[190px]">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={dailySearch}
                    onChange={(e) => setDailySearch(e.target.value)}
                    placeholder="Buscar alumno..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                  />
                  {dailySearch && (
                    <button
                      type="button"
                      onClick={() => setDailySearch("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {canRecordAttendance && (
                  <>
                    <button
                      id="btn-mark-all-present"
                      type="button"
                      onClick={handleMarkAllPresent}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                    >
                      <CheckCheck className="w-4 h-4" />
                      <span>Todos Asistieron</span>
                    </button>

                    {hasUnsavedChanges && (
                      <button
                        type="button"
                        onClick={handleResetToRecorded}
                        className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer border border-slate-200"
                        title="Descartar cambios no guardados"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      id="btn-save-attendance-sheet"
                      type="button"
                      onClick={handleSaveAttendance}
                      disabled={isSaving || enrolledStudents.length === 0}
                      className="px-3.5 py-1.5 bg-[#1890ff] hover:bg-blue-600 text-white font-semibold text-xs rounded-lg shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer active:scale-95"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{isSaving ? "Guardando..." : "Guardar Asistencia"}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3.5">N° / Estudiante</th>
                    <th className="px-4 py-3.5">Código / DNI</th>
                    <th className="px-5 py-3.5 text-center">Marcador de Asistencia</th>
                    <th className="px-5 py-3.5 text-center">Estado Detallado</th>
                    <th className="px-5 py-3.5">Observación / Nota</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredDailyStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-slate-400 text-xs">
                        <GraduationCap className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        {dailySearch
                          ? "No se encontraron estudiantes que coincidan con la búsqueda."
                          : "No hay alumnos matriculados en esta sección."}
                      </td>
                    </tr>
                  ) : (
                    filteredDailyStudents.map((student, idx) => {
                      const currentStatus = attendanceSheet[student.id]?.status || "PRESENTE";
                      const currentRemarks = attendanceSheet[student.id]?.remarks || "";

                      return (
                        <tr
                          key={student.id}
                          className={`transition-colors ${
                            currentStatus === "PRESENTE"
                              ? "hover:bg-emerald-50/30"
                              : currentStatus === "AUSENTE"
                              ? "bg-rose-50/20 hover:bg-rose-50/40"
                              : currentStatus === "TARDANZA"
                              ? "bg-amber-50/20 hover:bg-amber-50/40"
                              : "bg-sky-50/20 hover:bg-sky-50/40"
                          }`}
                        >
                          {/* Student Info */}
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <span className="font-bold text-slate-400 w-5">{idx + 1}.</span>
                              <UserAvatar
                                firstName={student.firstName}
                                lastName={student.lastName}
                                size="md"
                              />
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 block truncate">
                                  {student.lastName}, {student.firstName}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Code and DNI */}
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            <span className="font-semibold text-slate-700">{student.studentCode || "-"}</span>
                            <span className="text-slate-400 block text-[10px]">DNI: {student.dni}</span>
                          </td>

                          {/* Modern Quick Presence Marker */}
                          <td className="px-5 py-3 text-center">
                            {!canRecordAttendance ? (
                              <Badge
                                variant={
                                  currentStatus === "PRESENTE"
                                    ? "success"
                                    : currentStatus === "TARDANZA"
                                    ? "warning"
                                    : currentStatus === "AUSENTE"
                                    ? "danger"
                                    : "info"
                                }
                                size="sm"
                              >
                                {currentStatus}
                              </Badge>
                            ) : (
                              <div className="inline-flex items-center justify-center">
                                {currentStatus === "PRESENTE" ? (
                                  <button
                                    type="button"
                                    id={`btn-presence-${student.id}`}
                                    onClick={() => handleStatusChange(student.id, "AUSENTE")}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500 text-white shadow-xs hover:bg-emerald-600 active:scale-95 transition-all cursor-pointer ring-2 ring-emerald-500/20 group"
                                    title="Estado actual: Asistió. Haz clic para alternar a Inasistencia"
                                  >
                                    <CheckCircle2 className="w-4 h-4 text-white shrink-0 group-hover:scale-110 transition-transform" />
                                    <span>Asistió</span>
                                  </button>
                                ) : currentStatus === "TARDANZA" ? (
                                  <button
                                    type="button"
                                    id={`btn-presence-${student.id}`}
                                    onClick={() => handleStatusChange(student.id, "PRESENTE")}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-500 text-white shadow-xs hover:bg-amber-600 active:scale-95 transition-all cursor-pointer ring-2 ring-amber-500/20 group"
                                    title="Estado actual: Tardanza. Haz clic para marcar Asistió"
                                  >
                                    <Clock className="w-4 h-4 text-white shrink-0 group-hover:scale-110 transition-transform" />
                                    <span>Tardanza</span>
                                  </button>
                                ) : currentStatus === "AUSENTE" ? (
                                  <button
                                    type="button"
                                    id={`btn-presence-${student.id}`}
                                    onClick={() => handleStatusChange(student.id, "PRESENTE")}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 active:scale-95 transition-all cursor-pointer group"
                                    title="Estado actual: Falta. Haz clic para marcar que sí asistió"
                                  >
                                    <span className="w-2 h-2 rounded-full bg-rose-500 group-hover:bg-emerald-500 shrink-0 transition-colors" />
                                    <span className="group-hover:hidden">Inasistencia</span>
                                    <span className="hidden group-hover:inline font-bold">✓ Marcar Asistió</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    id={`btn-presence-${student.id}`}
                                    onClick={() => handleStatusChange(student.id, "PRESENTE")}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-sky-500 text-white shadow-xs hover:bg-sky-600 active:scale-95 transition-all cursor-pointer ring-2 ring-sky-500/20 group"
                                    title="Estado actual: Permiso. Haz clic para marcar Asistió"
                                  >
                                    <ShieldAlert className="w-4 h-4 text-white shrink-0 group-hover:scale-110 transition-transform" />
                                    <span>Permiso</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Detailed Segmented Selector Pills */}
                          <td className="px-5 py-3">
                            {!canRecordAttendance ? (
                              <span className="text-[11px] font-semibold text-slate-500 block text-center">
                                Modo lectura
                              </span>
                            ) : (
                              <div className="inline-flex items-center justify-center p-0.5 bg-slate-100 rounded-xl border border-slate-200/70 shadow-2xs w-full max-w-[280px]">
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(student.id, "PRESENTE")}
                                  className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                    currentStatus === "PRESENTE"
                                      ? "bg-white text-emerald-700 shadow-xs ring-1 ring-emerald-500/30"
                                      : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                                  }`}
                                  title="Presente"
                                >
                                  <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                                  <span>P</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(student.id, "TARDANZA")}
                                  className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                    currentStatus === "TARDANZA"
                                      ? "bg-white text-amber-700 shadow-xs ring-1 ring-amber-500/30"
                                      : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                                  }`}
                                  title="Tardanza"
                                >
                                  <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                                  <span>T</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(student.id, "AUSENTE")}
                                  className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                    currentStatus === "AUSENTE"
                                      ? "bg-white text-rose-700 shadow-xs ring-1 ring-rose-500/30"
                                      : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                                  }`}
                                  title="Ausente / Inasistencia"
                                >
                                  <X className="w-3 h-3 text-rose-600 shrink-0" />
                                  <span>A</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(student.id, "PERMISO")}
                                  className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                    currentStatus === "PERMISO"
                                      ? "bg-white text-sky-700 shadow-xs ring-1 ring-sky-500/30"
                                      : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                                  }`}
                                  title="Permiso / Justificado"
                                >
                                  <ShieldAlert className="w-3 h-3 text-sky-600 shrink-0" />
                                  <span>J</span>
                                </button>
                              </div>
                            )}
                          </td>

                          {/* Remarks */}
                          <td className="px-5 py-3">
                            {!canRecordAttendance ? (
                              <span className="text-xs text-slate-600">
                                {currentRemarks || "Sin observaciones"}
                              </span>
                            ) : (
                              <input
                                type="text"
                                value={currentRemarks}
                                onChange={(e) => handleRemarksChange(student.id, e.target.value)}
                                placeholder="Motivo u observación..."
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500/30 focus:border-[#1890ff] transition-colors"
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
      )}

      {/* ========================================================= */}
      {/* 2. VISTA SEMANAL (MATRIZ LUNES A VIERNES CON FECHAS)      */}
      {/* ========================================================= */}
      {viewMode === "weekly" && (
        <div className="space-y-4">
          {/* Week Selector Bar */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                id="btn-prev-week"
                type="button"
                onClick={() => shiftWeek(-1)}
                className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-700 transition-colors cursor-pointer"
                title="Semana anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="text-center px-2">
                <span className="text-xs font-bold text-slate-900 block">
                  Semana del {weekDays[0]?.dayNumber} al {weekDays[4]?.dayNumber}
                </span>
                <span className="text-[11px] text-slate-400">
                  {weekDays[0]?.dateStr} — {weekDays[4]?.dateStr}
                </span>
              </div>

              <button
                id="btn-next-week"
                type="button"
                onClick={() => shiftWeek(1)}
                className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-700 transition-colors cursor-pointer"
                title="Semana siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const d = new Date();
                  const day = d.getDay();
                  const diff = day === 0 ? -6 : 1 - day;
                  const monday = new Date(d);
                  monday.setDate(d.getDate() + diff);
                  setWeekStartDate(monday.toISOString().split("T")[0]);
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 ml-2 cursor-pointer"
              >
                Esta Semana
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleTriggerExport("weekly")}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Exportar Semana a Excel</span>
              </button>
            </div>
          </div>

          {/* Weekly Matrix Table */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-800">
                Matriz Semanal de Asistencia: {currentGrade?.name} "{currentSection?.name}"
              </h3>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> P: Presente
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> T: Tardanza
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> A: Ausente
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" /> J: Permiso
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-100 text-[10px] uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">N° / Estudiante</th>
                    <th className="px-3 py-3.5">DNI</th>
                    {weekDays.map((wd) => (
                      <th
                        key={wd.dateStr}
                        className={`px-3 py-3.5 text-center ${
                          wd.isToday ? "bg-blue-50 text-[#1890ff] font-bold" : ""
                        }`}
                      >
                        <div>{wd.dayName}</div>
                        <div className="text-[9.5px] font-semibold text-slate-400">{wd.dayNumber}</div>
                      </th>
                    ))}
                    <th className="px-3 py-3.5 text-center text-emerald-700">Total P</th>
                    <th className="px-3 py-3.5 text-center text-amber-700">Total T</th>
                    <th className="px-3 py-3.5 text-center text-rose-700">Total A</th>
                    <th className="px-3 py-3.5 text-center text-sky-700">Total J</th>
                    <th className="px-3 py-3.5 text-center">% Asist.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {enrolledStudents.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-5 py-12 text-center text-slate-400 text-xs">
                        No hay alumnos matriculados en esta sección.
                      </td>
                    </tr>
                  ) : (
                    enrolledStudents.map((student, idx) => {
                      let p = 0;
                      let t = 0;
                      let a = 0;
                      let j = 0;
                      let daysEvaluated = 0;

                      const studentCells = weekDays.map((wd) => {
                        const rec = attendances.find(
                          (att) =>
                            att.studentId === student.id &&
                            att.date === wd.dateStr &&
                            (!selectedSectionId || att.sectionId === selectedSectionId) &&
                            (!selectedCourseId || att.courseId === selectedCourseId)
                        );

                        if (rec) {
                          daysEvaluated++;
                          if (rec.status === "PRESENTE") p++;
                          else if (rec.status === "TARDANZA") t++;
                          else if (rec.status === "AUSENTE") a++;
                          else if (rec.status === "PERMISO") j++;
                        }

                        return {
                          dateStr: wd.dateStr,
                          status: rec?.status || null,
                          remarks: rec?.remarks || "",
                        };
                      });

                      const weekPct =
                        daysEvaluated > 0 ? Math.round(((p + t * 0.7) / daysEvaluated) * 100) : 0;

                      return (
                        <tr key={student.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-semibold text-slate-900">
                            <span className="text-slate-400 font-normal mr-2">{idx + 1}.</span>
                            {student.lastName}, {student.firstName}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">
                            {student.dni}
                          </td>

                          {studentCells.map((cell) => (
                            <td key={cell.dateStr} className="px-2 py-2.5 text-center">
                              {cell.status === "PRESENTE" && (
                                <span
                                  className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs inline-flex items-center justify-center border border-emerald-200"
                                  title={`Presente (${cell.dateStr}) ${cell.remarks ? `- ${cell.remarks}` : ""}`}
                                >
                                  P
                                </span>
                              )}
                              {cell.status === "TARDANZA" && (
                                <span
                                  className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 font-bold text-xs inline-flex items-center justify-center border border-amber-200"
                                  title={`Tardanza (${cell.dateStr}) ${cell.remarks ? `- ${cell.remarks}` : ""}`}
                                >
                                  T
                                </span>
                              )}
                              {cell.status === "AUSENTE" && (
                                <span
                                  className="w-7 h-7 rounded-lg bg-rose-100 text-rose-800 font-bold text-xs inline-flex items-center justify-center border border-rose-200"
                                  title={`Inasistencia (${cell.dateStr}) ${cell.remarks ? `- ${cell.remarks}` : ""}`}
                                >
                                  A
                                </span>
                              )}
                              {cell.status === "PERMISO" && (
                                <span
                                  className="w-7 h-7 rounded-lg bg-sky-100 text-sky-800 font-bold text-xs inline-flex items-center justify-center border border-sky-200"
                                  title={`Permiso / Justificado (${cell.dateStr}) ${cell.remarks ? `- ${cell.remarks}` : ""}`}
                                >
                                  J
                                </span>
                              )}
                              {!cell.status && (
                                <span
                                  className="text-slate-300 font-bold text-xs"
                                  title={`Sin registro para ${cell.dateStr}`}
                                >
                                  -
                                </span>
                              )}
                            </td>
                          ))}

                          <td className="px-3 py-2.5 text-center font-bold text-emerald-600">{p}</td>
                          <td className="px-3 py-2.5 text-center font-bold text-amber-600">{t}</td>
                          <td className="px-3 py-2.5 text-center font-bold text-rose-600">{a}</td>
                          <td className="px-3 py-2.5 text-center font-bold text-sky-600">{j}</td>
                          <td className="px-3 py-2.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                                weekPct >= 85
                                  ? "bg-emerald-100 text-emerald-800"
                                  : weekPct >= 70
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {daysEvaluated > 0 ? `${weekPct}%` : "-"}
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
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. VISTA MENSUAL (CONSOLIDADO POR MES Y AÑO)              */}
      {/* ========================================================= */}
      {viewMode === "monthly" && (
        <div className="space-y-4">
          {/* Month Selector Controls */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Mes</label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff] capitalize"
                >
                  {[
                    "Enero",
                    "Febrero",
                    "Marzo",
                    "Abril",
                    "Mayo",
                    "Junio",
                    "Julio",
                    "Agosto",
                    "Setiembre",
                    "Octubre",
                    "Noviembre",
                    "Diciembre",
                  ].map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Año</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                >
                  {[2025, 2026, 2027].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 sm:pt-0">
                <span className="text-xs font-bold text-slate-900 block capitalize">
                  📊 {monthNameStr}
                </span>
                <span className="text-[11px] text-slate-400">
                  {monthlyDates.filter((d) => d.hasRecord).length} días con asistencia tomada
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleTriggerExport("monthly")}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Exportar Consolidado a Excel</span>
              </button>
            </div>
          </div>

          {/* Monthly Consolidated Table */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-800 capitalize">
                Consolidado Mensual de Asistencia: {monthNameStr}
              </h3>
              <span className="text-xs text-slate-400">
                {enrolledStudents.length} Alumnos en nómina
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-100 text-[10px] uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">N° / Alumno</th>
                    <th className="px-3 py-3.5">DNI</th>
                    <th className="px-3 py-3.5 text-center text-emerald-700">Asistencias (P)</th>
                    <th className="px-3 py-3.5 text-center text-amber-700">Tardanzas (T)</th>
                    <th className="px-3 py-3.5 text-center text-rose-700">Faltas (A)</th>
                    <th className="px-3 py-3.5 text-center text-sky-700">Permisos (J)</th>
                    <th className="px-3 py-3.5 text-center">Días Evaluados</th>
                    <th className="px-3 py-3.5 text-center">% Asistencia</th>
                    <th className="px-3 py-3.5 text-center">Condición</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {enrolledStudents.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-5 py-12 text-center text-slate-400 text-xs">
                        No hay alumnos matriculados en esta sección.
                      </td>
                    </tr>
                  ) : (
                    enrolledStudents.map((student, idx) => {
                      let p = 0;
                      let t = 0;
                      let a = 0;
                      let j = 0;
                      let daysCount = 0;

                      monthlyDates.forEach((md) => {
                        const rec = attendances.find(
                          (att) =>
                            att.studentId === student.id &&
                            att.date === md.dateStr &&
                            (!selectedSectionId || att.sectionId === selectedSectionId) &&
                            (!selectedCourseId || att.courseId === selectedCourseId)
                        );
                        if (rec) {
                          daysCount++;
                          if (rec.status === "PRESENTE") p++;
                          else if (rec.status === "TARDANZA") t++;
                          else if (rec.status === "AUSENTE") a++;
                          else if (rec.status === "PERMISO") j++;
                        }
                      });

                      const monthPct =
                        daysCount > 0 ? Math.round(((p + t * 0.7) / daysCount) * 100) : 100;
                      const isAlert = monthPct < 85;
                      const isCritical = monthPct < 70;

                      return (
                        <tr key={student.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            <span className="text-slate-400 font-normal mr-2">{idx + 1}.</span>
                            {student.lastName}, {student.firstName}
                          </td>
                          <td className="px-3 py-3 font-mono text-[11px] text-slate-500">
                            {student.dni}
                          </td>
                          <td className="px-3 py-3 text-center font-bold text-emerald-600">{p}</td>
                          <td className="px-3 py-3 text-center font-bold text-amber-600">{t}</td>
                          <td className="px-3 py-3 text-center font-bold text-rose-600">{a}</td>
                          <td className="px-3 py-3 text-center font-bold text-sky-600">{j}</td>
                          <td className="px-3 py-3 text-center font-semibold text-slate-600">
                            {daysCount}
                          </td>
                          <td className="px-3 py-3 text-center font-black">
                            <span
                              className={`text-xs ${
                                isCritical
                                  ? "text-rose-600"
                                  : isAlert
                                  ? "text-amber-600"
                                  : "text-emerald-600"
                              }`}
                            >
                              {monthPct}%
                            </span>
                          </td>
                          <td className="px-3 py-3 text-center">
                            {isCritical ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                                <AlertTriangle className="w-3 h-3" /> En Riesgo
                              </span>
                            ) : isAlert ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                                <Clock className="w-3 h-3" /> Alerta
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                                <Check className="w-3 h-3" /> Regular
                              </span>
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
      )}

      {/* ========================================================= */}
      {/* 4. HISTORIAL Y BÚSQUEDA AVANZADA POR RANGO DE FECHAS      */}
      {/* ========================================================= */}
      {viewMode === "history" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Search query */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Buscar Alumno</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Nombre, apellido o DNI..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                  />
                </div>
              </div>

              {/* Status Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Estado</label>
                <select
                  value={historyStatusFilter}
                  onChange={(e) => setHistoryStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                >
                  <option value="">Todos los Estados</option>
                  <option value="PRESENTE">Presente</option>
                  <option value="TARDANZA">Tardanza</option>
                  <option value="AUSENTE">Ausente</option>
                  <option value="PERMISO">Permiso</option>
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Desde Fecha</label>
                <input
                  type="date"
                  value={historyStartDate}
                  onChange={(e) => setHistoryStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                />
              </div>

              {/* End Date */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Hasta Fecha</label>
                <input
                  type="date"
                  value={historyEndDate}
                  onChange={(e) => setHistoryEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
              <span>
                Encontrados <strong>{filteredHistoryAttendances.length}</strong> registros de asistencia
              </span>

              <div className="flex items-center gap-2">
                {(historySearch || historyStatusFilter || historyStartDate || historyEndDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistorySearch("");
                      setHistoryStatusFilter("");
                      setHistoryStartDate("");
                      setHistoryEndDate("");
                    }}
                    className="text-rose-600 hover:underline font-semibold cursor-pointer"
                  >
                    Limpiar filtros
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleTriggerExport("custom")}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" /> Exportar Filtrados
                </button>
              </div>
            </div>
          </div>

          {/* History Records Table */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Día</th>
                    <th className="px-4 py-3">Estudiante</th>
                    <th className="px-4 py-3">DNI</th>
                    <th className="px-4 py-3">Sección / Curso</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Observación</th>
                    <th className="px-4 py-3">Hora Registro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHistoryAttendances.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-10 text-center text-slate-400 text-xs">
                        No se encontraron registros de asistencia con los filtros seleccionados.
                      </td>
                    </tr>
                  ) : (
                    filteredHistoryAttendances.map((att) => {
                      const student = students.find((s) => s.id === att.studentId);
                      const sec = sections.find((s) => s.id === att.sectionId);
                      const gr = sec ? grades.find((g) => g.id === sec.gradeId) : undefined;
                      const course = courses.find((c) => c.id === att.courseId);
                      const dObj = new Date(`${att.date}T12:00:00`);
                      const dayName = dObj.toLocaleDateString("es-PE", { weekday: "long" });

                      return (
                        <tr key={att.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-bold text-slate-800">
                            {att.date}
                          </td>
                          <td className="px-4 py-2.5 capitalize text-slate-500">{dayName}</td>
                          <td className="px-4 py-2.5 font-bold text-slate-900">
                            {student?.lastName}, {student?.firstName}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-500">{student?.dni}</td>
                          <td className="px-4 py-2.5 text-slate-500">
                            {gr?.name} "{sec?.name}" {course ? `• ${course.name}` : ""}
                          </td>
                          <td className="px-4 py-2.5">
                            <Badge status={att.status} size="sm" />
                          </td>
                          <td className="px-4 py-2.5 text-slate-400">{att.remarks || "-"}</td>
                          <td className="px-4 py-2.5 text-slate-400 font-mono text-[11px]">
                            {att.recordedAt || "-"}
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
      )}

      {/* ========================================================= */}
      {/* MODAL: EXPORTAR A EXCEL PROFESIONAL                       */}
      {/* ========================================================= */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Exportar Asistencia a Excel
                  </h3>
                  <p className="text-xs text-slate-500">Seleccione el formato y período del reporte</p>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {/* Option 1: Daily */}
              <button
                type="button"
                onClick={() => handleTriggerExport("daily")}
                className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 text-left transition-all flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                    1. Reporte Diario de Asistencia ({selectedDate})
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Nómina con estado, motivos, hora y resumen estadístico de la sesión.
                  </p>
                </div>
                <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
              </button>

              {/* Option 2: Weekly Matrix */}
              <button
                type="button"
                onClick={() => handleTriggerExport("weekly")}
                className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 text-left transition-all flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                    2. Matriz Semanal (Lunes a Viernes)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Columnas por día con P, T, A, J, totales acumulados y % de asistencia.
                  </p>
                </div>
                <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
              </button>

              {/* Option 3: Monthly Consolidated */}
              <button
                type="button"
                onClick={() => handleTriggerExport("monthly")}
                className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 text-left transition-all flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 capitalize">
                    3. Consolidado Mensual ({monthNameStr})
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Cuadro mensual completo, totales de faltas/tardanzas y condición del alumno.
                  </p>
                </div>
                <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
              </button>

              {/* Option 4: Full Log / Filtered Audit */}
              <button
                type="button"
                onClick={() => handleTriggerExport("custom")}
                className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 text-left transition-all flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                    4. Auditoría Histórica Filtrada
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Listado cronológico de todas las sesiones registradas en el sistema.
                  </p>
                </div>
                <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
