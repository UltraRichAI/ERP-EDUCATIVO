import React, { useState } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { Grade, Section, Course, EducationalLevel } from "../../types";
import { Modal } from "../../components/common/Modal";
import { Badge } from "../../components/common/Badge";
import { useToast } from "../../context/ToastContext";
import {
  Layers,
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  Clock,
  Users,
  Shield,
  Palette,
} from "lucide-react";

export const GradesSectionsCoursesView: React.FC = () => {
  const {
    grades,
    sections,
    courses,
    teachers,
    addGrade,
    addSection,
    addCourse,
    updateCourse,
    deleteCourse,
  } = useSchoolDatabase();
  const { canManageAcademics, canDeleteGlobal, isTeacher } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"courses" | "grades_sections">("courses");

  // Course modal state
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [courseToEdit, setCourseToEdit] = useState<Course | null>(null);
  const [courseForm, setCourseForm] = useState({
    name: "",
    code: "",
    level: "Secundaria" as EducationalLevel,
    weeklyHours: 4,
    color: "#2563eb",
    description: "",
  });

  // Grade/Section modal state
  const [isGradeModalOpen, setIsGradeModalOpen] = useState(false);
  const [gradeForm, setGradeForm] = useState({
    name: "1.° Grado",
    level: "Primaria" as EducationalLevel,
    order: 1,
  });

  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [sectionForm, setSectionForm] = useState({
    gradeId: "",
    name: "A",
    capacity: 30,
    academicPeriodId: "period-2026",
    tutorTeacherId: "",
  });

  const handleOpenCreateCourse = () => {
    setCourseToEdit(null);
    setCourseForm({
      name: "",
      code: `CUR-${Math.floor(100 + Math.random() * 900)}`,
      level: "Secundaria",
      weeklyHours: 4,
      color: "#2563eb",
      description: "",
    });
    setIsCourseModalOpen(true);
  };

  const handleOpenEditCourse = (c: Course) => {
    setCourseToEdit(c);
    setCourseForm({
      name: c.name,
      code: c.code,
      level: c.level,
      weeklyHours: c.weeklyHours,
      color: c.color,
      description: c.description || "",
    });
    setIsCourseModalOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.name.trim()) {
      showToast("warning", "Campo requerido", "Ingrese el nombre del curso.");
      return;
    }
    try {
      if (courseToEdit) {
        await updateCourse(courseToEdit.id, courseForm);
        showToast("success", "Curso actualizado", "Se guardaron los cambios del curso.");
      } else {
        await addCourse(courseForm);
        showToast("success", "Curso registrado", "El curso fue incorporado al plan de estudios.");
      }
      setIsCourseModalOpen(false);
    } catch (err: any) {
      showToast("error", "Error", err.message || "No se pudo guardar.");
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addGrade(gradeForm);
      showToast("success", "Grado creado", `Se añadió ${gradeForm.name} exitosamente.`);
      setIsGradeModalOpen(false);
    } catch (err: any) {
      showToast("error", "Error", err.message || "Error al crear grado.");
    }
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionForm.gradeId) {
      showToast("warning", "Seleccione un grado", "Debe asignar la sección a un grado existente.");
      return;
    }
    try {
      await addSection(sectionForm);
      showToast("success", "Sección creada", `Sección ${sectionForm.name} agregada.`);
      setIsSectionModalOpen(false);
    } catch (err: any) {
      showToast("error", "Error", err.message || "Error al crear sección.");
    }
  };

  return (
    <div id="academics-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#1890ff]" />{" "}
            {isTeacher ? "Mis Cursos y Secciones Asignadas" : "Estructura Académica Institucional"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isTeacher
              ? "Consulta de cursos curriculares, horas semanales y secciones asignadas para el periodo lectivo."
              : "Gestión de niveles (Inicial, Primaria, Secundaria), grados, secciones y cursos formativos."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canManageAcademics && activeTab === "courses" && (
            <button
              id="btn-add-course"
              onClick={handleOpenCreateCourse}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Nuevo Curso
            </button>
          )}
          {canManageAcademics && activeTab === "grades_sections" && (
            <>
              <button
                id="btn-add-grade"
                onClick={() => setIsGradeModalOpen(true)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Nuevo Grado
              </button>
              <button
                id="btn-add-section"
                onClick={() => setIsSectionModalOpen(true)}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Nueva Sección
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Cursos Curriculares</span>
            <BookOpen className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{courses.length}</div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            En plan de estudios
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Grados Académicos</span>
            <Layers className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{grades.length}</div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Inicial, Primaria, Secundaria
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Secciones Activas</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{sections.length}</div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Aulas habilitadas 2026
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Capacidad Total</span>
            <Shield className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {sections.reduce((acc, s) => acc + (s.capacity || 0), 0)}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Vacantes máximas
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 pt-1 rounded-t-xl border border-b-0 border-slate-200/80">
        <button
          id="tab-courses"
          onClick={() => setActiveTab("courses")}
          className={`px-4 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === "courses"
              ? "border-[#1890ff] text-[#1890ff]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <BookOpen className="w-4 h-4" /> Cursos y Áreas Curriculares ({courses.length})
        </button>
        <button
          id="tab-grades-sections"
          onClick={() => setActiveTab("grades_sections")}
          className={`px-4 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === "grades_sections"
              ? "border-[#1890ff] text-[#1890ff]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Layers className="w-4 h-4" /> Grados y Secciones ({sections.length} secciones)
        </button>
      </div>

      {/* TAB 1: Courses */}
      {activeTab === "courses" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-300 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs ring-2 ring-white"
                      style={{ backgroundColor: course.color }}
                    />
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">{course.name}</h3>
                      <span className="text-[10px] font-mono text-slate-400">{course.code}</span>
                    </div>
                  </div>
                  <Badge variant="purple" size="sm">
                    {course.level}
                  </Badge>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed mt-2">
                  {course.description || "Sin descripción curricular registrada."}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#1890ff]" />
                    <strong>{course.weeklyHours} hrs</strong> semanales
                  </span>
                </div>
              </div>

              {canManageAcademics && (
                <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenEditCourse(course)}
                    className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                    title="Editar curso"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {canDeleteGlobal && (
                    <button
                      onClick={() => deleteCourse(course.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Eliminar curso"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: Grades & Sections */}
      {activeTab === "grades_sections" && (
        <div className="space-y-6">
          {["Inicial", "Primaria", "Secundaria"].map((level) => {
            const levelGrades = grades.filter((g) => g.level === level).sort((a, b) => a.order - b.order);

            if (levelGrades.length === 0) return null;

            return (
              <div key={level} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-blue-50 text-[#1890ff] text-xs font-bold rounded-lg border border-blue-100 uppercase tracking-wider">
                    Nivel {level}
                  </span>
                  <span className="text-xs text-slate-400">({levelGrades.length} grados configurados)</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {levelGrades.map((grade) => {
                    const gradeSections = sections.filter((s) => s.gradeId === grade.id);

                    return (
                      <div
                        key={grade.id}
                        className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-sm text-slate-900">{grade.name}</h4>
                          <span className="text-[10px] text-slate-400">Orden: {grade.order}</span>
                        </div>

                        <div className="space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Secciones ({gradeSections.length})
                          </span>

                          {gradeSections.length === 0 ? (
                            <p className="text-xs text-slate-400 italic">No hay secciones registradas aún.</p>
                          ) : (
                            <div className="space-y-1.5">
                              {gradeSections.map((sec) => {
                                const tutor = teachers.find((t) => t.id === sec.tutorTeacherId);

                                return (
                                  <div
                                    key={sec.id}
                                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs space-y-1"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-[#1890ff]">
                                        Sección "{sec.name}"
                                      </span>
                                      <span className="text-[11px] text-slate-500">
                                        Capacidad: <strong>{sec.capacity} alumnos</strong>
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500">
                                      Tutor: {tutor ? `${tutor.firstName} ${tutor.lastName}` : "Sin tutor asignado"}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Course Form Modal */}
      <Modal
        id="course-form-modal"
        isOpen={isCourseModalOpen}
        onClose={() => setIsCourseModalOpen(false)}
        title={courseToEdit ? "Editar Curso Curricular" : "Registrar Nuevo Curso"}
        size="md"
      >
        <form onSubmit={handleSaveCourse} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nombre del Curso *</label>
              <input
                type="text"
                value={courseForm.name}
                onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                placeholder="Ej: Razonamiento Matemático"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Código</label>
              <input
                type="text"
                value={courseForm.code}
                onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                placeholder="Ej: MAT-2026"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nivel</label>
              <select
                value={courseForm.level}
                onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                <option value="Inicial">Inicial</option>
                <option value="Primaria">Primaria</option>
                <option value="Secundaria">Secundaria</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Horas Semanales</label>
              <input
                type="number"
                min={1}
                max={15}
                value={courseForm.weeklyHours}
                onChange={(e) => setCourseForm({ ...courseForm, weeklyHours: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Color Distintivo</label>
              <input
                type="color"
                value={courseForm.color}
                onChange={(e) => setCourseForm({ ...courseForm, color: e.target.value })}
                className="w-full h-9 p-1 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Descripción Curricular</label>
            <textarea
              rows={3}
              value={courseForm.description}
              onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
              placeholder="Competencias y alcance pedagógico..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg resize-none focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCourseModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all cursor-pointer"
            >
              {courseToEdit ? "Actualizar Curso" : "Guardar Curso"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Grade Form Modal */}
      <Modal
        id="grade-form-modal"
        isOpen={isGradeModalOpen}
        onClose={() => setIsGradeModalOpen(false)}
        title="Crear Nuevo Grado"
        size="sm"
      >
        <form onSubmit={handleSaveGrade} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nivel Educativo</label>
            <select
              value={gradeForm.level}
              onChange={(e) => setGradeForm({ ...gradeForm, level: e.target.value as any })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="Inicial">Inicial</option>
              <option value="Primaria">Primaria</option>
              <option value="Secundaria">Secundaria</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nombre del Grado</label>
            <input
              type="text"
              value={gradeForm.name}
              onChange={(e) => setGradeForm({ ...gradeForm, name: e.target.value })}
              placeholder="Ej: 1.° Grado, 5.° Año"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Número de Orden</label>
            <input
              type="number"
              min={1}
              value={gradeForm.order}
              onChange={(e) => setGradeForm({ ...gradeForm, order: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsGradeModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all cursor-pointer"
            >
              Crear Grado
            </button>
          </div>
        </form>
      </Modal>

      {/* Section Form Modal */}
      <Modal
        id="section-form-modal"
        isOpen={isSectionModalOpen}
        onClose={() => setIsSectionModalOpen(false)}
        title="Crear Nueva Sección"
        size="sm"
      >
        <form onSubmit={handleSaveSection} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Grado Asociado *</label>
            <select
              value={sectionForm.gradeId}
              onChange={(e) => setSectionForm({ ...sectionForm, gradeId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">-- Seleccionar Grado --</option>
              {grades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.level} - {g.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nombre / Letra</label>
              <input
                type="text"
                value={sectionForm.name}
                onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value.toUpperCase() })}
                placeholder="Ej: A, B, C..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Capacidad Máxima</label>
              <input
                type="number"
                min={5}
                max={50}
                value={sectionForm.capacity}
                onChange={(e) => setSectionForm({ ...sectionForm, capacity: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Docente Tutor</label>
            <select
              value={sectionForm.tutorTeacherId}
              onChange={(e) => setSectionForm({ ...sectionForm, tutorTeacherId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">-- Sin tutor asignado --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.firstName} {t.lastName} ({t.specialty})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsSectionModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all cursor-pointer"
            >
              Crear Sección
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
