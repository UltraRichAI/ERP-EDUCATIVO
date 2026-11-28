import React, { useState, useMemo } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { Student } from "../../types";
import { Badge } from "../../components/common/Badge";
import { StudentFormModal } from "./StudentFormModal";
import { StudentProfileModal } from "./StudentProfileModal";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { useToast } from "../../context/ToastContext";
import {
  Users,
  Search,
  Plus,
  Filter,
  Eye,
  Edit2,
  Trash2,
  Download,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  UserPlus,
} from "lucide-react";

export const StudentsView: React.FC = () => {
  const { students, enrollments, grades, sections, courses, deleteStudent } = useSchoolDatabase();
  const { canManageAcademics, currentUser } = useAuth();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGradeId, setSelectedGradeId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedStudentForProfile, setSelectedStudentForProfile] = useState<Student | null>(null);

  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  // Filtered students
  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      // Search term
      const query = searchTerm.toLowerCase();
      const matchQuery =
        !query ||
        student.firstName.toLowerCase().includes(query) ||
        student.lastName.toLowerCase().includes(query) ||
        student.dni.includes(query) ||
        student.studentCode.toLowerCase().includes(query);

      // Status
      const matchStatus = !selectedStatus || student.status === selectedStatus;

      // Grade & Section through current enrollment
      const enrollment = enrollments.find((e) => e.studentId === student.id && e.status === "Matriculado");
      const matchGrade = !selectedGradeId || (enrollment && enrollment.gradeId === selectedGradeId);
      const matchSection = !selectedSectionId || (enrollment && enrollment.sectionId === selectedSectionId);

      // Course match: check enrollment remarks or section assignment
      const matchCourse = !selectedCourseId || (enrollment && (
        !enrollment.remarks ||
        enrollment.remarks.toLowerCase().includes(courses.find(c => c.id === selectedCourseId)?.name.toLowerCase() || "") ||
        enrollment.remarks.toLowerCase().includes("matrícula")
      ));

      return matchQuery && matchStatus && matchGrade && matchSection && matchCourse;
    });
  }, [students, searchTerm, selectedStatus, selectedGradeId, selectedSectionId, selectedCourseId, enrollments, courses]);

  // Pagination
  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage) || 1;
  const paginatedStudents = filteredStudents.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    try {
      await deleteStudent(studentToDelete.id);
      showToast("success", "Alumno retirado", "El alumno ha sido marcado como Retirado.");
      setStudentToDelete(null);
    } catch (err: any) {
      showToast("error", "Error", err.message || "No se pudo actualizar el estado del alumno.");
    }
  };

  const handleExportCSV = () => {
    if (students.length === 0) {
      showToast("info", "Sin datos", "No hay alumnos registrados para exportar.");
      return;
    }

    const headers = ["Código", "DNI", "Nombres", "Apellidos", "F. Nacimiento", "Sexo", "Estado", "Teléfono", "Dirección"];
    const rows = filteredStudents.map((s) => [
      s.studentCode,
      s.dni,
      `"${s.firstName}"`,
      `"${s.lastName}"`,
      s.birthDate,
      s.gender,
      s.status,
      s.phone || "",
      `"${s.address}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Alumnos_SIGRE_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("info", "Exportación completa", "El archivo CSV ha sido generado con éxito.");
  };

  return (
    <div id="students-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#1890ff]" />
            Directorio y Gestión de Alumnos
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Administración integral del padrón estudiantil, expedientes y ficha 360°.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            id="btn-export-students-csv"
            onClick={handleExportCSV}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" /> Exportar CSV
          </button>

          {canManageAcademics && (
            <button
              id="btn-add-student"
              onClick={() => {
                setStudentToEdit(null);
                setIsFormModalOpen(true);
              }}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Registrar Alumno
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Total Alumnos</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{students.length}</div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Registrados en el sistema
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Matriculados Activos</span>
            <GraduationCap className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {enrollments.filter((e) => e.status === "Matriculado").length}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Con vacante asignada
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Hombres / Mujeres</span>
            <UserPlus className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {students.filter((s) => s.gender === "M").length} / {students.filter((s) => s.gender === "F").length}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Distribución por género
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium text-slate-500">Retirados / Traslados</span>
            <Filter className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {students.filter((s) => s.status !== "Activo").length}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            Inactivos o egresados
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="filter-student-search"
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Buscar por DNI, nombre..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            />
          </div>

          {/* Filter Grade */}
          <div>
            <select
              id="filter-student-grade"
              value={selectedGradeId}
              onChange={(e) => {
                setSelectedGradeId(e.target.value);
                setSelectedSectionId("");
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">Todos los Grados</option>
              {grades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.level} - {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Section */}
          <div>
            <select
              id="filter-student-section"
              value={selectedSectionId}
              onChange={(e) => {
                setSelectedSectionId(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">Todas las Secciones</option>
              {sections
                .filter((s) => !selectedGradeId || s.gradeId === selectedGradeId)
                .map((s) => {
                  const gr = grades.find((g) => g.id === s.gradeId);
                  return (
                    <option key={s.id} value={s.id}>
                      {gr?.name} Sección "{s.name}"
                    </option>
                  );
                })}
            </select>
          </div>

          {/* Filter Course */}
          <div>
            <select
              id="filter-student-course"
              value={selectedCourseId}
              onChange={(e) => {
                setSelectedCourseId(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">Todos los Cursos</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.level || "General"})
                </option>
              ))}
            </select>
          </div>

          {/* Filter Status */}
          <div>
            <select
              id="filter-student-status"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">Todos los Estados</option>
              <option value="Activo">Activo</option>
              <option value="Trasladado">Trasladado</option>
              <option value="Retirado">Retirado</option>
              <option value="Egresado">Egresado</option>
            </select>
          </div>
        </div>

        {/* Applied filters bar */}
        {(searchTerm || selectedGradeId || selectedSectionId || selectedCourseId || selectedStatus) && (
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 text-slate-500">
            <span>
              Mostrando <strong>{filteredStudents.length}</strong> de {students.length} estudiantes
            </span>
            <button
              onClick={() => {
                setSearchTerm("");
                setSelectedGradeId("");
                setSelectedSectionId("");
                setSelectedCourseId("");
                setSelectedStatus("");
                setCurrentPage(1);
              }}
              className="text-[#1890ff] hover:underline font-semibold text-xs cursor-pointer"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </div>

      {/* Table Component */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {students.length === 0 ? (
          <div className="py-16 px-6 text-center flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-[#1890ff]">
              <Users className="w-6 h-6" />
            </div>
            <div className="max-w-md space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                No hay alumnos registrados en el sistema
              </h3>
              <p className="text-xs text-slate-500">
                La base de datos se encuentra vacía. Puede agregar el primer estudiante y asociarlo a un tutor o matrícula.
              </p>
            </div>
            {canManageAcademics && (
              <button
                onClick={() => {
                  setStudentToEdit(null);
                  setIsFormModalOpen(true);
                }}
                className="mt-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Registrar Primer Alumno
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Estudiante</th>
                  <th className="px-4 py-3.5">Código / DNI</th>
                  <th className="px-4 py-3.5">Grado y Sección</th>
                  <th className="px-4 py-3.5">Contacto</th>
                  <th className="px-4 py-3.5">Estado</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {paginatedStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400 text-xs">
                      No se encontraron estudiantes con los filtros aplicados.
                    </td>
                  </tr>
                ) : (
                  paginatedStudents.map((student) => {
                    const enrollment = enrollments.find(
                      (e) => e.studentId === student.id && e.status === "Matriculado"
                    );
                    const grade = enrollment ? grades.find((g) => g.id === enrollment.gradeId) : null;
                    const section = enrollment ? sections.find((s) => s.id === enrollment.sectionId) : null;

                    return (
                      <tr
                        key={student.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        {/* Photo & Name */}
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs border border-blue-100">
                              {student.firstName[0]}
                              {student.lastName[0]}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">
                                {student.firstName} {student.lastName}
                              </p>
                              <span className="text-[11px] text-slate-400">
                                {student.gender === "M" ? "Masculino" : "Femenino"} • {student.birthDate}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Code & DNI */}
                        <td className="px-4 py-3">
                          <span className="font-semibold text-[#1890ff] block font-mono">
                            {student.studentCode}
                          </span>
                          <span className="text-slate-400 text-[11px]">DNI: {student.dni}</span>
                        </td>

                        {/* Grade & Section & Course */}
                        <td className="px-4 py-3">
                          {grade && section ? (
                            <div className="space-y-0.5">
                              <span className="font-semibold text-slate-800">
                                {grade.name} "{section.name}"
                              </span>
                              <span className="block text-[10px] text-slate-400">{grade.level}</span>
                              {enrollment?.remarks && enrollment.remarks.includes("Inscrito en cursos:") && (
                                <span className="inline-block text-[9.5px] font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded max-w-[200px] truncate" title={enrollment.remarks}>
                                  📚 {enrollment.remarks.replace("Inscrito en cursos:", "").trim()}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">Sin matrícula activa</span>
                          )}
                        </td>

                        {/* Contact */}
                        <td className="px-4 py-3">
                          <div className="space-y-0.5 text-[11px]">
                            {student.phone && <p className="text-slate-600">📞 {student.phone}</p>}
                            <p className="text-slate-400 truncate max-w-[160px]" title={student.address}>
                              📍 {student.address}
                            </p>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3">
                          <Badge status={student.status} size="sm" />
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Ficha 360 */}
                            <button
                              id={`view-profile-${student.id}`}
                              onClick={() => {
                                setSelectedStudentForProfile(student);
                                setIsProfileModalOpen(true);
                              }}
                              className="p-1.5 text-slate-500 hover:text-[#1890ff] hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              title="Ver Ficha 360°"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Edit */}
                            {canManageAcademics && (
                              <button
                                id={`edit-student-${student.id}`}
                                onClick={() => {
                                  setStudentToEdit(student);
                                  setIsFormModalOpen(true);
                                }}
                                className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                                title="Editar Datos"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}

                            {/* Delete/Retire */}
                            {canManageAcademics && (
                              <button
                                id={`delete-student-${student.id}`}
                                onClick={() => setStudentToDelete(student)}
                                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Retirar / Desactivar"
                              >
                                <Trash2 className="w-4 h-4" />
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
        )}

        {/* Pagination footer */}
        {students.length > 0 && totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 bg-slate-50/50">
            <span>
              Página <strong>{currentPage}</strong> de {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-white bg-white text-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-white bg-white text-slate-700 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <StudentFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        studentToEdit={studentToEdit}
      />

      <StudentProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        student={selectedStudentForProfile}
      />

      <ConfirmDialog
        isOpen={!!studentToDelete}
        onClose={() => setStudentToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Retirar Alumno del Sistema"
        message={`¿Está seguro de cambiar el estado de "${studentToDelete?.firstName} ${studentToDelete?.lastName}" a Retirado? Podrá consultar su historial en cualquier momento.`}
        confirmText="Confirmar Retiro"
        variant="danger"
      />
    </div>
  );
};
