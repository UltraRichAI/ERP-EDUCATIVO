import React, { useState } from "react";
import { useSchoolDatabase } from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import { DayOfWeek } from "../../types";
import { Modal } from "../../components/common/Modal";
import { useToast } from "../../context/ToastContext";
import {
  Clock,
  Calendar,
  Plus,
  Trash2,
  GraduationCap,
  BookOpen,
  MapPin,
  Users,
} from "lucide-react";

const DAYS: DayOfWeek[] = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
const TIME_SLOTS = [
  { start: "08:00", end: "09:30", label: "Bloque 1 (08:00 - 09:30)" },
  { start: "09:30", end: "11:00", label: "Bloque 2 (09:30 - 11:00)" },
  { start: "11:00", end: "11:30", label: "Recreo / Receso", isBreak: true },
  { start: "11:30", end: "13:00", label: "Bloque 3 (11:30 - 13:00)" },
  { start: "13:00", end: "14:30", label: "Bloque 4 (13:00 - 14:30)" },
];

export const SchedulesView: React.FC = () => {
  const {
    schedules,
    sections,
    grades,
    courses,
    teachers,
    addSchedule,
    deleteSchedule,
  } = useSchoolDatabase();
  const { isAdmin, canDeleteGlobal, isReadOnlyRole } = useAuth();
  const { showToast } = useToast();

  const [selectedSectionId, setSelectedSectionId] = useState(sections[0]?.id || "");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [slotForm, setSlotForm] = useState({
    dayOfWeek: "Lunes" as DayOfWeek,
    startTime: "08:00",
    endTime: "09:30",
    courseId: "",
    teacherId: "",
    classroom: "Aula 101",
  });

  const currentSection = sections.find((s) => s.id === selectedSectionId);
  const currentGrade = currentSection ? grades.find((g) => g.id === currentSection.gradeId) : undefined;
  const sectionSchedules = schedules.filter((s) => s.sectionId === selectedSectionId);

  const totalAssignedSlots = sectionSchedules.length;
  const uniqueCourses = new Set(sectionSchedules.map((s) => s.courseId)).size;
  const uniqueTeachers = new Set(sectionSchedules.filter((s) => s.teacherId).map((s) => s.teacherId)).size;
  const uniqueClassrooms = new Set(sectionSchedules.map((s) => s.classroom)).size;

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotForm.courseId || !selectedSectionId) {
      showToast("warning", "Campos requeridos", "Seleccione el curso.");
      return;
    }
    try {
      await addSchedule({
        sectionId: selectedSectionId,
        courseId: slotForm.courseId,
        teacherId: slotForm.teacherId || undefined,
        dayOfWeek: slotForm.dayOfWeek,
        startTime: slotForm.startTime,
        endTime: slotForm.endTime,
        classroom: slotForm.classroom,
      });
      showToast("success", "Horario asignado", "El bloque de clase fue añadido al horario semanal.");
      setIsModalOpen(false);
    } catch (err: any) {
      showToast("error", "Error", err.message);
    }
  };

  return (
    <div id="schedules-view-container" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#1890ff]" />{" "}
            {isReadOnlyRole ? "Mi Horario Escolar" : "Horarios de Clases y Asignación de Aulas"}
            {isReadOnlyRole && (
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold uppercase border border-slate-200">
                Solo Lectura
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Malla horaria semanal interactiva por sección y docente responsable.
          </p>
        </div>

        {isAdmin && (
          <button
            id="btn-add-schedule-slot"
            onClick={() => setIsModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Asignar Bloque Horario
          </button>
        )}
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Bloques Asignados</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{totalAssignedSlots}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Cursos en Horario</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1">{uniqueCourses}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Docentes Asignados</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{uniqueTeachers}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium">Aulas Programadas</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{uniqueClassrooms}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Section Selector */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs flex items-center gap-3">
        <label className="text-xs font-bold text-slate-700 whitespace-nowrap">
          Seleccionar Sección:
        </label>
        <select
          id="select-schedule-section"
          value={selectedSectionId}
          onChange={(e) => setSelectedSectionId(e.target.value)}
          className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg font-bold text-[#1890ff] focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
        >
          {sections.map((sec) => {
            const gr = grades.find((g) => g.id === sec.gradeId);
            return (
              <option key={sec.id} value={sec.id}>
                {gr?.name} - Sección "{sec.name}" ({gr?.level})
              </option>
            );
          })}
        </select>
      </div>

      {/* Timetable Grid */}
      {sections.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-12 text-center flex flex-col items-center justify-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-[#1890ff]">
            <Clock className="w-6 h-6" />
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              No hay secciones escolares configuradas
            </h3>
            <p className="text-xs text-slate-500">
              Para estructurar la malla horaria semanal, primero registre los grados y secciones en el módulo Académico.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4 overflow-x-auto">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#1890ff]" />
            Horario Semanal: {currentGrade?.name} Sección "{currentSection?.name}"
          </h3>

          <div className="min-w-[700px] grid grid-cols-6 gap-2">
            {/* Header Row */}
            <div className="p-2.5 font-bold text-[11px] text-slate-400 uppercase text-center bg-slate-50 rounded-lg border border-slate-100">
              Hora
            </div>
            {DAYS.map((day) => (
              <div
                key={day}
                className="p-2.5 font-bold text-xs text-slate-800 text-center bg-slate-50 rounded-lg border border-slate-100"
              >
                {day}
              </div>
            ))}

            {/* Time Slot Rows */}
            {TIME_SLOTS.map((slot) => {
              if (slot.isBreak) {
                return (
                  <React.Fragment key={slot.start}>
                    <div className="p-2 text-center text-[10px] font-semibold text-slate-400 flex items-center justify-center bg-amber-50/50 rounded-lg">
                      {slot.start} - {slot.end}
                    </div>
                    <div className="col-span-5 p-2 text-center text-xs font-bold text-amber-700 bg-amber-50 rounded-lg border border-amber-200">
                      ☕ RECREO ESCOLAR
                    </div>
                  </React.Fragment>
                );
              }

              return (
                <React.Fragment key={slot.start}>
                  {/* Time header */}
                  <div className="p-2 text-center text-[11px] font-bold text-slate-500 flex items-center justify-center bg-slate-50 rounded-lg border border-slate-100">
                    {slot.start} <br /> {slot.end}
                  </div>

                  {/* Days cells */}
                  {DAYS.map((day) => {
                    const scheduleItem = sectionSchedules.find(
                      (s) => s.dayOfWeek === day && s.startTime === slot.start
                    );
                    const course = scheduleItem ? courses.find((c) => c.id === scheduleItem.courseId) : undefined;
                    const teacher = scheduleItem ? teachers.find((t) => t.id === scheduleItem.teacherId) : undefined;

                    return (
                      <div
                        key={day}
                        className={`p-2.5 rounded-lg border min-h-[80px] flex flex-col justify-between text-xs transition-colors ${
                          scheduleItem
                            ? "bg-blue-50/60 border-blue-200 shadow-xs"
                            : "bg-slate-50/40 border-dashed border-slate-200"
                        }`}
                      >
                        {scheduleItem && course ? (
                          <>
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: course.color || "#1890ff" }}
                                />
                                <span className="font-bold text-slate-900 text-[11px] truncate flex-1 ml-1">
                                  {course.name}
                                </span>
                                {canDeleteGlobal && (
                                  <button
                                    onClick={() => deleteSchedule(scheduleItem.id)}
                                    className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                                    title="Quitar bloque"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-500 mt-1 truncate">
                                {teacher ? `Prof. ${teacher.lastName}` : "Docente no asignado"}
                              </p>
                            </div>
                            <span className="text-[9px] font-semibold text-[#1890ff] bg-blue-100 px-1.5 py-0.5 rounded-md self-start">
                              {scheduleItem.classroom}
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-300 text-[10px] m-auto">Libre</span>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Slot Modal */}
      <Modal
        id="add-schedule-modal"
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Asignar Bloque al Horario"
        subtitle={`Sección: ${currentGrade?.name} "${currentSection?.name}"`}
        size="md"
      >
        <form onSubmit={handleAddSlot} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Día de la Semana</label>
              <select
                value={slotForm.dayOfWeek}
                onChange={(e) => setSlotForm({ ...slotForm, dayOfWeek: e.target.value as DayOfWeek })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bloque Horario</label>
              <select
                value={slotForm.startTime}
                onChange={(e) => {
                  const target = TIME_SLOTS.find((s) => s.start === e.target.value);
                  setSlotForm({
                    ...slotForm,
                    startTime: e.target.value,
                    endTime: target ? target.end : "09:30",
                  });
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                {TIME_SLOTS.filter((s) => !s.isBreak).map((s) => (
                  <option key={s.start} value={s.start}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Curso / Asignatura *</label>
            <select
              value={slotForm.courseId}
              onChange={(e) => setSlotForm({ ...slotForm, courseId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
            >
              <option value="">-- Seleccionar Curso --</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.level})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Docente</label>
              <select
                value={slotForm.teacherId}
                onChange={(e) => setSlotForm({ ...slotForm, teacherId: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              >
                <option value="">-- Asignar después --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.firstName} {t.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Aula / Ambiente</label>
              <input
                type="text"
                value={slotForm.classroom}
                onChange={(e) => setSlotForm({ ...slotForm, classroom: e.target.value })}
                placeholder="Ej: Aula 102, Laboratorio 1"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-[#1890ff]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1890ff] hover:bg-blue-600 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              Añadir a la Malla
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
