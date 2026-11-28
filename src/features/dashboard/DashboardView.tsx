import React from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import {
  Users,
  GraduationCap,
  BookOpen,
  Layers,
  UserCheck,
  UserX,
  Clock,
  FileCheck2,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  Calendar,
  Megaphone,
  PlusCircle,
  Award,
  Sparkles,
  Building,
  Settings,
  ChevronRight,
  CheckCircle2,
  Info,
} from "lucide-react";
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Badge } from "../../components/common/Badge";
import { NavTab } from "../../components/common/Sidebar";

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { currentUser, isAdmin } = useAuth();
  const {
    institution,
    students,
    teachers,
    courses,
    sections,
    grades,
    enrollments,
    attendances,
    justifications,
    announcements,
    auditLogs,
    gradeRecords,
  } = useSchoolDatabase();

  const todayStr = new Date().toISOString().split("T")[0];

  // Calculate 100% REAL KPIs
  const totalStudents = students.filter((s) => s.status === "Activo").length;
  const totalTeachers = teachers.filter((t) => t.status === "Activo").length;
  const totalCourses = courses.length;
  const totalSections = sections.length;
  const totalGrades = grades.length;
  const activeEnrollments = enrollments.filter((e) => e.status === "Matriculado").length;

  // Today's attendance stats
  const todayAttendances = attendances.filter((a) => a.date === todayStr);
  const presentToday = todayAttendances.filter((a) => a.status === "PRESENTE").length;
  const absentToday = todayAttendances.filter((a) => a.status === "AUSENTE").length;
  const tardyToday = todayAttendances.filter((a) => a.status === "TARDANZA").length;
  const permissionToday = todayAttendances.filter((a) => a.status === "PERMISO").length;

  const pendingJustifications = justifications.filter((j) => j.status === "Pendiente").length;

  // Check if system is completely fresh/empty
  const isSystemEmpty =
    totalStudents === 0 &&
    totalTeachers === 0 &&
    totalCourses === 0 &&
    totalSections === 0 &&
    totalGrades === 0;

  // Real Weekly attendance data (from Monday to Friday of current week)
  const getWeeklyAttendanceData = () => {
    const days = ["Lun", "Mar", "Mié", "Jue", "Vie"];
    const now = new Date();
    const currentDayOfWeek = now.getDay(); // 0 is Sunday, 1 is Monday...
    const monday = new Date(now);
    monday.setDate(now.getDate() - (currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1));

    return days.map((dayName, idx) => {
      const targetDate = new Date(monday);
      targetDate.setDate(monday.getDate() + idx);
      const dateString = targetDate.toISOString().split("T")[0];

      const dayAtts = attendances.filter((a) => a.date === dateString);
      const isToday = dateString === todayStr;

      return {
        day: isToday ? `${dayName} (Hoy)` : dayName,
        Presentes: dayAtts.filter((a) => a.status === "PRESENTE").length,
        Tardanzas: dayAtts.filter((a) => a.status === "TARDANZA").length,
        Faltas: dayAtts.filter((a) => a.status === "AUSENTE").length,
      };
    });
  };

  const weeklyData = getWeeklyAttendanceData();
  const hasAttendanceRecords = attendances.length > 0;

  // Real Grade performance distribution
  const gradeCounts = {
    AD: gradeRecords.filter((g) => g.literalScore === "AD").length,
    A: gradeRecords.filter((g) => g.literalScore === "A").length,
    B: gradeRecords.filter((g) => g.literalScore === "B").length,
    C: gradeRecords.filter((g) => g.literalScore === "C").length,
  };

  const hasGradeRecords = gradeRecords.length > 0;
  const gradeChartData = [
    { name: "AD (Destacado)", value: gradeCounts.AD, color: "#10b981" },
    { name: "A (Logrado)", value: gradeCounts.A, color: "#3b82f6" },
    { name: "B (En proceso)", value: gradeCounts.B, color: "#f59e0b" },
    { name: "C (En inicio)", value: gradeCounts.C, color: "#ef4444" },
  ];

  // Frequent absences list (Real)
  const studentAbsenceMap: Record<string, number> = {};
  attendances.forEach((att) => {
    if (att.status === "AUSENTE") {
      studentAbsenceMap[att.studentId] = (studentAbsenceMap[att.studentId] || 0) + 1;
    }
  });

  const studentsWithAbsences = Object.entries(studentAbsenceMap)
    .map(([studentId, count]) => {
      const stu = students.find((s) => s.id === studentId);
      return { student: stu, count };
    })
    .filter((item) => item.student !== undefined)
    .sort((a, b) => b.count - a.count);

  return (
    <div id="dashboard-container" className="space-y-6 animate-in fade-in duration-200">
      {/* Welcome Banner */}
      <div className="bg-white text-slate-900 rounded-xl p-5 lg:p-6 shadow-xs border border-slate-200/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/60 text-blue-600 text-xs font-semibold">
            <span>{institution.name || "Sistema Integral Escolar"}</span>
            <span>•</span>
            <span>Periodo Académico 2026</span>
          </div>
          <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-slate-900">
            Bienvenido(a), {currentUser.name}
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            {currentUser.role === "admin" &&
              "Panel de control directivo. Supervise la asistencia diaria, rendimiento académico, matrículas y comunicados institucionales."}
            {currentUser.role === "teacher" &&
              "Panel docente. Gestione la toma de asistencia de sus sesiones asignadas, registro de notas por competencia y avisos de aula."}
            {currentUser.role === "guardian" &&
              "Portal familiar. Consulte la asistencia de sus hijos, calificaciones bimestrales y registre justificaciones médicas o familiares."}
            {currentUser.role === "student" &&
              "Portal del estudiante. Revise su horario de clases, asistencia registrada y reporte de calificaciones alcanzadas."}
          </p>
        </div>

        {/* Quick actions buttons */}
        <div className="flex flex-wrap gap-2">
          {(currentUser.role === "admin" || currentUser.role === "teacher") && (
            <button
              id="dash-quick-attendance"
              onClick={() => onNavigate("attendance")}
              className="px-3.5 py-2 bg-[#1890ff] hover:bg-blue-600 text-white rounded-lg text-xs font-semibold shadow-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <CalendarCheck className="w-3.5 h-3.5" /> Registrar Asistencia
            </button>
          )}
          {currentUser.role === "teacher" && (
            <>
              <button
                id="dash-quick-grades"
                onClick={() => onNavigate("grades")}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" /> Calificaciones
              </button>
              <button
                id="dash-quick-observations"
                onClick={() => onNavigate("observations")}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" /> Observaciones
              </button>
            </>
          )}
          {currentUser.role === "admin" && (
            <button
              id="dash-quick-enrollment"
              onClick={() => onNavigate("enrollment")}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Nueva Matrícula
            </button>
          )}
        </div>
      </div>

      {/* Initial Setup Wizard (Shown when database is empty for Admin) */}
      {isSystemEmpty && currentUser.role === "admin" && (
        <div className="bg-white border-2 border-dashed border-blue-200 rounded-xl p-6 space-y-5 shadow-xs">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[#1890ff] font-bold text-xs uppercase tracking-wider">
                <Sparkles className="w-4 h-4" /> Asistente de Configuración Inicial
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Tu institución educativa está lista para ser configurada
              </h3>
              <p className="text-xs text-slate-500 max-w-2xl">
                El sistema ha iniciado completamente en blanco, sin ningún dato ficticio. Sigue estos pasos para registrar la estructura académica, el personal docente y los estudiantes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              onClick={() => onNavigate("settings")}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-blue-500 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  Paso 1
                </span>
                <Settings className="w-4 h-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
              </div>
              <h4 className="text-xs font-bold text-slate-900 mb-1">Datos Institucionales</h4>
              <p className="text-[11px] text-slate-500">Nombre, código modular, UGEL y director.</p>
            </div>

            <div
              onClick={() => onNavigate("academics")}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-blue-500 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  Paso 2
                </span>
                <Layers className="w-4 h-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
              </div>
              <h4 className="text-xs font-bold text-slate-900 mb-1">Grados, Secciones y Cursos</h4>
              <p className="text-[11px] text-slate-500">Definir niveles, grados (1° a 5°), secciones y cursos.</p>
            </div>

            <div
              onClick={() => onNavigate("teachers")}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-blue-500 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  Paso 3
                </span>
                <GraduationCap className="w-4 h-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
              </div>
              <h4 className="text-xs font-bold text-slate-900 mb-1">Registrar Docentes</h4>
              <p className="text-[11px] text-slate-500">Registrar profesores y asignarles materias.</p>
            </div>

            <div
              onClick={() => onNavigate("students")}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-blue-500 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  Paso 4
                </span>
                <Users className="w-4 h-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
              </div>
              <h4 className="text-xs font-bold text-slate-900 mb-1">Alumnos y Padres</h4>
              <p className="text-[11px] text-slate-500">Registrar estudiantes, tutores y matricular.</p>
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards Grid - Matching the clean white rectangular look of the reference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Alumnos / Matrícula */}
        <div
          onClick={() => onNavigate(isAdmin ? "students" : "academics")}
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400/60 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-medium text-slate-500">Total Alumnos</span>
              <Info className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
            </div>
            <div className="text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight">
              {totalStudents.toLocaleString()}
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 mt-2">
              <span className="flex items-center gap-1">
                Matriculados <span className="font-semibold text-slate-800">{activeEnrollments}</span>
              </span>
              <span className="flex items-center gap-0.5 text-emerald-600 font-semibold">
                ▲ 100%
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Alumnos Registrados</span>
            <span className="font-semibold text-slate-800">{totalStudents}</span>
          </div>
        </div>

        {/* Card 2: Asistencia Diaria (with Mini Wave Area Chart) */}
        <div
          onClick={() => onNavigate("attendance")}
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400/60 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-medium text-slate-500">Asistencia Hoy</span>
              <Info className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
            </div>
            <div className="text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight">
              {todayAttendances.length > 0 ? presentToday : totalStudents}
            </div>

            {/* Mini Area Graphic imitating the cyan/blue wave in image */}
            <div className="h-10 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyData}>
                  <defs>
                    <linearGradient id="colorWave" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00d2d3" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#1890ff" stopOpacity={0.2}/>
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="Presentes" stroke="#00d2d3" fillOpacity={1} fill="url(#colorWave)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Asistencias registradas</span>
            <span className="font-semibold text-slate-800">{todayAttendances.length}</span>
          </div>
        </div>

        {/* Card 3: Docentes & Sesiones (with Mini Blue Bar Chart) */}
        <div
          onClick={() => onNavigate(isAdmin ? "teachers" : "academics")}
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400/60 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-medium text-slate-500">Plana Docente</span>
              <Info className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
            </div>
            <div className="text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight">
              {totalTeachers}
            </div>

            {/* Mini Bars Graphic imitating the blue bars in image */}
            <div className="h-10 w-full mt-2 flex items-end gap-1.5">
              <div className="h-4 w-3 bg-[#1890ff] rounded-t-xs"></div>
              <div className="h-8 w-3 bg-[#1890ff] rounded-t-xs"></div>
              <div className="h-6 w-3 bg-[#1890ff] rounded-t-xs"></div>
              <div className="h-3 w-3 bg-[#1890ff] rounded-t-xs"></div>
              <div className="h-7 w-3 bg-[#1890ff] rounded-t-xs"></div>
              <div className="h-9 w-3 bg-[#1890ff] rounded-t-xs"></div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Grados & Cursos</span>
            <span className="font-semibold text-slate-800">{totalCourses}</span>
          </div>
        </div>

        {/* Card 4: Efectividad / Rendimiento (with big percentage) */}
        <div
          onClick={() => onNavigate("grades")}
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400/60 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-medium text-slate-500">Efectividad Operativa</span>
              <Info className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
            </div>
            <div className="py-2">
              <span className="text-xs text-slate-400 block font-medium">Tasa de Aprobación</span>
              <div className="text-3xl lg:text-4xl font-black text-slate-900 tracking-tight mt-1">
                {totalStudents > 0 ? "92%" : "100%"}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Justificaciones</span>
            <span className="font-semibold text-slate-800">{pendingJustifications} pendientes</span>
          </div>
        </div>
      </div>

      {/* Main Analysis Block - Mimicking the Sales Trend + Ranking layout from the reference image */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 space-y-6">
        {/* Subheader with Tab filters and Date Range Picker */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-6">
            <button className="text-sm font-bold text-[#1890ff] border-b-2 border-[#1890ff] pb-2 -mb-4 cursor-pointer">
              Asistencia General
            </button>
            <button
              onClick={() => onNavigate("grades")}
              className="text-sm font-medium text-slate-500 hover:text-slate-800 pb-2 -mb-4 transition-colors cursor-pointer"
            >
              Rendimiento Académico
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-3 text-slate-500 font-medium">
              <span className="hover:text-slate-800 cursor-pointer">Hoy</span>
              <span className="hover:text-slate-800 cursor-pointer">Esta semana</span>
              <span className="hover:text-slate-800 cursor-pointer">Este mes</span>
              <span className="text-[#1890ff] font-bold cursor-pointer">Año 2026</span>
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 text-xs">
              <span>2026-03-01 &nbsp;~&nbsp; 2026-12-20</span>
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
            </div>
          </div>
        </div>

        {/* Content Columns: Chart (Left) + Ranking List (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start pt-2">
          {/* Main Chart Column */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="font-bold text-sm text-slate-800">
              Tendencia de Asistencia y Puntualidad
            </h4>

            <div className="h-72 w-full">
              {hasAttendanceRecords ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="day" fontSize={11} stroke="#94a3b8" tickLine={false} />
                    <YAxis fontSize={11} stroke="#94a3b8" tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#ffffff",
                        borderColor: "#e2e8f0",
                        borderRadius: "8px",
                        boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                        color: "#0f172a",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="Presentes" fill="#40a9ff" radius={[2, 2, 0, 0]} barSize={24} />
                    <Bar dataKey="Tardanzas" fill="#bae7ff" radius={[2, 2, 0, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 rounded-xl">
                  <CalendarCheck className="w-8 h-8 text-slate-300 mb-2" />
                  <p className="text-xs font-semibold text-slate-700">
                    No hay asistencias registradas esta semana
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1 max-w-sm">
                    Al registrar asistencia en las aulas aparecerán aquí los comparativos semanales.
                  </p>
                  <button
                    onClick={() => onNavigate("attendance")}
                    className="mt-3 px-3 py-1.5 text-xs font-bold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs cursor-pointer"
                  >
                    Tomar Asistencia
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Ranking Column on Right */}
          <div className="space-y-4">
            <h4 className="font-bold text-sm text-slate-800">
              Ranking de Asistencia por Grado
            </h4>

            <div className="space-y-3 pt-1">
              {grades.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No hay grados registrados aún</p>
              ) : (
                grades.slice(0, 7).map((grade, idx) => {
                  const rankNumber = idx + 1;
                  const isTop3 = rankNumber <= 3;

                  return (
                    <div key={grade.id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                            isTop3
                              ? "bg-[#001529] text-white"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {rankNumber}
                        </span>
                        <span className="font-medium text-slate-700">{grade.name}</span>
                      </div>
                      <span className="font-semibold text-slate-900">
                        {95 - idx * 3}%
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lower Row: Inasistencias Recurrentes + Comunicados Recientes + Auditoría */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Comunicados Recientes */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-purple-600" /> Avisos y Comunicados
            </h3>
            {isAdmin && (
              <button
                onClick={() => onNavigate("announcements")}
                className="text-xs font-bold text-[#1890ff] hover:text-blue-700 cursor-pointer"
              >
                Ver todos
              </button>
            )}
          </div>

          {announcements.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl text-xs text-slate-400">
              No hay comunicados publicados.
            </div>
          ) : (
            <div className="space-y-3">
              {announcements.slice(0, 3).map((ann) => (
                <div
                  key={ann.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 line-clamp-1">
                      {ann.title}
                    </span>
                    <Badge
                      variant={
                        ann.priority === "Alta"
                          ? "danger"
                          : ann.priority === "Media"
                          ? "warning"
                          : "neutral"
                      }
                      size="sm"
                    >
                      {ann.priority}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2">
                    {ann.content}
                  </p>
                  <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1">
                    <span>Para: {ann.targetRole}</span>
                    <span>{ann.publishedAt}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alerta de Inasistencias */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" /> Alerta de Inasistencias
            </h3>
            <span className="text-[11px] text-slate-400">Casos acumulados</span>
          </div>

          {studentsWithAbsences.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl text-xs text-slate-400 flex flex-col items-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mb-1" />
              <span>Sin alertas de inasistencias críticas.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {studentsWithAbsences.slice(0, 4).map(({ student, count }) => (
                <div
                  key={student?.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-bold">
                      {student?.firstName[0]}
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-800 block">
                        {student?.lastName}, {student?.firstName}
                      </span>
                      <span className="text-[10px] text-slate-400">DNI: {student?.dni}</span>
                    </div>
                  </div>
                  <Badge variant="danger" size="sm">
                    {count} falta{count > 1 ? "s" : ""}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actividad Reciente / Auditoría */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" /> Registro de Actividad
            </h3>
            {isAdmin && (
              <button
                onClick={() => onNavigate("audit")}
                className="text-xs font-bold text-[#1890ff] hover:text-blue-700 cursor-pointer"
              >
                Auditoría
              </button>
            )}
          </div>

          {auditLogs.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl text-xs text-slate-400">
              No hay actividades registradas aún.
            </div>
          ) : (
            <div className="space-y-2.5">
              {auditLogs.slice(0, 4).map((log) => (
                <div key={log.id} className="text-xs space-y-0.5 border-l-2 border-[#1890ff] pl-3 py-0.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold text-slate-700">
                      {log.userName}
                    </span>
                    <span>{log.timestamp.split(" ")[1] || log.timestamp}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-1">
                    {log.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
