import React, { useState } from "react";
import { Modal } from "../../components/common/Modal";
import { Student } from "../../types";
import { useSchoolDatabase } from "../../lib/db";
import { Badge } from "../../components/common/Badge";
import {
  User,
  Users,
  FileCheck2,
  CalendarCheck,
  Award,
  Clock,
  FileText,
  Printer,
  Mail,
  Phone,
  MapPin,
  Heart,
  Calendar,
  Sparkles,
} from "lucide-react";

interface StudentProfileModalProps {
  student: Student | null;
  isOpen: boolean;
  onClose: () => void;
}

export const StudentProfileModal: React.FC<StudentProfileModalProps> = ({ student, isOpen, onClose }) => {
  const {
    guardians,
    studentGuardians,
    enrollments,
    grades,
    sections,
    attendances,
    gradeRecords,
    courses,
    schedules,
    observations,
    academicPeriods,
    institution,
  } = useSchoolDatabase();

  const [activeSubTab, setActiveSubTab] = useState<"general" | "family" | "enrollment" | "attendance" | "grades" | "schedule" | "observations">("general");

  if (!student) return null;

  // Linked guardians
  const studentGuardianRels = studentGuardians.filter((sg) => sg.studentId === student.id);
  const studentGuardianList = studentGuardianRels.map((sg) => {
    const guardian = guardians.find((g) => g.id === sg.guardianId);
    return { guardian, relation: sg };
  });

  // Current enrollment
  const studentEnrollments = enrollments.filter((e) => e.studentId === student.id);
  const currentEnrollment = studentEnrollments.find((e) => e.status === "Matriculado") || studentEnrollments[0];
  const enrolledSection = currentEnrollment ? sections.find((s) => s.id === currentEnrollment.sectionId) : undefined;
  const enrolledGrade = currentEnrollment ? grades.find((g) => g.id === currentEnrollment.gradeId) : undefined;

  // Attendance stats for student
  const studentAttendances = attendances.filter((a) => a.studentId === student.id);
  const presentCount = studentAttendances.filter((a) => a.status === "PRESENTE").length;
  const absentCount = studentAttendances.filter((a) => a.status === "AUSENTE").length;
  const tardyCount = studentAttendances.filter((a) => a.status === "TARDANZA").length;
  const permissionCount = studentAttendances.filter((a) => a.status === "PERMISO").length;

  // Grades for student
  const studentGrades = gradeRecords.filter((g) => g.studentId === student.id);

  // Schedules for student section
  const studentSchedules = enrolledSection ? schedules.filter((sch) => sch.sectionId === enrolledSection.id) : [];

  // Observations for student
  const studentObservations = observations.filter((o) => o.studentId === student.id);

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      id="student-profile-modal"
      isOpen={isOpen}
      onClose={onClose}
      title={`Ficha Integral del Estudiante • ${student.studentCode}`}
      subtitle={`${student.firstName} ${student.lastName} - Estado: ${student.status}`}
      size="2xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-[11px] text-slate-400">
            Registro Oficial • {institution.name}
          </span>
          <button
            id="btn-print-profile"
            onClick={handlePrint}
            className="px-4 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-xs transition-colors"
          >
            <Printer className="w-4 h-4" /> Imprimir Ficha 360°
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-5 rounded-2xl bg-linear-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-800/60 border border-blue-100 dark:border-slate-700">
          {student.photo ? (
            <img
              src={student.photo}
              alt={student.firstName}
              className="w-20 h-20 rounded-2xl object-cover ring-2 ring-blue-600/30 shadow-md shrink-0"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-black text-2xl flex items-center justify-center ring-2 ring-blue-600/30 shadow-md shrink-0">
              {(student.firstName?.[0] || "").toUpperCase()}
              {(student.lastName?.[0] || "").toUpperCase()}
            </div>
          )}
          <div className="flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                {student.firstName} {student.lastName}
              </h3>
              <Badge status={student.status} size="sm" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
              <div>
                <span className="text-slate-400 block text-[10px]">DNI:</span>
                <span className="font-semibold">{student.dni}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Grado y Sección:</span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  {enrolledGrade?.name || "Sin grado"} - {enrolledSection?.name || "Sin sección"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">F. Nacimiento:</span>
                <span className="font-semibold">{student.birthDate}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Grupo Sanguíneo:</span>
                <span className="font-semibold">{student.bloodType || "O+"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sub Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
          {[
            { id: "general", label: "Información", icon: User },
            { id: "family", label: "Familia / Tutores", icon: Users },
            { id: "enrollment", label: "Matrícula", icon: FileCheck2 },
            { id: "attendance", label: "Asistencia", icon: CalendarCheck },
            { id: "grades", label: "Calificaciones", icon: Award },
            { id: "schedule", label: "Horario", icon: Clock },
            { id: "observations", label: "Observaciones", icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`subtab-${tab.id}`}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`px-3 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="min-h-[280px]">
          {/* TAB 1: General Info */}
          {activeSubTab === "general" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-3">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-blue-500" /> Residencia y Contacto
                </h4>
                <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <p>
                    <strong className="text-slate-700 dark:text-slate-200">Dirección:</strong> {student.address}
                  </p>
                  <p>
                    <strong className="text-slate-700 dark:text-slate-200">Teléfono:</strong> {student.phone || "No especificado"}
                  </p>
                  <p>
                    <strong className="text-slate-700 dark:text-slate-200">Correo Institucional:</strong> {student.email || "No asignado"}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-3">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Heart className="w-4 h-4 text-rose-500" /> Salud y Emergencias
                </h4>
                <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <p>
                    <strong className="text-slate-700 dark:text-slate-200">Contacto de Emergencia:</strong> {student.emergencyContact || "Ver datos de apoderado"}
                  </p>
                  <p>
                    <strong className="text-slate-700 dark:text-slate-200">Observaciones Médicas / Notas:</strong> {student.notes || "Ninguna registrada."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Family / Guardians */}
          {activeSubTab === "family" && (
            <div className="space-y-3">
              {studentGuardianList.length === 0 ? (
                <p className="text-center py-8 text-slate-400 text-xs">No hay apoderados asociados registrados.</p>
              ) : (
                studentGuardianList.map(({ guardian, relation }) =>
                  guardian ? (
                    <div
                      key={guardian.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                            {guardian.firstName} {guardian.lastName}
                          </span>
                          <Badge variant="purple" size="sm">
                            {guardian.relationship}
                          </Badge>
                          {relation.isPrimaryContact && (
                            <Badge variant="success" size="sm">
                              Contacto Principal
                            </Badge>
                          )}
                        </div>
                        <p className="text-slate-500 dark:text-slate-400">
                          DNI: {guardian.dni} • Ocupación: {guardian.occupation || "No especificada"}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">
                          📞 {guardian.phone} • ✉️ {guardian.email}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">📍 {guardian.address}</p>
                      </div>
                    </div>
                  ) : null
                )
              )}
            </div>
          )}

          {/* TAB 3: Enrollment */}
          {activeSubTab === "enrollment" && (
            <div className="space-y-3">
              {studentEnrollments.map((enr) => {
                const gr = grades.find((g) => g.id === enr.gradeId);
                const sec = sections.find((s) => s.id === enr.sectionId);
                const period = academicPeriods.find((p) => p.id === enr.academicPeriodId);

                return (
                  <div
                    key={enr.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {period?.name || "Periodo 2026"}
                        </span>
                        <Badge status={enr.status} size="sm" />
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 mt-1">
                        Grado: {gr?.name} • Sección: {sec?.name} • Cód. Matrícula: {enr.enrollmentCode}
                      </p>
                      <p className="text-slate-400 text-[11px] mt-0.5">Fecha de inscripción: {enr.enrollmentDate}</p>
                      {enr.remarks && <p className="text-slate-600 dark:text-slate-300 mt-1 text-[11px]">Observación: {enr.remarks}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: Attendance */}
          {activeSubTab === "attendance" && (
            <div className="space-y-4">
              {/* Summary Badges */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
                  <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{presentCount}</span>
                  <span className="block text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">Presentes</span>
                </div>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800">
                  <span className="text-xl font-bold text-amber-600 dark:text-amber-400">{tardyCount}</span>
                  <span className="block text-[10px] font-semibold text-amber-700 dark:text-amber-300">Tardanzas</span>
                </div>
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800">
                  <span className="text-xl font-bold text-rose-600 dark:text-rose-400">{absentCount}</span>
                  <span className="block text-[10px] font-semibold text-rose-700 dark:text-rose-300">Inasistencias</span>
                </div>
                <div className="p-3 bg-sky-50 dark:bg-sky-950/40 rounded-xl border border-sky-200 dark:border-sky-800">
                  <span className="text-xl font-bold text-sky-600 dark:text-sky-400">{permissionCount}</span>
                  <span className="block text-[10px] font-semibold text-sky-700 dark:text-sky-300">Permisos</span>
                </div>
              </div>

              {/* Attendance Table */}
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {studentAttendances.map((att) => (
                  <div key={att.id} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{att.date}</span>
                      {att.remarks && <p className="text-[11px] text-slate-400">{att.remarks}</p>}
                    </div>
                    <Badge status={att.status} size="sm" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: Grades */}
          {activeSubTab === "grades" && (
            <div className="space-y-3">
              {studentGrades.length === 0 ? (
                <p className="text-center py-8 text-slate-400 text-xs">No hay notas registradas para este periodo.</p>
              ) : (
                studentGrades.map((g) => {
                  const course = courses.find((c) => c.id === g.courseId);
                  return (
                    <div
                      key={g.id}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 dark:text-slate-200">{course?.name || "Curso"}</span>
                          <span className="text-[10px] text-slate-400">({g.term})</span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 text-[11px]">{g.competency}</p>
                        {g.remarks && <p className="text-slate-600 dark:text-slate-300 text-[11px] italic">"{g.remarks}"</p>}
                      </div>
                      <div className="text-right">
                        <Badge status={g.literalScore} size="lg">
                          {g.literalScore} {g.numericScore ? `(${g.numericScore})` : ""}
                        </Badge>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 6: Schedule */}
          {activeSubTab === "schedule" && (
            <div className="space-y-2">
              {studentSchedules.length === 0 ? (
                <p className="text-center py-8 text-slate-400 text-xs">No hay horario asignado a su sección actual.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {studentSchedules.map((sch) => {
                    const course = courses.find((c) => c.id === sch.courseId);
                    return (
                      <div
                        key={sch.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 flex items-center justify-between"
                      >
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{course?.name}</span>
                          <p className="text-slate-400 text-[11px]">
                            {sch.dayOfWeek} • {sch.startTime} - {sch.endTime}
                          </p>
                          <span className="text-[10px] text-blue-600 dark:text-blue-400">{sch.classroom}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: Observations */}
          {activeSubTab === "observations" && (
            <div className="space-y-3">
              {studentObservations.length === 0 ? (
                <p className="text-center py-8 text-slate-400 text-xs">Sin observaciones registradas.</p>
              ) : (
                studentObservations.map((obs) => (
                  <div
                    key={obs.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 dark:text-slate-200">{obs.title}</span>
                      <Badge variant={obs.type === "Mérito" ? "success" : "warning"} size="sm">
                        {obs.type}
                      </Badge>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{obs.description}</p>
                    {obs.actionTaken && (
                      <p className="text-[11px] text-slate-400 pt-1">
                        <strong>Acción tomada:</strong> {obs.actionTaken}
                      </p>
                    )}
                    <span className="text-[10px] text-slate-400 block pt-0.5">Fecha: {obs.date}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
