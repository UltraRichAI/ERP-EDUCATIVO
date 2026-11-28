import React, { useState } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { Teacher, TeacherAssignment } from "../../types";
import { Modal } from "../../components/common/Modal";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { Badge } from "../../components/common/Badge";
import { UserAvatar } from "../../components/common/UserAvatar";
import { useToast } from "../../context/ToastContext";
import {
  GraduationCap,
  Search,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  BookOpen,
  Calendar,
  Layers,
  Award,
} from "lucide-react";

export const TeachersView: React.FC = () => {
  const {
    teachers,
    courses,
    sections,
    grades,
    teacherAssignments,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    assignTeacherCourse,
  } = useSchoolDatabase();
  const { canManageAcademics } = useAuth();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState("");

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [teacherToEdit, setTeacherToEdit] = useState<Teacher | null>(null);

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedTeacherForAssign, setSelectedTeacherForAssign] = useState<Teacher | null>(null);
  const [assignData, setAssignData] = useState({
    courseId: "",
    sectionId: "",
  });

  const [teacherToDelete, setTeacherToDelete] = useState<Teacher | null>(null);

  const [formData, setFormData] = useState({
    dni: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    specialty: "Matemática y Física",
    status: "Activo" as Teacher["status"],
    hireDate: "2020-03-01",
    photo: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredTeachers = teachers.filter((t) => {
    const q = searchTerm.toLowerCase();
    const matchQ =
      !q ||
      t.firstName.toLowerCase().includes(q) ||
      t.lastName.toLowerCase().includes(q) ||
      t.dni.includes(q) ||
      t.code.toLowerCase().includes(q) ||
      t.specialty.toLowerCase().includes(q);

    const matchSpec = !selectedSpecialty || t.specialty === selectedSpecialty;
    return matchQ && matchSpec;
  });

  const handleOpenCreate = () => {
    setTeacherToEdit(null);
    setFormData({
      dni: "",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      specialty: "Matemática y Física",
      status: "Activo",
      hireDate: "2022-03-01",
      photo: "",
    });
    setErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (t: Teacher) => {
    setTeacherToEdit(t);
    setFormData({
      dni: t.dni,
      firstName: t.firstName,
      lastName: t.lastName,
      email: t.email,
      phone: t.phone,
      specialty: t.specialty,
      status: t.status,
      hireDate: t.hireDate,
      photo: t.photo || "",
    });
    setErrors({});
    setIsFormModalOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!formData.dni || formData.dni.length < 8) newErrors.dni = "DNI de 8 dígitos requerido.";
    if (!formData.firstName.trim()) newErrors.firstName = "Nombres requeridos.";
    if (!formData.lastName.trim()) newErrors.lastName = "Apellidos requeridos.";
    if (!formData.email.trim()) newErrors.email = "Correo institucional requerido.";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      if (teacherToEdit) {
        await updateTeacher(teacherToEdit.id, formData);
        showToast("success", "Docente actualizado", "Datos guardados correctamente.");
      } else {
        await addTeacher(formData);
        showToast("success", "Docente registrado", "Docente incorporado a la plana institucional.");
      }
      setIsFormModalOpen(false);
    } catch (err: any) {
      showToast("error", "Error", err.message || "No se pudo guardar.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssignCourse = async () => {
    if (!selectedTeacherForAssign || !assignData.courseId || !assignData.sectionId) {
      showToast("warning", "Campos requeridos", "Seleccione el curso y la sección a asignar.");
      return;
    }
    try {
      await assignTeacherCourse(
        selectedTeacherForAssign.id,
        assignData.courseId,
        assignData.sectionId,
        "period-2026"
      );
      showToast("success", "Carga académica asignada", "El docente fue asignado al curso y sección con éxito.");
      setIsAssignModalOpen(false);
      setAssignData({ courseId: "", sectionId: "" });
    } catch (err: any) {
      showToast("error", "Error", err.message || "No se pudo asignar.");
    }
  };

  const handleDeleteTeacher = async () => {
    if (!teacherToDelete) return;
    try {
      await deleteTeacher(teacherToDelete.id);
      showToast("success", "Docente eliminado", "Se ha retirado al docente del registro.");
      setTeacherToDelete(null);
    } catch (err: any) {
      showToast("error", "Error", err.message || "No se pudo eliminar.");
    }
  };

  return (
    <div id="teachers-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#1890ff]" /> Plana Docente y Asignaciones
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Registro de profesores, especialidades académicas y asignación de cursos/aulas.
          </p>
        </div>

        {canManageAcademics && (
          <button
            id="btn-add-teacher"
            onClick={handleOpenCreate}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Nuevo Docente
          </button>
        )}
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Total Docentes</span>
            <GraduationCap className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{teachers.length}</div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Plana institucional
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Docentes Activos</span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {teachers.filter((t) => t.status === "Activo").length}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Con carga habilitada
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Cursos Asignados</span>
            <BookOpen className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{teacherAssignments.length}</div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Horas lectivas cubiertas
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Especialidades</span>
            <Layers className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {new Set(teachers.map((t) => t.specialty)).size}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Áreas pedagógicas
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            id="search-teachers-input"
            type="text"
            placeholder="Buscar por nombre, DNI, código o especialidad..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
          />
        </div>
      </div>

      {/* Teachers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTeachers.length === 0 ? (
          <div className="col-span-full py-16 px-6 text-center flex flex-col items-center justify-center space-y-3 bg-white rounded-xl border border-slate-200/80">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-[#1890ff]">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="max-w-md space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                No hay docentes registrados
              </h3>
              <p className="text-xs text-slate-500">
                {teachers.length === 0
                  ? "La plana docente está vacía. Registre a los profesores de la institución para asignarles cursos y secciones."
                  : "No se encontraron docentes con el término de búsqueda."}
              </p>
            </div>
            {canManageAcademics && teachers.length === 0 && (
              <button
                onClick={handleOpenCreate}
                className="mt-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Registrar Primer Docente
              </button>
            )}
          </div>
        ) : (
          filteredTeachers.map((teacher) => {
            const assignments = teacherAssignments.filter((a) => a.teacherId === teacher.id);

            return (
              <div
                key={teacher.id}
                className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-300 transition-colors"
              >
                <div>
                  <div className="flex items-start gap-3 mb-3">
                    <UserAvatar
                      firstName={teacher.firstName}
                      lastName={teacher.lastName}
                      size="lg"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-[#1890ff]">
                          {teacher.code}
                        </span>
                        <Badge status={teacher.status} size="sm" />
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 mt-0.5 truncate">
                        {teacher.firstName} {teacher.lastName}
                      </h3>
                      <p className="text-xs font-medium text-slate-500 truncate">{teacher.specialty}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" /> {teacher.email}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" /> {teacher.phone}
                    </p>
                    <p className="flex items-center gap-2 text-slate-400 text-[11px]">
                      <Calendar className="w-3.5 h-3.5" /> F. Ingreso: {teacher.hireDate}
                    </p>
                  </div>

                  {/* Assigned Courses / Classes */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-2">
                      <BookOpen className="w-3 h-3 text-[#1890ff]" /> Cursos y Secciones Asignadas ({assignments.length})
                    </span>

                    {assignments.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">Sin carga académica asignada.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {assignments.map((asg) => {
                          const course = courses.find((c) => c.id === asg.courseId);
                          const section = sections.find((s) => s.id === asg.sectionId);
                          const grade = section ? grades.find((g) => g.id === section.gradeId) : undefined;

                          return (
                            <div
                              key={asg.id}
                              className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                            >
                              <span className="font-semibold text-slate-800 truncate max-w-[150px]">
                                {course?.name}
                              </span>
                              <span className="text-[11px] font-semibold text-[#1890ff]">
                                {grade?.name} "{section?.name}"
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  {canManageAcademics && (
                    <>
                      <button
                        id={`assign-class-${teacher.id}`}
                        onClick={() => {
                          setSelectedTeacherForAssign(teacher);
                          setIsAssignModalOpen(true);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" /> Asignar Curso
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          id={`edit-teacher-${teacher.id}`}
                          onClick={() => handleOpenEdit(teacher)}
                          className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                          title="Editar docente"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          id={`delete-teacher-${teacher.id}`}
                          onClick={() => setTeacherToDelete(teacher)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Dar de baja"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Form Modal */}
      <Modal
        id="teacher-form-modal"
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={teacherToEdit ? "Editar Docente" : "Registrar Nuevo Docente"}
        size="md"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">DNI *</label>
              <input
                type="text"
                maxLength={8}
                value={formData.dni}
                onChange={(e) => setFormData({ ...formData, dni: e.target.value.replace(/\D/g, "") })}
                placeholder="DNI 8 dígitos"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
              {errors.dni && <p className="text-rose-500 text-[10px] mt-0.5">{errors.dni}</p>}
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Especialidad *</label>
              <input
                type="text"
                value={formData.specialty}
                onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                placeholder="Ej: Matemática, Comunicación..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nombres *</label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Nombres"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Apellidos *</label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Apellidos"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Correo Institucional *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="docente@mariscalcastilla.edu.pe"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Teléfono</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="987-123-456"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fecha de Ingreso</label>
              <input
                type="date"
                value={formData.hireDate}
                onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Estado</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
                <option value="Licencia">Licencia</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsFormModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all cursor-pointer"
            >
              {isSubmitting ? "Guardando..." : teacherToEdit ? "Actualizar" : "Guardar Docente"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Course Modal */}
      <Modal
        id="assign-course-modal"
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title="Asignar Carga Académica"
        subtitle={`Docente: ${selectedTeacherForAssign?.firstName} ${selectedTeacherForAssign?.lastName}`}
        size="sm"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Curso / Área</label>
            <select
              value={assignData.courseId}
              onChange={(e) => setAssignData({ ...assignData, courseId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">-- Seleccionar curso --</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.weeklyHours} hrs/sem)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Grado y Sección</label>
            <select
              value={assignData.sectionId}
              onChange={(e) => setAssignData({ ...assignData, sectionId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">-- Seleccionar sección --</option>
              {sections.map((sec) => {
                const gr = grades.find((g) => g.id === sec.gradeId);
                return (
                  <option key={sec.id} value={sec.id}>
                    {gr?.name} Sección "{sec.name}" (Capacidad: {sec.capacity})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAssignModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleAssignCourse}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all cursor-pointer"
            >
              Confirmar Asignación
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!teacherToDelete}
        onClose={() => setTeacherToDelete(null)}
        onConfirm={handleDeleteTeacher}
        title="Dar de baja a docente"
        message={`¿Confirma que desea retirar a ${teacherToDelete?.firstName} ${teacherToDelete?.lastName}?`}
        confirmText="Sí, dar de baja"
      />
    </div>
  );
};
