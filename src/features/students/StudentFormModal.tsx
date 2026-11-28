import React, { useState, useEffect } from "react";
import { Modal } from "../../components/common/Modal";
import { Student, Guardian, EducationalLevel, Grade, Course } from "../../types";
import { useSchoolDatabase } from "../../lib/db";
import { useToast } from "../../context/ToastContext";
import {
  User,
  Phone,
  Mail,
  MapPin,
  AlertCircle,
  HeartPulse,
  UserPlus,
  GraduationCap,
  BookOpen,
  Layers,
  Check,
  Plus,
  Sparkles,
  Info,
} from "lucide-react";

interface StudentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentToEdit?: Student | null;
}

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  isOpen,
  onClose,
  studentToEdit,
}) => {
  const {
    addStudent,
    updateStudent,
    guardians,
    grades,
    sections,
    courses,
    enrollments,
    enrollStudent,
    addGrade,
    addSection,
    addCourse,
    activeTeacherId,
  } = useSchoolDatabase();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    dni: "",
    firstName: "",
    lastName: "",
    birthDate: "2010-01-01",
    gender: "M" as "M" | "F",
    address: "",
    phone: "",
    email: "",
    status: "Activo" as Student["status"],
    photo: "",
    bloodType: "O+",
    emergencyContact: "",
    notes: "",
  });

  // Academic Assignment State
  const [selectedGradeId, setSelectedGradeId] = useState<string>("");
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

  // Quick Inline Creation Helpers
  const [isQuickAddingGrade, setIsQuickAddingGrade] = useState(false);
  const [quickGradeName, setQuickGradeName] = useState("1.° Primaria");
  const [quickGradeLevel, setQuickGradeLevel] = useState<EducationalLevel>("Primaria");

  const [isQuickAddingCourse, setIsQuickAddingCourse] = useState(false);
  const [quickCourseName, setQuickCourseName] = useState("Matemática");
  const [quickCourseCode, setQuickCourseCode] = useState("MAT-01");

  // Guardian State
  const [selectedGuardianId, setSelectedGuardianId] = useState<string>("");
  const [isCreatingNewGuardian, setIsCreatingNewGuardian] = useState<boolean>(false);
  const [newGuardianData, setNewGuardianData] = useState({
    dni: "",
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    address: "",
    relationship: "Madre" as Guardian["relationship"],
    occupation: "",
    status: "Activo" as const,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync initial state when modal opens or studentToEdit changes
  useEffect(() => {
    if (studentToEdit) {
      setFormData({
        dni: studentToEdit.dni,
        firstName: studentToEdit.firstName,
        lastName: studentToEdit.lastName,
        birthDate: studentToEdit.birthDate || "2010-01-01",
        gender: studentToEdit.gender,
        address: studentToEdit.address,
        phone: studentToEdit.phone || "",
        email: studentToEdit.email || "",
        status: studentToEdit.status,
        photo: studentToEdit.photo || "",
        bloodType: studentToEdit.bloodType || "O+",
        emergencyContact: studentToEdit.emergencyContact || "",
        notes: studentToEdit.notes || "",
      });

      // Find existing enrollment
      const enr = enrollments.find(
        (e) => e.studentId === studentToEdit.id && e.status === "Matriculado"
      );
      if (enr) {
        setSelectedGradeId(enr.gradeId);
        setSelectedSectionId(enr.sectionId);
      } else if (grades.length > 0) {
        setSelectedGradeId(grades[0].id);
      }
    } else {
      setFormData({
        dni: "",
        firstName: "",
        lastName: "",
        birthDate: "2010-01-01",
        gender: "M",
        address: "",
        phone: "",
        email: "",
        status: "Activo",
        photo: "",
        bloodType: "O+",
        emergencyContact: "",
        notes: "",
      });
      setSelectedGuardianId("");
      setIsCreatingNewGuardian(false);

      // Default Grade & Section
      if (grades.length > 0 && !selectedGradeId) {
        setSelectedGradeId(grades[0].id);
      }
      // Default select all available courses
      if (courses.length > 0 && selectedCourseIds.length === 0) {
        setSelectedCourseIds(courses.map((c) => c.id));
      }
    }
    setErrors({});
  }, [studentToEdit, isOpen, grades, courses]);

  // Keep section in sync when selectedGradeId changes
  useEffect(() => {
    if (selectedGradeId) {
      const gradeSections = sections.filter((s) => s.gradeId === selectedGradeId);
      if (gradeSections.length > 0) {
        if (!selectedSectionId || !gradeSections.some((s) => s.id === selectedSectionId)) {
          setSelectedSectionId(gradeSections[0].id);
        }
      } else {
        setSelectedSectionId("");
      }
    }
  }, [selectedGradeId, sections]);

  // Auto select all courses if none selected yet and courses exist
  useEffect(() => {
    if (courses.length > 0 && selectedCourseIds.length === 0 && !studentToEdit) {
      setSelectedCourseIds(courses.map((c) => c.id));
    }
  }, [courses]);

  const toggleCourseSelection = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleSelectAllCourses = () => {
    if (selectedCourseIds.length === courses.length) {
      setSelectedCourseIds([]);
    } else {
      setSelectedCourseIds(courses.map((c) => c.id));
    }
  };

  // Quick creation of Grade
  const handleQuickCreateGrade = async () => {
    if (!quickGradeName.trim()) return;
    try {
      const newGrade = await addGrade({
        name: quickGradeName.trim(),
        level: quickGradeLevel,
        order: grades.length + 1,
      });
      // Also auto create section "A"
      const newSec = await addSection({
        gradeId: newGrade.id,
        name: "A",
        capacity: 35,
        academicPeriodId: "period-2026",
      });
      setSelectedGradeId(newGrade.id);
      setSelectedSectionId(newSec.id);
      setIsQuickAddingGrade(false);
      showToast("success", "Grado Creado", `Se ha creado "${newGrade.name}" con la Sección A.`);
    } catch (err: any) {
      showToast("error", "Error", err.message || "No se pudo crear el grado.");
    }
  };

  // Quick creation of Course
  const handleQuickCreateCourse = async () => {
    if (!quickCourseName.trim()) return;
    try {
      const newCourse = await addCourse({
        name: quickCourseName.trim(),
        code: quickCourseCode.trim() || `CUR-${Date.now().toString().slice(-4)}`,
        level: quickGradeLevel,
        weeklyHours: 4,
        color: "blue",
        description: `Curso de ${quickCourseName.trim()}`,
      });
      setSelectedCourseIds((prev) => [...prev, newCourse.id]);
      setIsQuickAddingCourse(false);
      showToast("success", "Curso Creado", `Se ha registrado el curso "${newCourse.name}".`);
    } catch (err: any) {
      showToast("error", "Error", err.message || "No se pudo crear el curso.");
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.dni || formData.dni.length < 8) {
      newErrors.dni = "El DNI debe tener 8 dígitos numéricos válidos.";
    }
    if (!formData.firstName.trim()) {
      newErrors.firstName = "Ingrese los nombres del alumno.";
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = "Ingrese los apellidos del alumno.";
    }
    if (!formData.address.trim()) {
      newErrors.address = "La dirección de residencia es obligatoria.";
    }

    if (!studentToEdit && !selectedGradeId && grades.length > 0) {
      newErrors.grade = "Seleccione el grado académico del alumno.";
    }

    if (isCreatingNewGuardian) {
      if (!newGuardianData.dni || newGuardianData.dni.length < 8) {
        newErrors.guardianDni = "DNI del tutor inválido (8 dígitos).";
      }
      if (!newGuardianData.firstName.trim() || !newGuardianData.lastName.trim()) {
        newErrors.guardianName = "Nombre completo del tutor requerido.";
      }
      if (!newGuardianData.phone.trim()) {
        newErrors.guardianPhone = "Teléfono de contacto del tutor obligatorio.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      if (studentToEdit) {
        // Update basic student data
        await updateStudent(studentToEdit.id, formData);

        // If grade was selected, check if enrollment exists or create/update
        if (selectedGradeId) {
          const currentEnr = enrollments.find(
            (en) => en.studentId === studentToEdit.id && en.status === "Matriculado"
          );
          if (currentEnr) {
            // Note: Enrollment is active; if grade/section changed, we enroll or reassign
            if (currentEnr.gradeId !== selectedGradeId || currentEnr.sectionId !== selectedSectionId) {
              await enrollStudent({
                studentId: studentToEdit.id,
                academicPeriodId: currentEnr.academicPeriodId || "period-2026",
                gradeId: selectedGradeId,
                sectionId: selectedSectionId || undefined,
                remarks: `Reasignación a ${grades.find((g) => g.id === selectedGradeId)?.name || "Grado"}`,
              });
            }
          } else {
            await enrollStudent({
              studentId: studentToEdit.id,
              academicPeriodId: "period-2026",
              gradeId: selectedGradeId,
              sectionId: selectedSectionId || undefined,
              remarks: "Matrícula asignada en edición de expediente",
            });
          }
        }

        showToast("success", "Alumno actualizado", "Los datos y asignación académica fueron guardados exitosamente.");
      } else {
        // Register new student with automatic academic enrollment & course linking
        await addStudent(
          formData,
          {
            guardianId: selectedGuardianId || undefined,
            isNew: isCreatingNewGuardian,
            guardian: isCreatingNewGuardian ? newGuardianData : undefined,
            isPrimary: true,
          },
          activeTeacherId || undefined,
          {
            gradeId: selectedGradeId || undefined,
            sectionId: selectedSectionId || undefined,
            courseIds: selectedCourseIds,
            academicPeriodId: "period-2026",
          }
        );

        showToast(
          "success",
          "Alumno registrado y asignado",
          "El alumno ha sido registrado y agregado automáticamente al grado, sección y cursos seleccionados."
        );
      }
      onClose();
    } catch (err: any) {
      showToast("error", "Error al procesar", err.message || "Ocurrió un error inesperado.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentGradeSections = sections.filter((s) => s.gradeId === selectedGradeId);

  return (
    <Modal
      id="student-form-modal"
      isOpen={isOpen}
      onClose={onClose}
      title={studentToEdit ? "Editar Información del Alumno" : "Registrar Nuevo Alumno"}
      subtitle="Complete los datos personales y elija el Grado y Curso(s) para integrarlo automáticamente."
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ========================================================= */}
        {/* SECTION 1: ASIGNACIÓN ACADÉMICA (GRADO, SECCIÓN Y CURSOS) */}
        {/* ========================================================= */}
        <div className="p-4 rounded-2xl bg-linear-to-br from-blue-50/80 to-indigo-50/50 dark:from-blue-950/30 dark:to-indigo-950/20 border border-blue-200/80 dark:border-blue-800/60 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900 dark:text-blue-200">
                  Asignación Académica y Grupos
                </h3>
                <p className="text-[11px] text-blue-700/80 dark:text-blue-300/80">
                  El alumno se agregará automáticamente al Grado, Sección y Cursos elegidos.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-100/80 dark:bg-blue-900/50 px-2.5 py-1 rounded-lg">
              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> Auto-Matrícula
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            {/* Grado Dropdown / Quick Create */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Grado Escolar *
                </label>
                {!isQuickAddingGrade && (
                  <button
                    type="button"
                    onClick={() => setIsQuickAddingGrade(true)}
                    className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-semibold flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" /> Crear nuevo grado
                  </button>
                )}
              </div>

              {isQuickAddingGrade ? (
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-blue-300 dark:border-blue-700 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500">Nombre de Grado</label>
                      <input
                        type="text"
                        value={quickGradeName}
                        onChange={(e) => setQuickGradeName(e.target.value)}
                        placeholder="Ej: 1.° Primaria"
                        className="w-full px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500">Nivel</label>
                      <select
                        value={quickGradeLevel}
                        onChange={(e) => setQuickGradeLevel(e.target.value as EducationalLevel)}
                        className="w-full px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                      >
                        <option value="Primaria">Primaria</option>
                        <option value="Secundaria">Secundaria</option>
                        <option value="Inicial">Inicial</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsQuickAddingGrade(false)}
                      className="px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleQuickCreateGrade}
                      className="px-2.5 py-1 text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                    >
                      Guardar Grado
                    </button>
                  </div>
                </div>
              ) : grades.length === 0 ? (
                <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-amber-300 dark:border-amber-700/60 text-center space-y-2">
                  <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">
                    No tienes grados registrados todavía.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsQuickAddingGrade(true)}
                    className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Crear Grado Inicial Rápido
                  </button>
                </div>
              ) : (
                <select
                  id="stu-select-grade"
                  value={selectedGradeId}
                  onChange={(e) => setSelectedGradeId(e.target.value)}
                  className={`w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 font-medium ${
                    errors.grade ? "border-rose-500" : "border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <option value="">-- Seleccionar Grado --</option>
                  {grades.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.level} • {g.name}
                    </option>
                  ))}
                </select>
              )}
              {errors.grade && <p className="text-[11px] text-rose-500 mt-1">{errors.grade}</p>}
            </div>

            {/* Sección Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Sección
              </label>
              {currentGradeSections.length === 0 ? (
                <div className="w-full px-3 py-2 text-xs bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 italic flex items-center justify-between">
                  <span>Sección "A" (Se creará automáticamente)</span>
                  <span className="text-[10px] font-bold uppercase text-blue-600 bg-blue-50 dark:bg-blue-900/40 px-1.5 py-0.5 rounded">
                    Auto A
                  </span>
                </div>
              ) : (
                <select
                  id="stu-select-section"
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 font-medium"
                >
                  {currentGradeSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      Sección "{s.name}" (Capacidad: {s.capacity} alumnos)
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Cursos / Materias Selector */}
          <div className="pt-2 border-t border-blue-200/60 dark:border-blue-800/40">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Cursos / Materias a Asignar *
              </label>
              <div className="flex items-center gap-3">
                {courses.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAllCourses}
                    className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                  >
                    {selectedCourseIds.length === courses.length ? "Deseleccionar todos" : "Seleccionar todos"}
                  </button>
                )}
                {!isQuickAddingCourse && (
                  <button
                    type="button"
                    onClick={() => setIsQuickAddingCourse(true)}
                    className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" /> Nuevo Curso
                  </button>
                )}
              </div>
            </div>

            {isQuickAddingCourse ? (
              <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-indigo-300 dark:border-indigo-700 space-y-2 mb-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">Nombre del Curso</label>
                    <input
                      type="text"
                      value={quickCourseName}
                      onChange={(e) => setQuickCourseName(e.target.value)}
                      placeholder="Ej: Matemática"
                      className="w-full px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500">Código</label>
                    <input
                      type="text"
                      value={quickCourseCode}
                      onChange={(e) => setQuickCourseCode(e.target.value)}
                      placeholder="Ej: MAT-01"
                      className="w-full px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsQuickAddingCourse(false)}
                    className="px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickCreateCourse}
                    className="px-2.5 py-1 text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                  >
                    Guardar Curso
                  </button>
                </div>
              </div>
            ) : courses.length === 0 ? (
              <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-indigo-200 dark:border-indigo-800 text-center space-y-2">
                <p className="text-xs text-indigo-900 dark:text-indigo-300 font-medium">
                  No tienes cursos registrados aún.
                </p>
                <button
                  type="button"
                  onClick={() => setIsQuickAddingCourse(true)}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Primer Curso
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {courses.map((course) => {
                  const isSelected = selectedCourseIds.includes(course.id);
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => toggleCourseSelection(course.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                        isSelected
                          ? "bg-blue-600 text-white border-blue-600 shadow-xs shadow-blue-500/20"
                          : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                      }`}
                    >
                      <div className="truncate pr-1">
                        <p className="text-xs font-bold truncate">{course.name}</p>
                        <span
                          className={`text-[10px] block truncate ${
                            isSelected ? "text-blue-100" : "text-slate-400"
                          }`}
                        >
                          {course.code || "Curso"} • {course.level || "General"}
                        </span>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? "bg-white text-blue-600"
                            : "border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800"
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Live Auto-assignment Summary */}
            <div className="mt-3 p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-blue-100 dark:border-blue-900/40 flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-300">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <span>
                  Al registrar al alumno, aparecerá al instante en las listas de{" "}
                  <strong className="text-blue-700 dark:text-blue-400">Asistencias</strong>,{" "}
                  <strong className="text-blue-700 dark:text-blue-400">Calificaciones (Notas)</strong> y{" "}
                  <strong className="text-blue-700 dark:text-blue-400">Matrículas</strong> del grado y cursos
                  seleccionados ({selectedCourseIds.length} curso(s) seleccionado(s)).
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* SECTION 2: DATOS PERSONALES DEL ESTUDIANTE */}
        {/* ========================================================= */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <User className="w-4 h-4 text-blue-600" /> Datos Personales del Estudiante
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                DNI / Documento *
              </label>
              <input
                id="stu-input-dni"
                type="text"
                maxLength={8}
                value={formData.dni}
                onChange={(e) => setFormData({ ...formData, dni: e.target.value.replace(/\D/g, "") })}
                placeholder="Ej: 74892011"
                className={`w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 ${
                  errors.dni ? "border-rose-500" : "border-slate-200 dark:border-slate-700"
                }`}
              />
              {errors.dni && <p className="text-[11px] text-rose-500 mt-1">{errors.dni}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nombres *
              </label>
              <input
                id="stu-input-firstname"
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Ej: Carlos Eduardo"
                className={`w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 ${
                  errors.firstName ? "border-rose-500" : "border-slate-200 dark:border-slate-700"
                }`}
              />
              {errors.firstName && <p className="text-[11px] text-rose-500 mt-1">{errors.firstName}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Apellidos *
              </label>
              <input
                id="stu-input-lastname"
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Ej: Rodríguez Gómez"
                className={`w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 ${
                  errors.lastName ? "border-rose-500" : "border-slate-200 dark:border-slate-700"
                }`}
              />
              {errors.lastName && <p className="text-[11px] text-rose-500 mt-1">{errors.lastName}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Fecha de Nacimiento *
              </label>
              <input
                id="stu-input-birthdate"
                type="date"
                value={formData.birthDate}
                onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Sexo *
              </label>
              <select
                id="stu-input-gender"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value as "M" | "F" })}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="M">Masculino (M)</option>
                <option value="F">Femenino (F)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Grupo Sanguíneo
              </label>
              <select
                id="stu-input-blood"
                value={formData.bloodType}
                onChange={(e) => setFormData({ ...formData, bloodType: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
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
          </div>
        </div>

        {/* ========================================================= */}
        {/* SECTION 3: CONTACTO Y DIRECCIÓN */}
        {/* ========================================================= */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-600" /> Contacto y Residencia
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Dirección Completa *
              </label>
              <input
                id="stu-input-address"
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Ej: Jr. Los Álamos 340, San Isidro, Lima"
                className={`w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 ${
                  errors.address ? "border-rose-500" : "border-slate-200 dark:border-slate-700"
                }`}
              />
              {errors.address && <p className="text-[11px] text-rose-500 mt-1">{errors.address}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Teléfono de Contacto
              </label>
              <input
                id="stu-input-phone"
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Ej: 987-654-123"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Contacto de Emergencia / Alergias
              </label>
              <input
                id="stu-input-emergency"
                type="text"
                value={formData.emergencyContact}
                onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                placeholder="Ej: María Gómez (Madre) - 987-654-123. Alérgico al polvo."
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Estado del Alumno
              </label>
              <select
                id="stu-input-status"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as Student["status"] })}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="Activo">Activo</option>
                <option value="Trasladado">Trasladado</option>
                <option value="Retirado">Retirado</option>
                <option value="Egresado">Egresado</option>
              </select>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* SECTION 4: PADRE / TUTOR (APODERADO) */}
        {/* ========================================================= */}
        {!studentToEdit && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-indigo-600" /> Asociación de Padre / Tutor
              </h3>
              <div className="flex items-center gap-2 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="guardianOption"
                    checked={!isCreatingNewGuardian}
                    onChange={() => setIsCreatingNewGuardian(false)}
                    className="text-blue-600"
                  />
                  <span>Seleccionar existente</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer ml-3">
                  <input
                    type="radio"
                    name="guardianOption"
                    checked={isCreatingNewGuardian}
                    onChange={() => setIsCreatingNewGuardian(true)}
                    className="text-blue-600"
                  />
                  <span>Crear nuevo tutor</span>
                </label>
              </div>
            </div>

            {!isCreatingNewGuardian ? (
              <div>
                <select
                  id="stu-select-existing-guardian"
                  value={selectedGuardianId}
                  onChange={(e) => setSelectedGuardianId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="">-- Sin apoderado inicial (se puede asociar luego) --</option>
                  {guardians.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.firstName} {g.lastName} (DNI: {g.dni} - {g.relationship})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    DNI Tutor *
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={newGuardianData.dni}
                    onChange={(e) =>
                      setNewGuardianData({ ...newGuardianData, dni: e.target.value.replace(/\D/g, "") })
                    }
                    placeholder="DNI 8 dígitos"
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Nombres *
                  </label>
                  <input
                    type="text"
                    value={newGuardianData.firstName}
                    onChange={(e) => setNewGuardianData({ ...newGuardianData, firstName: e.target.value })}
                    placeholder="Nombres del tutor"
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Apellidos *
                  </label>
                  <input
                    type="text"
                    value={newGuardianData.lastName}
                    onChange={(e) => setNewGuardianData({ ...newGuardianData, lastName: e.target.value })}
                    placeholder="Apellidos del tutor"
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Parentesco
                  </label>
                  <select
                    value={newGuardianData.relationship}
                    onChange={(e) =>
                      setNewGuardianData({
                        ...newGuardianData,
                        relationship: e.target.value as Guardian["relationship"],
                      })
                    }
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="Madre">Madre</option>
                    <option value="Padre">Padre</option>
                    <option value="Tutor Legal">Tutor Legal</option>
                    <option value="Apoderado">Apoderado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Teléfono *
                  </label>
                  <input
                    type="text"
                    value={newGuardianData.phone}
                    onChange={(e) => setNewGuardianData({ ...newGuardianData, phone: e.target.value })}
                    placeholder="987-654-321"
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Correo
                  </label>
                  <input
                    type="email"
                    value={newGuardianData.email}
                    onChange={(e) => setNewGuardianData({ ...newGuardianData, email: e.target.value })}
                    placeholder="correo@ejemplo.com"
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            id="btn-cancel-student-modal"
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Cancelar
          </button>
          <button
            id="btn-submit-student-modal"
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-600/20 transition-all flex items-center gap-2"
          >
            {isSubmitting
              ? "Guardando..."
              : studentToEdit
              ? "Actualizar Alumno y Asignación"
              : "Registrar Alumno y Asignar a Grupos"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
