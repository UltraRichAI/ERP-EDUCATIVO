import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  supabase,
  generateUuid,
  asUuidOrNull,
  clampStr,
  clampOptStr,
  normalizeDateOrNull,
  normalizeTimeOrNull,
  formatSupabaseError,
} from "./supabase";
import {
  rowToInstitution,
  rowToAcademicPeriod,
  rowToGrade,
  rowToSection,
  rowToCourse,
  rowToTeacher,
  rowToTeacherAssignment,
  rowToStudent,
  rowToGuardian,
  rowToStudentGuardian,
  rowToEnrollment,
  rowToAttendance,
  rowToJustification,
  rowToGradeRecord,
  rowToSchedule,
  rowToObservation,
  rowToAnnouncement,
  rowToNotification,
  rowToAuditLog,
} from "./supabaseMappers";
import { useSupabaseAuth } from "../context/SupabaseAuthContext";
import {
  Institution,
  AcademicPeriod,
  Grade,
  Section,
  Course,
  Teacher,
  TeacherAssignment,
  Student,
  Guardian,
  StudentGuardianRelation,
  Enrollment,
  AttendanceRecord,
  Justification,
  GradeRecord,
  ScheduleItem,
  StudentObservation,
  Announcement,
  SystemNotification,
  AuditLog,
  AttendanceStatus,
  LiteralScore,
} from "../types";
import { defaultInstitution } from "./seedData";

export { supabase as db };

export interface SchoolDatabaseState {
  institution: Institution;
  academicPeriods: AcademicPeriod[];
  grades: Grade[];
  sections: Section[];
  courses: Course[];
  teachers: Teacher[];
  teacherAssignments: TeacherAssignment[];
  students: Student[];
  guardians: Guardian[];
  studentGuardians: StudentGuardianRelation[];
  enrollments: Enrollment[];
  attendances: AttendanceRecord[];
  justifications: Justification[];
  gradeRecords: GradeRecord[];
  schedules: ScheduleItem[];
  observations: StudentObservation[];
  announcements: Announcement[];
  notifications: SystemNotification[];
  auditLogs: AuditLog[];
  isLoading: boolean;
  error?: any;

  // Multi-tenancy / Isolated Workspace
  activeTeacherId: string | null;
  setActiveTeacherId: (teacherId: string | null) => void;
  allGrades: Grade[];
  allSections: Section[];
  allCourses: Course[];
  allStudents: Student[];
  allGuardians: Guardian[];
  allEnrollments: Enrollment[];
  allAttendances: AttendanceRecord[];
  allGradeRecords: GradeRecord[];
  allSchedules: ScheduleItem[];
  allTeachers: Teacher[];
}

export interface SchoolDatabaseContextType extends SchoolDatabaseState {
  addStudent: (
    studentData: Omit<Student, "id" | "studentCode">,
    guardianOption?: {
      guardianId?: string;
      isNew?: boolean;
      guardian?: Omit<Guardian, "id">;
      isPrimary?: boolean;
    },
    explicitTeacherId?: string,
    academicOption?: {
      gradeId?: string;
      sectionId?: string;
      courseId?: string;
      courseIds?: string[];
      academicPeriodId?: string;
      remarks?: string;
    }
  ) => Promise<Student>;
  updateStudent: (id: string, data: Partial<Student>) => Promise<void>;
  deleteStudent: (id: string, hardDelete?: boolean) => Promise<void>;

  addGuardian: (guardian: Omit<Guardian, "id">, explicitTeacherId?: string) => Promise<Guardian>;
  updateGuardian: (id: string, data: Partial<Guardian>) => Promise<void>;
  deleteGuardian: (id: string) => Promise<void>;
  linkStudentGuardian: (studentId: string, guardianId: string, isPrimary?: boolean) => Promise<void>;

  addTeacher: (teacher: Omit<Teacher, "id" | "code">) => Promise<Teacher>;
  updateTeacher: (id: string, data: Partial<Teacher>) => Promise<void>;
  deleteTeacher: (id: string, hardDelete?: boolean) => Promise<void>;
  assignTeacherCourse: (
    teacherId: string,
    courseId: string,
    sectionId: string,
    academicPeriodId?: string
  ) => Promise<void>;
  removeTeacherAssignment: (id: string) => Promise<void>;

  addGrade: (grade: Omit<Grade, "id">, explicitTeacherId?: string) => Promise<Grade>;
  updateGrade: (id: string, data: Partial<Grade>) => Promise<void>;
  deleteGrade: (id: string) => Promise<void>;

  addSection: (section: Omit<Section, "id">, explicitTeacherId?: string) => Promise<Section>;
  updateSection: (id: string, data: Partial<Section>) => Promise<void>;
  deleteSection: (id: string) => Promise<void>;

  addCourse: (course: Omit<Course, "id">, explicitTeacherId?: string) => Promise<Course>;
  updateCourse: (id: string, data: Partial<Course>) => Promise<void>;
  deleteCourse: (id: string) => Promise<void>;

  addAcademicPeriod: (period: Omit<AcademicPeriod, "id">) => Promise<AcademicPeriod>;
  updateAcademicPeriod: (id: string, data: Partial<AcademicPeriod>) => Promise<void>;

  enrollStudent: (data: {
    studentId: string;
    academicPeriodId: string;
    gradeId: string;
    sectionId: string;
    remarks?: string;
    teacherId?: string;
  }) => Promise<Enrollment>;
  updateEnrollmentStatus: (id: string, status: Enrollment["status"], remarks?: string) => Promise<void>;

  recordAttendance: (record: Omit<AttendanceRecord, "id">) => Promise<void>;
  bulkRecordAttendance: (
    sectionId: string,
    date: string,
    records: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>,
    teacherId?: string,
    courseId?: string
  ) => Promise<void>;

  submitJustification: (
    justification: Omit<Justification, "id" | "status" | "dateSubmitted">,
    explicitTeacherId?: string
  ) => Promise<Justification>;
  reviewJustification: (
    id: string,
    status: "Aprobado" | "Rechazado",
    reviewNotes?: string,
    reviewedBy?: string
  ) => Promise<void>;

  recordGrade: (record: Omit<GradeRecord, "id">) => Promise<void>;
  bulkRecordGrades: (
    courseId: string,
    sectionId: string,
    term: GradeRecord["term"],
    competency: string,
    records: Array<{ studentId: string; literalScore: LiteralScore; numericScore: number; remarks?: string }>,
    teacherId?: string,
    academicPeriodId?: string
  ) => Promise<void>;

  addSchedule: (
    schedule: Omit<ScheduleItem, "id" | "academicPeriodId"> & { academicPeriodId?: string; teacherId?: string }
  ) => Promise<ScheduleItem>;
  deleteSchedule: (id: string) => Promise<void>;

  addAnnouncement: (announcement: Omit<Announcement, "id" | "publishedAt">, explicitTeacherId?: string) => Promise<Announcement>;
  deleteAnnouncement: (id: string) => Promise<void>;

  addObservation: (observation: Omit<StudentObservation, "id">) => Promise<StudentObservation>;
  deleteObservation: (id: string) => Promise<void>;

  updateInstitution: (data: Partial<Institution>) => Promise<void>;

  logAction: (
    action: AuditLog["action"],
    module: AuditLog["module"],
    description: string,
    recordId?: string,
    user?: { id: string; name: string; role: any }
  ) => Promise<void>;

  resetDatabaseToSeed: () => Promise<void>;
}

const SchoolDatabaseContext = createContext<SchoolDatabaseContextType | null>(null);

const CORE_REALTIME_TABLES = [
  "institutions",
  "academic_periods",
  "grades",
  "sections",
  "courses",
  "teachers",
  "teacher_assignments",
  "students",
  "guardians",
  "student_guardians",
  "enrollments",
  "attendances",
  "justifications",
  "grade_records",
  "schedules",
  "observations",
  "announcements",
  "notifications",
  "audit_logs",
] as const;

export const SchoolDatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { supabaseUser, authVersion, isAuthReady, isEmailVerified } = useSupabaseAuth();

  const [rawInstitutions, setRawInstitutions] = useState<Institution[]>([]);
  const [academicPeriods, setAcademicPeriods] = useState<AcademicPeriod[]>([]);
  const [allGrades, setAllGrades] = useState<Grade[]>([]);
  const [allSections, setAllSections] = useState<Section[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [allTeachers, setAllTeachers] = useState<Teacher[]>([]);
  const [allTeacherAssignments, setAllTeacherAssignments] = useState<TeacherAssignment[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [allGuardians, setAllGuardians] = useState<Guardian[]>([]);
  const [allStudentGuardians, setAllStudentGuardians] = useState<StudentGuardianRelation[]>([]);
  const [allEnrollments, setAllEnrollments] = useState<Enrollment[]>([]);
  const [allAttendances, setAllAttendances] = useState<AttendanceRecord[]>([]);
  const [allJustifications, setAllJustifications] = useState<Justification[]>([]);
  const [allGradeRecords, setAllGradeRecords] = useState<GradeRecord[]>([]);
  const [allSchedules, setAllSchedules] = useState<ScheduleItem[]>([]);
  const [observations, setObservations] = useState<StudentObservation[]>([]);
  const [allAnnouncements, setAllAnnouncements] = useState<Announcement[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<any>(null);

  const [activeTeacherId, setActiveTeacherId] = useState<string | null>(null);
  const refreshTimerRef = useRef<number | null>(null);

  const fetchAllCoreTables = useCallback(async (showSpinner = false) => {
    if (!supabaseUser?.id) return;
    if (showSpinner) setIsLoading(true);

    try {
      const [
        instRes,
        periodRes,
        gradeRes,
        secRes,
        courseRes,
        teacherRes,
        assignRes,
        stuRes,
        guardRes,
        relRes,
        enrRes,
        attRes,
        justRes,
        grRes,
        schedRes,
        obsRes,
        annRes,
        notifRes,
        auditRes,
      ] = await Promise.all([
        supabase.from("institutions").select("*"),
        supabase.from("academic_periods").select("*").order("year", { ascending: false }),
        supabase.from("grades").select("*").order("sort_order", { ascending: true }),
        supabase.from("sections").select("*"),
        supabase.from("courses").select("*"),
        supabase.from("teachers").select("*"),
        supabase.from("teacher_assignments").select("*"),
        supabase.from("students").select("*"),
        supabase.from("guardians").select("*"),
        supabase.from("student_guardians").select("*"),
        supabase.from("enrollments").select("*"),
        supabase.from("attendances").select("*"),
        supabase.from("justifications").select("*"),
        supabase.from("grade_records").select("*"),
        supabase.from("schedules").select("*"),
        supabase.from("observations").select("*"),
        supabase.from("announcements").select("*").order("published_at", { ascending: false }),
        supabase.from("notifications").select("*").order("sent_at", { ascending: false }),
        supabase.from("audit_logs").select("*").order("event_timestamp", { ascending: false }).limit(500),
      ]);

      const firstErr = [
        instRes.error,
        periodRes.error,
        gradeRes.error,
        secRes.error,
        courseRes.error,
        teacherRes.error,
        assignRes.error,
        stuRes.error,
        guardRes.error,
        relRes.error,
        enrRes.error,
        attRes.error,
        justRes.error,
        grRes.error,
        schedRes.error,
        obsRes.error,
        annRes.error,
        notifRes.error,
        auditRes.error,
      ].find(Boolean);

      if (firstErr) {
        console.warn("Supabase core fetch notice:", firstErr.message);
        setError(firstErr);
      } else {
        setError(null);
      }

      if (instRes.data) setRawInstitutions(instRes.data.map(rowToInstitution));
      if (periodRes.data) setAcademicPeriods(periodRes.data.map(rowToAcademicPeriod));
      if (gradeRes.data) setAllGrades(gradeRes.data.map(rowToGrade));
      if (secRes.data) setAllSections(secRes.data.map(rowToSection));
      if (courseRes.data) setAllCourses(courseRes.data.map(rowToCourse));
      if (teacherRes.data) setAllTeachers(teacherRes.data.map(rowToTeacher));
      if (assignRes.data) setAllTeacherAssignments(assignRes.data.map(rowToTeacherAssignment));
      if (stuRes.data) setAllStudents(stuRes.data.map(rowToStudent));
      if (guardRes.data) setAllGuardians(guardRes.data.map(rowToGuardian));
      if (relRes.data) setAllStudentGuardians(relRes.data.map(rowToStudentGuardian));
      if (enrRes.data) setAllEnrollments(enrRes.data.map(rowToEnrollment));
      if (attRes.data) setAllAttendances(attRes.data.map(rowToAttendance));
      if (justRes.data) setAllJustifications(justRes.data.map(rowToJustification));
      if (grRes.data) setAllGradeRecords(grRes.data.map(rowToGradeRecord));
      if (schedRes.data) setAllSchedules(schedRes.data.map(rowToSchedule));
      if (obsRes.data) setObservations(obsRes.data.map(rowToObservation));
      if (annRes.data) setAllAnnouncements(annRes.data.map(rowToAnnouncement));
      if (notifRes.data) setNotifications(notifRes.data.map(rowToNotification));
      if (auditRes.data) setAuditLogs(auditRes.data.map(rowToAuditLog));
    } catch (err) {
      console.error("Supabase core load error:", err);
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [supabaseUser?.id]);

  // Initial load + Realtime sync when authenticated
  useEffect(() => {
    if (!isAuthReady) return;

    if (!supabaseUser || !isEmailVerified) {
      setRawInstitutions([]);
      setAcademicPeriods([]);
      setAllGrades([]);
      setAllSections([]);
      setAllCourses([]);
      setAllTeachers([]);
      setAllTeacherAssignments([]);
      setAllStudents([]);
      setAllGuardians([]);
      setAllStudentGuardians([]);
      setAllEnrollments([]);
      setAllAttendances([]);
      setAllJustifications([]);
      setAllGradeRecords([]);
      setAllSchedules([]);
      setObservations([]);
      setAllAnnouncements([]);
      setNotifications([]);
      setAuditLogs([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    fetchAllCoreTables(true);

    const scheduleRefresh = () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
      refreshTimerRef.current = window.setTimeout(() => {
        fetchAllCoreTables(false);
      }, 350);
    };

    const channel = supabase.channel(`sigre-core-${supabaseUser.id}`);
    CORE_REALTIME_TABLES.forEach((table) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        scheduleRefresh
      );
    });
    channel.subscribe();

    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, [isAuthReady, supabaseUser, authVersion, isEmailVerified, fetchAllCoreTables]);

  const requireUid = useCallback(() => {
    if (!supabaseUser?.id) {
      throw new Error("Debe iniciar sesión para realizar esta operación.");
    }
    return supabaseUser.id;
  }, [supabaseUser]);

  const getTeacherEmail = useCallback(
    (teacherId?: string) => {
      if (!teacherId) return null;
      const found = allTeachers.find((t) => t.id === teacherId);
      return found?.email ? found.email.toLowerCase().trim() : null;
    },
    [allTeachers]
  );

  const ensureAcademicPeriodId = useCallback(
    async (preferredId?: string): Promise<string> => {
      const validPreferred = asUuidOrNull(preferredId);
      if (validPreferred && academicPeriods.some((p) => p.id === validPreferred)) {
        return validPreferred;
      }
      const existingCurrent = academicPeriods.find((p) => p.isCurrent) || academicPeriods[0];
      if (existingCurrent && asUuidOrNull(existingCurrent.id)) {
        return existingCurrent.id;
      }

      const uid = requireUid();
      const year = new Date().getFullYear();
      const newId = generateUuid();
      const { data, error: insErr } = await supabase
        .from("academic_periods")
        .insert({
          id: newId,
          year,
          name: `Año Lectivo ${year}`,
          start_date: `${year}-03-01`,
          end_date: `${year}-12-20`,
          is_current: true,
          status: "Activo",
          is_shared: true,
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (insErr) {
        throw formatSupabaseError(insErr, "academic_periods");
      }
      const mapped = rowToAcademicPeriod(data);
      setAcademicPeriods((prev) => [mapped, ...prev]);
      return mapped.id;
    },
    [academicPeriods, requireUid]
  );

  // Derived institution matching activeTeacherId or admin default
  const institution: Institution = useMemo(() => {
    const matchedInst = rawInstitutions.find((inst) => {
      if (activeTeacherId) {
        return inst.teacherId === activeTeacherId;
      }
      return !inst.teacherId;
    }) || rawInstitutions[0];

    if (matchedInst) {
      return {
        ...matchedInst,
        currentAcademicPeriodId:
          matchedInst.currentAcademicPeriodId ||
          academicPeriods.find((p) => p.isCurrent)?.id ||
          academicPeriods[0]?.id ||
          "",
      };
    }

    return {
      ...defaultInstitution,
      currentAcademicPeriodId:
        academicPeriods.find((p) => p.isCurrent)?.id || academicPeriods[0]?.id || "",
      teacherId: activeTeacherId || undefined,
    };
  }, [rawInstitutions, activeTeacherId, academicPeriods]);

  // ==========================================
  // SCOPED DATASETS BASED ON ACTIVE TEACHER
  // ==========================================
  const grades: Grade[] = useMemo(() => {
    if (!activeTeacherId) return allGrades;
    return allGrades.filter((g) => g.teacherId === activeTeacherId);
  }, [allGrades, activeTeacherId]);

  const sections: Section[] = useMemo(() => {
    if (!activeTeacherId) return allSections;
    return allSections.filter((s) => s.teacherId === activeTeacherId || s.tutorTeacherId === activeTeacherId);
  }, [allSections, activeTeacherId]);

  const teacherAssignments: TeacherAssignment[] = useMemo(() => {
    if (!activeTeacherId) return allTeacherAssignments;
    return allTeacherAssignments.filter((ta) => ta.teacherId === activeTeacherId);
  }, [allTeacherAssignments, activeTeacherId]);

  const courses: Course[] = useMemo(() => {
    if (!activeTeacherId) return allCourses;
    const assignedCourseIds = teacherAssignments.map((ta) => ta.courseId);
    return allCourses.filter((c) => c.teacherId === activeTeacherId || assignedCourseIds.includes(c.id));
  }, [allCourses, teacherAssignments, activeTeacherId]);

  const enrollments: Enrollment[] = useMemo(() => {
    if (!activeTeacherId) return allEnrollments;
    const teacherSectionIds = sections.map((s) => s.id);
    return allEnrollments.filter((e) => e.teacherId === activeTeacherId || teacherSectionIds.includes(e.sectionId));
  }, [allEnrollments, sections, activeTeacherId]);

  const students: Student[] = useMemo(() => {
    if (!activeTeacherId) return allStudents;
    const teacherEnrolledStudentIds = enrollments.map((e) => e.studentId);
    return allStudents.filter((s) => s.teacherId === activeTeacherId || teacherEnrolledStudentIds.includes(s.id));
  }, [allStudents, enrollments, activeTeacherId]);

  const studentGuardians: StudentGuardianRelation[] = useMemo(() => {
    if (!activeTeacherId) return allStudentGuardians;
    const studentIds = students.map((s) => s.id);
    return allStudentGuardians.filter((sg) => studentIds.includes(sg.studentId));
  }, [allStudentGuardians, students, activeTeacherId]);

  const guardians: Guardian[] = useMemo(() => {
    if (!activeTeacherId) return allGuardians;
    const guardianIdsFromRelations = studentGuardians.map((sg) => sg.guardianId);
    return allGuardians.filter((g) => g.teacherId === activeTeacherId || guardianIdsFromRelations.includes(g.id));
  }, [allGuardians, studentGuardians, activeTeacherId]);

  const attendances: AttendanceRecord[] = useMemo(() => {
    if (!activeTeacherId) return allAttendances;
    const teacherSectionIds = sections.map((s) => s.id);
    return allAttendances.filter(
      (a) =>
        a.recordedByTeacherId === activeTeacherId ||
        a.teacherId === activeTeacherId ||
        teacherSectionIds.includes(a.sectionId)
    );
  }, [allAttendances, sections, activeTeacherId]);

  const gradeRecords: GradeRecord[] = useMemo(() => {
    if (!activeTeacherId) return allGradeRecords;
    const teacherSectionIds = sections.map((s) => s.id);
    return allGradeRecords.filter((gr) => gr.teacherId === activeTeacherId || teacherSectionIds.includes(gr.sectionId));
  }, [allGradeRecords, sections, activeTeacherId]);

  const schedules: ScheduleItem[] = useMemo(() => {
    if (!activeTeacherId) return allSchedules;
    const teacherSectionIds = sections.map((s) => s.id);
    return allSchedules.filter((sc) => sc.teacherId === activeTeacherId || teacherSectionIds.includes(sc.sectionId));
  }, [allSchedules, sections, activeTeacherId]);

  const justifications: Justification[] = useMemo(() => {
    if (!activeTeacherId) return allJustifications;
    const studentIds = students.map((s) => s.id);
    return allJustifications.filter((j) => j.teacherId === activeTeacherId || studentIds.includes(j.studentId));
  }, [allJustifications, students, activeTeacherId]);

  const announcements: Announcement[] = useMemo(() => {
    if (!activeTeacherId) return allAnnouncements;
    return allAnnouncements.filter(
      (a) => a.teacherId === activeTeacherId || a.targetRole === "all" || a.targetRole === "teacher"
    );
  }, [allAnnouncements, activeTeacherId]);

  const teachers = allTeachers;

  // ==========================================
  // AUDIT LOGGING HELPER
  // ==========================================
  const logAction = useCallback(
    async (
      action: AuditLog["action"],
      module: AuditLog["module"],
      description: string,
      recordId?: string,
      user?: { id: string; name: string; role: any }
    ) => {
      if (!supabaseUser?.id) return;
      const metaName =
        (supabaseUser.user_metadata?.full_name as string) ||
        (supabaseUser.user_metadata?.name as string);
      const payload = {
        id: generateUuid(),
        user_id: asUuidOrNull(user?.id) || supabaseUser.id,
        user_name: clampStr(user?.name || metaName || supabaseUser.email || "Administrador", 160),
        user_role: user?.role || "admin",
        action,
        module: clampStr(module, 60),
        description: clampStr(description, 1000),
        record_id: clampOptStr(recordId, 128),
        event_timestamp: new Date().toISOString(),
        owner_uid: supabaseUser.id,
      };
      try {
        const { data } = await supabase.from("audit_logs").insert(payload).select("*").single();
        if (data) {
          setAuditLogs((prev) => [rowToAuditLog(data), ...prev].slice(0, 500));
        }
      } catch (err) {
        console.warn("Could not write audit log:", err);
      }
    },
    [supabaseUser]
  );

  // ==========================================
  // MUTATIONS (SUPABASE POSTGRESQL)
  // ==========================================

  const addStudent = useCallback(
    async (
      studentData: Omit<Student, "id" | "studentCode">,
      guardianOption?: {
        guardianId?: string;
        isNew?: boolean;
        guardian?: Omit<Guardian, "id">;
        isPrimary?: boolean;
      },
      explicitTeacherId?: string,
      academicOption?: {
        gradeId?: string;
        sectionId?: string;
        courseId?: string;
        courseIds?: string[];
        academicPeriodId?: string;
        remarks?: string;
      }
    ) => {
      const uid = requireUid();
      const studentId = generateUuid();
      const currentYear = new Date().getFullYear();
      const uniqueSeq = `${(allStudents.length + 1).toString().padStart(3, "0")}-${Math.floor(100 + Math.random() * 900)}`;
      const studentCode = `ALU-${currentYear}-${uniqueSeq}`;
      const effectiveTeacherId = asUuidOrNull(explicitTeacherId || activeTeacherId || studentData.teacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);

      let resolvedGuardianEmail: string | null = null;
      if (guardianOption?.isNew && guardianOption.guardian?.email) {
        resolvedGuardianEmail = guardianOption.guardian.email.toLowerCase().trim();
      } else if (guardianOption?.guardianId) {
        const g = allGuardians.find((item) => item.id === guardianOption.guardianId);
        resolvedGuardianEmail = g?.email ? g.email.toLowerCase().trim() : null;
      }

      const { data: stuRow, error: stuErr } = await supabase
        .from("students")
        .insert({
          id: studentId,
          student_code: clampStr(studentCode, 40),
          dni: clampStr(studentData.dni, 20),
          first_name: clampStr(studentData.firstName, 100),
          last_name: clampStr(studentData.lastName, 100),
          birth_date: normalizeDateOrNull(studentData.birthDate),
          gender: studentData.gender === "F" ? "F" : "M",
          address: clampStr(studentData.address || "", 240),
          phone: clampOptStr(studentData.phone, 40),
          email: clampOptStr(studentData.email?.toLowerCase(), 160),
          status: studentData.status || "Activo",
          photo: clampOptStr(studentData.photo, 500),
          blood_type: clampOptStr(studentData.bloodType, 10),
          emergency_contact: clampOptStr(studentData.emergencyContact, 160),
          notes: clampOptStr(studentData.notes, 1000),
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          guardian_email: clampOptStr(resolvedGuardianEmail, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (stuErr) throw formatSupabaseError(stuErr, "students");
      const createdStudent = rowToStudent(stuRow);
      setAllStudents((prev) => [...prev, createdStudent]);

      // Guardian creation & student_guardians link
      if (guardianOption) {
        let finalGuardianId = asUuidOrNull(guardianOption.guardianId);
        if (guardianOption.isNew && guardianOption.guardian) {
          finalGuardianId = generateUuid();
          const { data: guardRow, error: guardErr } = await supabase
            .from("guardians")
            .insert({
              id: finalGuardianId,
              dni: clampStr(guardianOption.guardian.dni, 20),
              first_name: clampStr(guardianOption.guardian.firstName, 100),
              last_name: clampStr(guardianOption.guardian.lastName, 100),
              phone: clampStr(guardianOption.guardian.phone || "", 40),
              email: clampStr(guardianOption.guardian.email?.toLowerCase() || "", 160),
              address: clampStr(guardianOption.guardian.address || "", 240),
              relationship: guardianOption.guardian.relationship || "Apoderado",
              occupation: clampOptStr(guardianOption.guardian.occupation, 120),
              status: guardianOption.guardian.status || "Activo",
              teacher_id: effectiveTeacherId,
              teacher_email: clampOptStr(teacherEmail, 160),
              owner_uid: uid,
            })
            .select("*")
            .single();
          if (guardErr) throw formatSupabaseError(guardErr, "guardians");
          setAllGuardians((prev) => [...prev, rowToGuardian(guardRow)]);
        }

        if (finalGuardianId) {
          const { data: relRow, error: relErr } = await supabase
            .from("student_guardians")
            .insert({
              id: generateUuid(),
              student_id: studentId,
              guardian_id: finalGuardianId,
              guardian_email: clampOptStr(resolvedGuardianEmail, 160),
              student_email: clampOptStr(studentData.email?.toLowerCase(), 160),
              teacher_email: clampOptStr(teacherEmail, 160),
              is_primary_contact: guardianOption.isPrimary ?? true,
              can_pick_up: true,
              owner_uid: uid,
            })
            .select("*")
            .single();
          if (relErr) throw formatSupabaseError(relErr, "student_guardians");
          setAllStudentGuardians((prev) => [...prev, rowToStudentGuardian(relRow)]);
        }
      }

      // Academic enrollment & optional course assignments
      if (academicOption && (academicOption.gradeId || academicOption.sectionId)) {
        const periodId = await ensureAcademicPeriodId(academicOption.academicPeriodId);
        let finalSectionId = asUuidOrNull(academicOption.sectionId);
        let finalGradeId = asUuidOrNull(academicOption.gradeId);

        if (!finalGradeId && finalSectionId) {
          const sec = allSections.find((s) => s.id === finalSectionId);
          finalGradeId = asUuidOrNull(sec?.gradeId);
        }

        if (finalGradeId && !finalSectionId) {
          const existingSec = allSections.find((s) => s.gradeId === finalGradeId);
          if (existingSec) {
            finalSectionId = existingSec.id;
          } else {
            const newSecId = generateUuid();
            const { data: secRow, error: secErr } = await supabase
              .from("sections")
              .insert({
                id: newSecId,
                grade_id: finalGradeId,
                name: "A",
                capacity: 30,
                academic_period_id: periodId,
                tutor_teacher_id: effectiveTeacherId,
                teacher_id: effectiveTeacherId,
                teacher_email: clampOptStr(teacherEmail, 160),
                owner_uid: uid,
              })
              .select("*")
              .single();
            if (secErr) throw formatSupabaseError(secErr, "sections");
            setAllSections((prev) => [...prev, rowToSection(secRow)]);
            finalSectionId = newSecId;
          }
        }

        if (finalGradeId && finalSectionId) {
          const enrCode = `MAT-${currentYear}-${(allEnrollments.length + 1).toString().padStart(3, "0")}-${Math.floor(10 + Math.random() * 89)}`;
          const { data: enrRow, error: enrErr } = await supabase
            .from("enrollments")
            .insert({
              id: generateUuid(),
              student_id: studentId,
              academic_period_id: periodId,
              grade_id: finalGradeId,
              section_id: finalSectionId,
              enrollment_code: clampStr(enrCode, 40),
              enrollment_date: new Date().toISOString().split("T")[0],
              status: "Matriculado",
              remarks: clampOptStr(academicOption.remarks, 500),
              teacher_id: effectiveTeacherId,
              teacher_email: clampOptStr(teacherEmail, 160),
              owner_uid: uid,
            })
            .select("*")
            .single();
          if (enrErr) throw formatSupabaseError(enrErr, "enrollments");
          setAllEnrollments((prev) => [...prev, rowToEnrollment(enrRow)]);

          const selectedCourseIds = Array.from(
            new Set([
              ...(academicOption.courseIds || []),
              ...(academicOption.courseId ? [academicOption.courseId] : []),
            ])
          ).filter((cid): cid is string => Boolean(asUuidOrNull(cid)));

          if (effectiveTeacherId && selectedCourseIds.length > 0) {
            for (const cId of selectedCourseIds) {
              const exists = allTeacherAssignments.some(
                (ta) => ta.teacherId === effectiveTeacherId && ta.courseId === cId && ta.sectionId === finalSectionId
              );
              if (!exists) {
                const { data: taRow } = await supabase
                  .from("teacher_assignments")
                  .insert({
                    id: generateUuid(),
                    teacher_id: effectiveTeacherId,
                    teacher_email: clampOptStr(teacherEmail, 160),
                    course_id: cId,
                    section_id: finalSectionId,
                    academic_period_id: periodId,
                    owner_uid: uid,
                  })
                  .select("*")
                  .single();
                if (taRow) {
                  setAllTeacherAssignments((prev) => [...prev, rowToTeacherAssignment(taRow)]);
                }
              }
            }
          }
        }
      }

      await logAction(
        "CREAR",
        "Alumnos",
        `Se registró al estudiante ${studentData.firstName} ${studentData.lastName} (${studentCode}).`,
        studentId
      );

      return createdStudent;
    },
    [
      requireUid,
      allStudents.length,
      activeTeacherId,
      getTeacherEmail,
      allGuardians,
      allSections,
      allEnrollments.length,
      allTeacherAssignments,
      ensureAcademicPeriodId,
      logAction,
    ]
  );

  const updateStudent = useCallback(
    async (studentId: string, data: Partial<Student>) => {
      requireUid();
      const patch: Record<string, any> = {};
      if (data.firstName !== undefined) patch.first_name = clampStr(data.firstName, 100);
      if (data.lastName !== undefined) patch.last_name = clampStr(data.lastName, 100);
      if (data.dni !== undefined) patch.dni = clampStr(data.dni, 20);
      if (data.birthDate !== undefined) patch.birth_date = normalizeDateOrNull(data.birthDate);
      if (data.gender !== undefined) patch.gender = data.gender === "F" ? "F" : "M";
      if (data.address !== undefined) patch.address = clampStr(data.address, 240);
      if (data.phone !== undefined) patch.phone = clampOptStr(data.phone, 40);
      if (data.email !== undefined) patch.email = clampOptStr(data.email?.toLowerCase(), 160);
      if (data.status !== undefined) patch.status = data.status;
      if (data.photo !== undefined) patch.photo = clampOptStr(data.photo, 500);
      if (data.bloodType !== undefined) patch.blood_type = clampOptStr(data.bloodType, 10);
      if (data.emergencyContact !== undefined) patch.emergency_contact = clampOptStr(data.emergencyContact, 160);
      if (data.notes !== undefined) patch.notes = clampOptStr(data.notes, 1000);
      if (data.teacherId !== undefined) patch.teacher_id = asUuidOrNull(data.teacherId);

      const { data: updated, error: err } = await supabase
        .from("students")
        .update(patch)
        .eq("id", studentId)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "students");
      const mapped = rowToStudent(updated);
      setAllStudents((prev) => prev.map((s) => (s.id === studentId ? mapped : s)));
      await logAction("EDITAR", "Alumnos", `Se actualizó el perfil del estudiante (${studentId}).`, studentId);
    },
    [requireUid, logAction]
  );

  const deleteStudent = useCallback(
    async (studentId: string, hardDelete = false) => {
      requireUid();
      if (hardDelete) {
        const { error: err } = await supabase.from("students").delete().eq("id", studentId);
        if (err) throw formatSupabaseError(err, "students");
        setAllStudents((prev) => prev.filter((s) => s.id !== studentId));
      } else {
        const { data: updated, error: err } = await supabase
          .from("students")
          .update({ status: "Retirado" })
          .eq("id", studentId)
          .select("*")
          .single();
        if (err) throw formatSupabaseError(err, "students");
        const mapped = rowToStudent(updated);
        setAllStudents((prev) => prev.map((s) => (s.id === studentId ? mapped : s)));
      }
      await logAction("ELIMINAR", "Alumnos", `Se retiró/eliminó al estudiante (${studentId}).`, studentId);
    },
    [requireUid, logAction]
  );

  const addGuardian = useCallback(
    async (guardianData: Omit<Guardian, "id">, explicitTeacherId?: string) => {
      const uid = requireUid();
      const effectiveTeacherId = asUuidOrNull(explicitTeacherId || activeTeacherId || guardianData.teacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);

      const { data: row, error: err } = await supabase
        .from("guardians")
        .insert({
          id: generateUuid(),
          dni: clampStr(guardianData.dni, 20),
          first_name: clampStr(guardianData.firstName, 100),
          last_name: clampStr(guardianData.lastName, 100),
          phone: clampStr(guardianData.phone || "", 40),
          email: clampStr(guardianData.email?.toLowerCase() || "", 160),
          address: clampStr(guardianData.address || "", 240),
          relationship: guardianData.relationship || "Apoderado",
          occupation: clampOptStr(guardianData.occupation, 120),
          status: guardianData.status || "Activo",
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "guardians");
      const created = rowToGuardian(row);
      setAllGuardians((prev) => [...prev, created]);
      await logAction(
        "CREAR",
        "Padres",
        `Se registró al apoderado ${created.firstName} ${created.lastName}.`,
        created.id
      );
      return created;
    },
    [requireUid, activeTeacherId, getTeacherEmail, logAction]
  );

  const updateGuardian = useCallback(
    async (guardianId: string, data: Partial<Guardian>) => {
      requireUid();
      const patch: Record<string, any> = {};
      if (data.dni !== undefined) patch.dni = clampStr(data.dni, 20);
      if (data.firstName !== undefined) patch.first_name = clampStr(data.firstName, 100);
      if (data.lastName !== undefined) patch.last_name = clampStr(data.lastName, 100);
      if (data.phone !== undefined) patch.phone = clampStr(data.phone, 40);
      if (data.email !== undefined) patch.email = clampStr(data.email.toLowerCase(), 160);
      if (data.address !== undefined) patch.address = clampStr(data.address, 240);
      if (data.relationship !== undefined) patch.relationship = data.relationship;
      if (data.occupation !== undefined) patch.occupation = clampOptStr(data.occupation, 120);
      if (data.status !== undefined) patch.status = data.status;

      const { data: updated, error: err } = await supabase
        .from("guardians")
        .update(patch)
        .eq("id", guardianId)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "guardians");
      const mapped = rowToGuardian(updated);
      setAllGuardians((prev) => prev.map((g) => (g.id === guardianId ? mapped : g)));
      await logAction("EDITAR", "Padres", `Se actualizó el apoderado (${guardianId}).`, guardianId);
    },
    [requireUid, logAction]
  );

  const deleteGuardian = useCallback(
    async (guardianId: string) => {
      requireUid();
      const { error: err } = await supabase.from("guardians").delete().eq("id", guardianId);
      if (err) throw formatSupabaseError(err, "guardians");
      setAllGuardians((prev) => prev.filter((g) => g.id !== guardianId));
      await logAction("ELIMINAR", "Padres", `Se eliminó al apoderado (${guardianId}).`, guardianId);
    },
    [requireUid, logAction]
  );

  const linkStudentGuardian = useCallback(
    async (studentId: string, guardianId: string, isPrimary = false) => {
      const uid = requireUid();
      const student = allStudents.find((s) => s.id === studentId);
      const guardian = allGuardians.find((g) => g.id === guardianId);
      const teacherEmail = getTeacherEmail(student?.teacherId || activeTeacherId || undefined);

      const { data: row, error: err } = await supabase
        .from("student_guardians")
        .upsert(
          {
            id: generateUuid(),
            student_id: studentId,
            guardian_id: guardianId,
            guardian_email: clampOptStr(guardian?.email?.toLowerCase(), 160),
            student_email: clampOptStr(student?.email?.toLowerCase(), 160),
            teacher_email: clampOptStr(teacherEmail, 160),
            is_primary_contact: isPrimary,
            can_pick_up: true,
            owner_uid: uid,
          },
          { onConflict: "student_id,guardian_id" }
        )
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "student_guardians");
      const mapped = rowToStudentGuardian(row);
      setAllStudentGuardians((prev) => {
        const exists = prev.some((r) => r.id === mapped.id);
        return exists ? prev.map((r) => (r.id === mapped.id ? mapped : r)) : [...prev, mapped];
      });
    },
    [requireUid, allStudents, allGuardians, getTeacherEmail, activeTeacherId]
  );

  const addTeacher = useCallback(
    async (teacherData: Omit<Teacher, "id" | "code">) => {
      const uid = requireUid();
      const code = `DOC-${(allTeachers.length + 1).toString().padStart(3, "0")}-${Math.floor(10 + Math.random() * 89)}`;
      const { data: row, error: err } = await supabase
        .from("teachers")
        .insert({
          id: generateUuid(),
          code: clampStr(code, 40),
          dni: clampStr(teacherData.dni, 20),
          first_name: clampStr(teacherData.firstName, 100),
          last_name: clampStr(teacherData.lastName, 100),
          email: clampStr(teacherData.email.toLowerCase(), 160),
          phone: clampStr(teacherData.phone || "", 40),
          specialty: clampStr(teacherData.specialty || "", 120),
          status: teacherData.status || "Activo",
          hire_date: normalizeDateOrNull(teacherData.hireDate) || new Date().toISOString().split("T")[0],
          photo: clampOptStr(teacherData.photo, 500),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "teachers");
      const created = rowToTeacher(row);
      setAllTeachers((prev) => [...prev, created]);
      await logAction(
        "CREAR",
        "Docentes",
        `Se registró al docente ${created.firstName} ${created.lastName} (${created.code}).`,
        created.id
      );
      return created;
    },
    [requireUid, allTeachers.length, logAction]
  );

  const updateTeacher = useCallback(
    async (teacherId: string, data: Partial<Teacher>) => {
      requireUid();
      const patch: Record<string, any> = {};
      if (data.dni !== undefined) patch.dni = clampStr(data.dni, 20);
      if (data.firstName !== undefined) patch.first_name = clampStr(data.firstName, 100);
      if (data.lastName !== undefined) patch.last_name = clampStr(data.lastName, 100);
      if (data.email !== undefined) patch.email = clampStr(data.email.toLowerCase(), 160);
      if (data.phone !== undefined) patch.phone = clampStr(data.phone, 40);
      if (data.specialty !== undefined) patch.specialty = clampStr(data.specialty, 120);
      if (data.status !== undefined) patch.status = data.status;
      if (data.hireDate !== undefined) patch.hire_date = normalizeDateOrNull(data.hireDate);
      if (data.photo !== undefined) patch.photo = clampOptStr(data.photo, 500);

      const { data: updated, error: err } = await supabase
        .from("teachers")
        .update(patch)
        .eq("id", teacherId)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "teachers");
      const mapped = rowToTeacher(updated);
      setAllTeachers((prev) => prev.map((t) => (t.id === teacherId ? mapped : t)));
      await logAction("EDITAR", "Docentes", `Se actualizó el perfil docente (${teacherId}).`, teacherId);
    },
    [requireUid, logAction]
  );

  const deleteTeacher = useCallback(
    async (teacherId: string, hardDelete = false) => {
      requireUid();
      if (hardDelete) {
        const { error: err } = await supabase.from("teachers").delete().eq("id", teacherId);
        if (err) throw formatSupabaseError(err, "teachers");
        setAllTeachers((prev) => prev.filter((t) => t.id !== teacherId));
      } else {
        const { data: updated, error: err } = await supabase
          .from("teachers")
          .update({ status: "Inactivo" })
          .eq("id", teacherId)
          .select("*")
          .single();
        if (err) throw formatSupabaseError(err, "teachers");
        const mapped = rowToTeacher(updated);
        setAllTeachers((prev) => prev.map((t) => (t.id === teacherId ? mapped : t)));
      }
      await logAction("ELIMINAR", "Docentes", `Se dio de baja al docente (${teacherId}).`, teacherId);
    },
    [requireUid, logAction]
  );

  const assignTeacherCourse = useCallback(
    async (teacherId: string, courseId: string, sectionId: string, academicPeriodId?: string) => {
      const uid = requireUid();
      const periodId = await ensureAcademicPeriodId(academicPeriodId);
      const teacherEmail = getTeacherEmail(teacherId);

      const { data: row, error: err } = await supabase
        .from("teacher_assignments")
        .upsert(
          {
            id: generateUuid(),
            teacher_id: teacherId,
            teacher_email: clampOptStr(teacherEmail, 160),
            course_id: courseId,
            section_id: sectionId,
            academic_period_id: periodId,
            owner_uid: uid,
          },
          { onConflict: "teacher_id,course_id,section_id,academic_period_id" }
        )
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "teacher_assignments");
      const mapped = rowToTeacherAssignment(row);
      setAllTeacherAssignments((prev) => {
        const exists = prev.some((a) => a.id === mapped.id);
        return exists ? prev.map((a) => (a.id === mapped.id ? mapped : a)) : [...prev, mapped];
      });
    },
    [requireUid, ensureAcademicPeriodId, getTeacherEmail]
  );

  const removeTeacherAssignment = useCallback(
    async (assignId: string) => {
      requireUid();
      const { error: err } = await supabase.from("teacher_assignments").delete().eq("id", assignId);
      if (err) throw formatSupabaseError(err, "teacher_assignments");
      setAllTeacherAssignments((prev) => prev.filter((a) => a.id !== assignId));
    },
    [requireUid]
  );

  const addGrade = useCallback(
    async (gradeData: Omit<Grade, "id">, explicitTeacherId?: string) => {
      const uid = requireUid();
      const effectiveTeacherId = asUuidOrNull(explicitTeacherId || activeTeacherId || gradeData.teacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);

      const { data: row, error: err } = await supabase
        .from("grades")
        .insert({
          id: generateUuid(),
          level: gradeData.level,
          name: clampStr(gradeData.name, 80),
          sort_order: Number(gradeData.order) || allGrades.length + 1,
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "grades");
      const created = rowToGrade(row);
      setAllGrades((prev) => [...prev, created].sort((a, b) => a.order - b.order));
      return created;
    },
    [requireUid, activeTeacherId, getTeacherEmail, allGrades.length]
  );

  const updateGrade = useCallback(
    async (gradeId: string, data: Partial<Grade>) => {
      requireUid();
      const patch: Record<string, any> = {};
      if (data.level !== undefined) patch.level = data.level;
      if (data.name !== undefined) patch.name = clampStr(data.name, 80);
      if (data.order !== undefined) patch.sort_order = Number(data.order);

      const { data: updated, error: err } = await supabase
        .from("grades")
        .update(patch)
        .eq("id", gradeId)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "grades");
      const mapped = rowToGrade(updated);
      setAllGrades((prev) => prev.map((g) => (g.id === gradeId ? mapped : g)).sort((a, b) => a.order - b.order));
    },
    [requireUid]
  );

  const deleteGrade = useCallback(
    async (gradeId: string) => {
      requireUid();
      const { error: err } = await supabase.from("grades").delete().eq("id", gradeId);
      if (err) throw formatSupabaseError(err, "grades");
      setAllGrades((prev) => prev.filter((g) => g.id !== gradeId));
    },
    [requireUid]
  );

  const addSection = useCallback(
    async (sectionData: Omit<Section, "id">, explicitTeacherId?: string) => {
      const uid = requireUid();
      const effectiveTeacherId = asUuidOrNull(explicitTeacherId || activeTeacherId || sectionData.teacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);
      const periodId = await ensureAcademicPeriodId(sectionData.academicPeriodId);

      const { data: row, error: err } = await supabase
        .from("sections")
        .insert({
          id: generateUuid(),
          grade_id: sectionData.gradeId,
          name: clampStr(sectionData.name, 40),
          capacity: Math.max(1, Number(sectionData.capacity) || 30),
          tutor_teacher_id: asUuidOrNull(sectionData.tutorTeacherId) || effectiveTeacherId,
          academic_period_id: periodId,
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "sections");
      const created = rowToSection(row);
      setAllSections((prev) => [...prev, created]);
      return created;
    },
    [requireUid, activeTeacherId, getTeacherEmail, ensureAcademicPeriodId]
  );

  const updateSection = useCallback(
    async (sectionId: string, data: Partial<Section>) => {
      requireUid();
      const patch: Record<string, any> = {};
      if (data.gradeId !== undefined) patch.grade_id = data.gradeId;
      if (data.name !== undefined) patch.name = clampStr(data.name, 40);
      if (data.capacity !== undefined) patch.capacity = Math.max(1, Number(data.capacity));
      if (data.tutorTeacherId !== undefined) patch.tutor_teacher_id = asUuidOrNull(data.tutorTeacherId);

      const { data: updated, error: err } = await supabase
        .from("sections")
        .update(patch)
        .eq("id", sectionId)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "sections");
      const mapped = rowToSection(updated);
      setAllSections((prev) => prev.map((s) => (s.id === sectionId ? mapped : s)));
    },
    [requireUid]
  );

  const deleteSection = useCallback(
    async (sectionId: string) => {
      requireUid();
      const { error: err } = await supabase.from("sections").delete().eq("id", sectionId);
      if (err) throw formatSupabaseError(err, "sections");
      setAllSections((prev) => prev.filter((s) => s.id !== sectionId));
    },
    [requireUid]
  );

  const addCourse = useCallback(
    async (courseData: Omit<Course, "id">, explicitTeacherId?: string) => {
      const uid = requireUid();
      const effectiveTeacherId = asUuidOrNull(explicitTeacherId || activeTeacherId || courseData.teacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);

      const { data: row, error: err } = await supabase
        .from("courses")
        .insert({
          id: generateUuid(),
          name: clampStr(courseData.name, 120),
          code: clampStr(courseData.code, 40),
          level: courseData.level,
          weekly_hours: Math.max(1, Number(courseData.weeklyHours) || 2),
          color: clampStr(courseData.color || "#2563eb", 40),
          description: clampOptStr(courseData.description, 500),
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "courses");
      const created = rowToCourse(row);
      setAllCourses((prev) => [...prev, created]);
      return created;
    },
    [requireUid, activeTeacherId, getTeacherEmail]
  );

  const updateCourse = useCallback(
    async (courseId: string, data: Partial<Course>) => {
      requireUid();
      const patch: Record<string, any> = {};
      if (data.name !== undefined) patch.name = clampStr(data.name, 120);
      if (data.code !== undefined) patch.code = clampStr(data.code, 40);
      if (data.level !== undefined) patch.level = data.level;
      if (data.weeklyHours !== undefined) patch.weekly_hours = Math.max(1, Number(data.weeklyHours));
      if (data.color !== undefined) patch.color = clampStr(data.color, 40);
      if (data.description !== undefined) patch.description = clampOptStr(data.description, 500);

      const { data: updated, error: err } = await supabase
        .from("courses")
        .update(patch)
        .eq("id", courseId)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "courses");
      const mapped = rowToCourse(updated);
      setAllCourses((prev) => prev.map((c) => (c.id === courseId ? mapped : c)));
    },
    [requireUid]
  );

  const deleteCourse = useCallback(
    async (courseId: string) => {
      requireUid();
      const { error: err } = await supabase.from("courses").delete().eq("id", courseId);
      if (err) throw formatSupabaseError(err, "courses");
      setAllCourses((prev) => prev.filter((c) => c.id !== courseId));
    },
    [requireUid]
  );

  const addAcademicPeriod = useCallback(
    async (periodData: Omit<AcademicPeriod, "id">) => {
      const uid = requireUid();
      const { data: row, error: err } = await supabase
        .from("academic_periods")
        .insert({
          id: generateUuid(),
          year: Number(periodData.year) || new Date().getFullYear(),
          name: clampStr(periodData.name, 120),
          start_date: normalizeDateOrNull(periodData.startDate) || `${periodData.year}-03-01`,
          end_date: normalizeDateOrNull(periodData.endDate) || `${periodData.year}-12-20`,
          is_current: Boolean(periodData.isCurrent),
          status: periodData.status || "Activo",
          teacher_id: asUuidOrNull(periodData.teacherId),
          is_shared: true,
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "academic_periods");
      const created = rowToAcademicPeriod(row);
      setAcademicPeriods((prev) => [created, ...prev]);
      return created;
    },
    [requireUid]
  );

  const updateAcademicPeriod = useCallback(
    async (periodId: string, data: Partial<AcademicPeriod>) => {
      requireUid();
      const patch: Record<string, any> = {};
      if (data.year !== undefined) patch.year = Number(data.year);
      if (data.name !== undefined) patch.name = clampStr(data.name, 120);
      if (data.startDate !== undefined) patch.start_date = normalizeDateOrNull(data.startDate);
      if (data.endDate !== undefined) patch.end_date = normalizeDateOrNull(data.endDate);
      if (data.isCurrent !== undefined) patch.is_current = Boolean(data.isCurrent);
      if (data.status !== undefined) patch.status = data.status;

      const { data: updated, error: err } = await supabase
        .from("academic_periods")
        .update(patch)
        .eq("id", periodId)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "academic_periods");
      const mapped = rowToAcademicPeriod(updated);
      setAcademicPeriods((prev) => prev.map((p) => (p.id === periodId ? mapped : p)));
    },
    [requireUid]
  );

  const enrollStudent = useCallback(
    async (data: {
      studentId: string;
      academicPeriodId: string;
      gradeId: string;
      sectionId: string;
      remarks?: string;
      teacherId?: string;
    }) => {
      const uid = requireUid();
      const periodId = await ensureAcademicPeriodId(data.academicPeriodId);
      const effectiveTeacherId = asUuidOrNull(data.teacherId || activeTeacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);
      const currentYear = new Date().getFullYear();
      const enrCode = `MAT-${currentYear}-${(allEnrollments.length + 1).toString().padStart(3, "0")}-${Math.floor(10 + Math.random() * 89)}`;

      const { data: row, error: err } = await supabase
        .from("enrollments")
        .insert({
          id: generateUuid(),
          student_id: data.studentId,
          academic_period_id: periodId,
          grade_id: data.gradeId,
          section_id: data.sectionId,
          enrollment_code: clampStr(enrCode, 40),
          enrollment_date: new Date().toISOString().split("T")[0],
          status: "Matriculado",
          remarks: clampOptStr(data.remarks, 500),
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "enrollments");
      const created = rowToEnrollment(row);
      setAllEnrollments((prev) => [...prev, created]);
      await logAction("MATRÍCULA", "Matrícula", `Se matriculó al estudiante con código ${created.enrollmentCode}.`, created.id);
      return created;
    },
    [requireUid, ensureAcademicPeriodId, activeTeacherId, getTeacherEmail, allEnrollments.length, logAction]
  );

  const updateEnrollmentStatus = useCallback(
    async (enrId: string, status: Enrollment["status"], remarks?: string) => {
      requireUid();
      const patch: Record<string, any> = { status };
      if (remarks !== undefined) patch.remarks = clampOptStr(remarks, 500);

      const { data: updated, error: err } = await supabase
        .from("enrollments")
        .update(patch)
        .eq("id", enrId)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "enrollments");
      const mapped = rowToEnrollment(updated);
      setAllEnrollments((prev) => prev.map((e) => (e.id === enrId ? mapped : e)));
    },
    [requireUid]
  );

  const recordAttendance = useCallback(
    async (record: Omit<AttendanceRecord, "id">) => {
      const uid = requireUid();
      const effectiveTeacherId = asUuidOrNull(record.teacherId || record.recordedByTeacherId || activeTeacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);
      const student = allStudents.find((s) => s.id === record.studentId);
      const rel = allStudentGuardians.find((sg) => sg.studentId === record.studentId);
      const guardian = rel ? allGuardians.find((g) => g.id === rel.guardianId) : undefined;

      const { data: row, error: err } = await supabase
        .from("attendances")
        .insert({
          id: generateUuid(),
          student_id: record.studentId,
          section_id: record.sectionId,
          course_id: asUuidOrNull(record.courseId),
          date: normalizeDateOrNull(record.date) || new Date().toISOString().split("T")[0],
          status: record.status,
          recorded_by_teacher_id: asUuidOrNull(record.recordedByTeacherId) || effectiveTeacherId,
          recorded_at: record.recordedAt || new Date().toISOString(),
          remarks: clampOptStr(record.remarks, 500),
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          student_email: clampOptStr(student?.email?.toLowerCase(), 160),
          guardian_email: clampOptStr(guardian?.email?.toLowerCase(), 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "attendances");
      setAllAttendances((prev) => [...prev, rowToAttendance(row)]);
    },
    [requireUid, activeTeacherId, getTeacherEmail, allStudents, allStudentGuardians, allGuardians]
  );

  const bulkRecordAttendance = useCallback(
    async (
      sectionId: string,
      date: string,
      records: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>,
      teacherId?: string,
      courseId?: string
    ) => {
      const uid = requireUid();
      const effectiveTeacherId = asUuidOrNull(teacherId || activeTeacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);
      const validCourseId = asUuidOrNull(courseId);
      const cleanDate = normalizeDateOrNull(date) || new Date().toISOString().split("T")[0];
      const nowIso = new Date().toISOString();

      const rowsToInsert: any[] = [];
      const updatePromises: Promise<any>[] = [];

      for (const rec of records) {
        const existing = allAttendances.find(
          (a) =>
            a.studentId === rec.studentId &&
            a.sectionId === sectionId &&
            a.date === cleanDate &&
            (validCourseId ? a.courseId === validCourseId : !a.courseId)
        );

        if (existing) {
          updatePromises.push(
            Promise.resolve(
              supabase
                .from("attendances")
                .update({
                  status: rec.status,
                  remarks: clampOptStr(rec.remarks, 500),
                  recorded_at: nowIso,
                })
                .eq("id", existing.id)
                .select("*")
                .single()
            )
          );
        } else {
          const student = allStudents.find((s) => s.id === rec.studentId);
          const rel = allStudentGuardians.find((sg) => sg.studentId === rec.studentId);
          const guardian = rel ? allGuardians.find((g) => g.id === rel.guardianId) : undefined;

          rowsToInsert.push({
            id: generateUuid(),
            student_id: rec.studentId,
            section_id: sectionId,
            course_id: validCourseId,
            date: cleanDate,
            status: rec.status,
            recorded_by_teacher_id: effectiveTeacherId,
            recorded_at: nowIso,
            remarks: clampOptStr(rec.remarks, 500),
            teacher_id: effectiveTeacherId,
            teacher_email: clampOptStr(teacherEmail, 160),
            student_email: clampOptStr(student?.email?.toLowerCase(), 160),
            guardian_email: clampOptStr(guardian?.email?.toLowerCase(), 160),
            owner_uid: uid,
          });
        }
      }

      const updatedResults = await Promise.all(updatePromises);
      for (const res of updatedResults) {
        if (res.error) throw formatSupabaseError(res.error, "attendances");
      }

      let insertedRows: AttendanceRecord[] = [];
      if (rowsToInsert.length > 0) {
        const { data: insData, error: insErr } = await supabase
          .from("attendances")
          .insert(rowsToInsert)
          .select("*");
        if (insErr) throw formatSupabaseError(insErr, "attendances");
        insertedRows = (insData || []).map(rowToAttendance);
      }

      const updatedMap = new Map<string, AttendanceRecord>();
      updatedResults.forEach((res) => {
        if (res.data) {
          const mapped = rowToAttendance(res.data);
          updatedMap.set(mapped.id, mapped);
        }
      });

      setAllAttendances((prev) => [
        ...prev.map((a) => updatedMap.get(a.id) || a),
        ...insertedRows,
      ]);

      await logAction(
        "ASISTENCIA",
        "Asistencia",
        `Se registró la asistencia de ${records.length} estudiante(s) para el ${cleanDate}.`,
        sectionId
      );
    },
    [
      requireUid,
      activeTeacherId,
      getTeacherEmail,
      allAttendances,
      allStudents,
      allStudentGuardians,
      allGuardians,
      logAction,
    ]
  );

  const submitJustification = useCallback(
    async (
      justificationData: Omit<Justification, "id" | "status" | "dateSubmitted">,
      explicitTeacherId?: string
    ) => {
      const uid = requireUid();
      const effectiveTeacherId = asUuidOrNull(explicitTeacherId || activeTeacherId || justificationData.teacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);
      const student = allStudents.find((s) => s.id === justificationData.studentId);
      const guardian = justificationData.guardianId
        ? allGuardians.find((g) => g.id === justificationData.guardianId)
        : undefined;

      const { data: row, error: err } = await supabase
        .from("justifications")
        .insert({
          id: generateUuid(),
          attendance_id: asUuidOrNull(justificationData.attendanceId),
          student_id: justificationData.studentId,
          guardian_id: asUuidOrNull(justificationData.guardianId),
          type: justificationData.type,
          reason: clampStr(justificationData.reason, 1000),
          document_url: clampOptStr(justificationData.documentUrl, 500),
          document_name: clampOptStr(justificationData.documentName, 200),
          date_submitted: new Date().toISOString().split("T")[0],
          target_date:
            normalizeDateOrNull(justificationData.targetDate || justificationData.date) ||
            new Date().toISOString().split("T")[0],
          status: "Pendiente",
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          student_email: clampOptStr(student?.email?.toLowerCase(), 160),
          guardian_email: clampOptStr(guardian?.email?.toLowerCase(), 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "justifications");
      const created = rowToJustification(row);
      setAllJustifications((prev) => [...prev, created]);
      await logAction(
        "CREAR",
        "Justificaciones",
        `Se envió una justificación (${created.type}) para el ${created.targetDate}.`,
        created.id
      );
      return created;
    },
    [requireUid, activeTeacherId, getTeacherEmail, allStudents, allGuardians, logAction]
  );

  const reviewJustification = useCallback(
    async (
      justId: string,
      status: "Aprobado" | "Rechazado",
      reviewNotes?: string,
      reviewedBy?: string
    ) => {
      requireUid();
      const target = allJustifications.find((j) => j.id === justId);
      const { data: updated, error: err } = await supabase
        .from("justifications")
        .update({
          status,
          review_notes: clampOptStr(reviewNotes, 1000),
          reviewed_by: clampOptStr(reviewedBy || "Dirección", 160),
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", justId)
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "justifications");
      const mapped = rowToJustification(updated);
      setAllJustifications((prev) => prev.map((j) => (j.id === justId ? mapped : j)));

      if (status === "Aprobado" && target) {
        const matchingAtt = allAttendances.find(
          (a) =>
            (target.attendanceId && a.id === target.attendanceId) ||
            (a.studentId === target.studentId && a.date === target.targetDate)
        );
        if (matchingAtt) {
          const { data: attUpdated } = await supabase
            .from("attendances")
            .update({
              status: "PERMISO",
              remarks: clampOptStr(`Justificación aprobada: ${target.type}`, 500),
            })
            .eq("id", matchingAtt.id)
            .select("*")
            .single();
          if (attUpdated) {
            const attMapped = rowToAttendance(attUpdated);
            setAllAttendances((prev) => prev.map((a) => (a.id === matchingAtt.id ? attMapped : a)));
          }
        }
      }

      await logAction(
        "EDITAR",
        "Justificaciones",
        `Se marcó la justificación (${justId}) como ${status}.`,
        justId
      );
    },
    [requireUid, allJustifications, allAttendances, logAction]
  );

  const recordGrade = useCallback(
    async (record: Omit<GradeRecord, "id">) => {
      const uid = requireUid();
      const periodId = await ensureAcademicPeriodId(record.academicPeriodId);
      const effectiveTeacherId = asUuidOrNull(record.teacherId || activeTeacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);
      const student = allStudents.find((s) => s.id === record.studentId);
      const rel = allStudentGuardians.find((sg) => sg.studentId === record.studentId);
      const guardian = rel ? allGuardians.find((g) => g.id === rel.guardianId) : undefined;

      const { data: row, error: err } = await supabase
        .from("grade_records")
        .insert({
          id: generateUuid(),
          student_id: record.studentId,
          course_id: record.courseId,
          section_id: record.sectionId,
          academic_period_id: periodId,
          term: record.term,
          competency: clampStr(record.competency, 240),
          scale_type: record.scaleType || "Literal",
          literal_score: record.literalScore || null,
          numeric_score: record.numericScore ?? null,
          remarks: clampOptStr(record.remarks, 500),
          date_recorded: normalizeDateOrNull(record.dateRecorded) || new Date().toISOString().split("T")[0],
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          student_email: clampOptStr(student?.email?.toLowerCase(), 160),
          guardian_email: clampOptStr(guardian?.email?.toLowerCase(), 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "grade_records");
      setAllGradeRecords((prev) => [...prev, rowToGradeRecord(row)]);
    },
    [requireUid, ensureAcademicPeriodId, activeTeacherId, getTeacherEmail, allStudents, allStudentGuardians, allGuardians]
  );

  const bulkRecordGrades = useCallback(
    async (
      courseId: string,
      sectionId: string,
      term: GradeRecord["term"],
      competency: string,
      records: Array<{ studentId: string; literalScore: LiteralScore; numericScore: number; remarks?: string }>,
      teacherId?: string,
      academicPeriodId?: string
    ) => {
      const uid = requireUid();
      const periodId = await ensureAcademicPeriodId(academicPeriodId);
      const effectiveTeacherId = asUuidOrNull(teacherId || activeTeacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);
      const today = new Date().toISOString().split("T")[0];

      const rowsToInsert: any[] = [];
      const updatePromises: Promise<any>[] = [];

      for (const rec of records) {
        const existing = allGradeRecords.find(
          (gr) =>
            gr.studentId === rec.studentId &&
            gr.courseId === courseId &&
            gr.sectionId === sectionId &&
            gr.term === term &&
            gr.competency === competency
        );

        if (existing) {
          updatePromises.push(
            Promise.resolve(
              supabase
                .from("grade_records")
                .update({
                  literal_score: rec.literalScore,
                  numeric_score: rec.numericScore,
                  remarks: clampOptStr(rec.remarks, 500),
                  date_recorded: today,
                })
                .eq("id", existing.id)
                .select("*")
                .single()
            )
          );
        } else {
          const student = allStudents.find((s) => s.id === rec.studentId);
          const rel = allStudentGuardians.find((sg) => sg.studentId === rec.studentId);
          const guardian = rel ? allGuardians.find((g) => g.id === rel.guardianId) : undefined;

          rowsToInsert.push({
            id: generateUuid(),
            student_id: rec.studentId,
            course_id: courseId,
            section_id: sectionId,
            academic_period_id: periodId,
            term,
            competency: clampStr(competency, 240),
            scale_type: "Literal",
            literal_score: rec.literalScore,
            numeric_score: rec.numericScore,
            remarks: clampOptStr(rec.remarks, 500),
            date_recorded: today,
            teacher_id: effectiveTeacherId,
            teacher_email: clampOptStr(teacherEmail, 160),
            student_email: clampOptStr(student?.email?.toLowerCase(), 160),
            guardian_email: clampOptStr(guardian?.email?.toLowerCase(), 160),
            owner_uid: uid,
          });
        }
      }

      const updatedResults = await Promise.all(updatePromises);
      for (const res of updatedResults) {
        if (res.error) throw formatSupabaseError(res.error, "grade_records");
      }

      let insertedRows: GradeRecord[] = [];
      if (rowsToInsert.length > 0) {
        const { data: insData, error: insErr } = await supabase
          .from("grade_records")
          .insert(rowsToInsert)
          .select("*");
        if (insErr) throw formatSupabaseError(insErr, "grade_records");
        insertedRows = (insData || []).map(rowToGradeRecord);
      }

      const updatedMap = new Map<string, GradeRecord>();
      updatedResults.forEach((res) => {
        if (res.data) {
          const mapped = rowToGradeRecord(res.data);
          updatedMap.set(mapped.id, mapped);
        }
      });

      setAllGradeRecords((prev) => [
        ...prev.map((g) => updatedMap.get(g.id) || g),
        ...insertedRows,
      ]);

      await logAction(
        "CALIFICACIÓN",
        "Calificaciones",
        `Se registraron ${records.length} calificación(es) para ${term} (${competency}).`,
        courseId
      );
    },
    [
      requireUid,
      ensureAcademicPeriodId,
      activeTeacherId,
      getTeacherEmail,
      allGradeRecords,
      allStudents,
      allStudentGuardians,
      allGuardians,
      logAction,
    ]
  );

  const addSchedule = useCallback(
    async (
      scheduleData: Omit<ScheduleItem, "id" | "academicPeriodId"> & {
        academicPeriodId?: string;
        teacherId?: string;
      }
    ) => {
      const uid = requireUid();
      const periodId = await ensureAcademicPeriodId(scheduleData.academicPeriodId);
      const effectiveTeacherId = asUuidOrNull(scheduleData.teacherId || activeTeacherId) || allTeachers[0]?.id;
      if (!effectiveTeacherId) {
        throw new Error("Registre al menos un docente antes de asignar bloques de horario.");
      }
      const teacherEmail = getTeacherEmail(effectiveTeacherId);

      const { data: row, error: err } = await supabase
        .from("schedules")
        .insert({
          id: generateUuid(),
          academic_period_id: periodId,
          section_id: scheduleData.sectionId,
          course_id: scheduleData.courseId,
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          day_of_week: scheduleData.dayOfWeek,
          start_time: normalizeTimeOrNull(scheduleData.startTime) || "08:00:00",
          end_time: normalizeTimeOrNull(scheduleData.endTime) || "09:30:00",
          classroom: clampStr(scheduleData.classroom, 80),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "schedules");
      const created = rowToSchedule(row);
      setAllSchedules((prev) => [...prev, created]);
      return created;
    },
    [requireUid, ensureAcademicPeriodId, activeTeacherId, allTeachers, getTeacherEmail]
  );

  const deleteSchedule = useCallback(
    async (schedId: string) => {
      requireUid();
      const { error: err } = await supabase.from("schedules").delete().eq("id", schedId);
      if (err) throw formatSupabaseError(err, "schedules");
      setAllSchedules((prev) => prev.filter((s) => s.id !== schedId));
    },
    [requireUid]
  );

  const addAnnouncement = useCallback(
    async (announcementData: Omit<Announcement, "id" | "publishedAt">, explicitTeacherId?: string) => {
      const uid = requireUid();
      const effectiveTeacherId = asUuidOrNull(explicitTeacherId || activeTeacherId || announcementData.teacherId);
      const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);

      const { data: row, error: err } = await supabase
        .from("announcements")
        .insert({
          id: generateUuid(),
          title: clampStr(announcementData.title, 200),
          content: clampStr(announcementData.content, 4000),
          target_role: announcementData.targetRole || "all",
          target_section_id: asUuidOrNull(announcementData.targetSectionId),
          priority: announcementData.priority || "Media",
          published_at: new Date().toISOString(),
          author_name: clampStr(announcementData.authorName, 160),
          author_role: clampStr(announcementData.authorRole, 80),
          expires_at: normalizeDateOrNull(announcementData.expiresAt),
          teacher_id: effectiveTeacherId,
          teacher_email: clampOptStr(teacherEmail, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "announcements");
      const created = rowToAnnouncement(row);
      setAllAnnouncements((prev) => [created, ...prev]);
      await logAction("CREAR", "Comunicados", `Se publicó el comunicado "${created.title}".`, created.id);
      return created;
    },
    [requireUid, activeTeacherId, getTeacherEmail, logAction]
  );

  const deleteAnnouncement = useCallback(
    async (annId: string) => {
      requireUid();
      const { error: err } = await supabase.from("announcements").delete().eq("id", annId);
      if (err) throw formatSupabaseError(err, "announcements");
      setAllAnnouncements((prev) => prev.filter((a) => a.id !== annId));
      await logAction("ELIMINAR", "Comunicados", `Se eliminó el comunicado (${annId}).`, annId);
    },
    [requireUid, logAction]
  );

  const updateInstitution = useCallback(
    async (data: Partial<Institution>) => {
      const uid = requireUid();
      const existingInst = rawInstitutions.find((inst) =>
        activeTeacherId ? inst.teacherId === activeTeacherId : !inst.teacherId
      );

      if (existingInst && asUuidOrNull(existingInst.id)) {
        const patch: Record<string, any> = {};
        if (data.name !== undefined) patch.name = clampStr(data.name, 200);
        if (data.modularCode !== undefined) patch.modular_code = clampStr(data.modularCode, 40);
        if (data.ugel !== undefined) patch.ugel = clampStr(data.ugel, 120);
        if (data.address !== undefined) patch.address = clampStr(data.address, 240);
        if (data.phone !== undefined) patch.phone = clampStr(data.phone, 40);
        if (data.email !== undefined) patch.email = clampStr(data.email.toLowerCase(), 160);
        if (data.principalName !== undefined) patch.principal_name = clampStr(data.principalName, 160);
        if (data.ruc !== undefined) patch.ruc = clampOptStr(data.ruc, 20);
        if (data.logoUrl !== undefined) patch.logo_url = clampOptStr(data.logoUrl, 500);
        if (data.currentAcademicPeriodId !== undefined) {
          patch.current_academic_period_id = asUuidOrNull(data.currentAcademicPeriodId);
        }

        const { data: updated, error: err } = await supabase
          .from("institutions")
          .update(patch)
          .eq("id", existingInst.id)
          .select("*")
          .single();
        if (err) throw formatSupabaseError(err, "institutions");
        const mapped = rowToInstitution(updated);
        setRawInstitutions((prev) => prev.map((i) => (i.id === existingInst.id ? mapped : i)));
      } else {
        const effectiveTeacherId = asUuidOrNull(activeTeacherId);
        const teacherEmail = getTeacherEmail(effectiveTeacherId || undefined);
        const { data: createdRow, error: err } = await supabase
          .from("institutions")
          .insert({
            id: generateUuid(),
            name: clampStr(data.name || defaultInstitution.name, 200),
            modular_code: clampStr(data.modularCode || "", 40),
            ugel: clampStr(data.ugel || "", 120),
            address: clampStr(data.address || "", 240),
            phone: clampStr(data.phone || "", 40),
            email: clampStr((data.email || defaultInstitution.email).toLowerCase(), 160),
            principal_name: clampStr(data.principalName || defaultInstitution.principalName, 160),
            ruc: clampOptStr(data.ruc, 20),
            logo_url: clampOptStr(data.logoUrl, 500),
            current_academic_period_id: asUuidOrNull(data.currentAcademicPeriodId),
            teacher_id: effectiveTeacherId,
            teacher_email: clampOptStr(teacherEmail, 160),
            is_shared: !effectiveTeacherId,
            owner_uid: uid,
          })
          .select("*")
          .single();
        if (err) throw formatSupabaseError(err, "institutions");
        setRawInstitutions((prev) => [...prev, rowToInstitution(createdRow)]);
      }

      await logAction("EDITAR", "Institución", "Se actualizaron los datos institucionales.");
    },
    [requireUid, rawInstitutions, activeTeacherId, getTeacherEmail, logAction]
  );

  const addObservation = useCallback(
    async (observation: Omit<StudentObservation, "id">): Promise<StudentObservation> => {
      const uid = requireUid();
      const effectiveTeacherId = asUuidOrNull(observation.teacherId || activeTeacherId);
      const { data: row, error: err } = await supabase
        .from("observations")
        .insert({
          id: generateUuid(),
          student_id: observation.studentId,
          teacher_id: effectiveTeacherId,
          date: normalizeDateOrNull(observation.date) || new Date().toISOString().split("T")[0],
          type: observation.type || "Académico",
          title: clampStr(observation.title, 160),
          description: clampStr(observation.description, 1500),
          action_taken: clampOptStr(observation.actionTaken, 500),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "observations");
      const created = rowToObservation(row);
      setObservations((prev) => [created, ...prev]);
      await logAction(
        "CREAR",
        "Observaciones",
        `Se registró observación "${created.title}" (${created.type}).`,
        created.id
      );
      return created;
    },
    [requireUid, activeTeacherId, logAction]
  );

  const deleteObservation = useCallback(
    async (id: string) => {
      requireUid();
      const { error: err } = await supabase.from("observations").delete().eq("id", id);
      if (err) throw formatSupabaseError(err, "observations");
      setObservations((prev) => prev.filter((o) => o.id !== id));
      await logAction("ELIMINAR", "Observaciones", `Se eliminó la observación (${id}).`, id);
    },
    [requireUid, logAction]
  );

  const resetDatabaseToSeed = useCallback(async () => {
    requireUid();
    // Delete in strict FK-safe order (children -> parents)
    const tablesToClear = [
      "justifications",
      "attendances",
      "grade_records",
      "schedules",
      "observations",
      "notifications",
      "announcements",
      "enrollments",
      "student_guardians",
      "teacher_assignments",
      "students",
      "guardians",
      "sections",
      "courses",
      "grades",
      "teachers",
      "institutions",
      "academic_periods",
    ] as const;

    for (const tbl of tablesToClear) {
      const { error: delErr } = await supabase
        .from(tbl)
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      if (delErr) {
        throw formatSupabaseError(delErr, tbl);
      }
    }

    await fetchAllCoreTables(false);
    await logAction("ELIMINAR", "Sistema", "Se reinició la base de datos escolar a estado limpio.");
  }, [requireUid, fetchAllCoreTables, logAction]);

  const contextValue = useMemo<SchoolDatabaseContextType>(
    () => ({
      institution,
      academicPeriods,
      grades,
      sections,
      courses,
      teachers,
      teacherAssignments,
      students,
      guardians,
      studentGuardians,
      enrollments,
      attendances,
      justifications,
      gradeRecords,
      schedules,
      observations,
      announcements,
      notifications,
      auditLogs,
      isLoading,
      error,

      activeTeacherId,
      setActiveTeacherId,
      allGrades,
      allSections,
      allCourses,
      allStudents,
      allGuardians,
      allEnrollments,
      allAttendances,
      allGradeRecords,
      allSchedules,
      allTeachers,

      addStudent,
      updateStudent,
      deleteStudent,
      addGuardian,
      updateGuardian,
      deleteGuardian,
      linkStudentGuardian,
      addTeacher,
      updateTeacher,
      deleteTeacher,
      assignTeacherCourse,
      removeTeacherAssignment,
      addGrade,
      updateGrade,
      deleteGrade,
      addSection,
      updateSection,
      deleteSection,
      addCourse,
      updateCourse,
      deleteCourse,
      addAcademicPeriod,
      updateAcademicPeriod,
      enrollStudent,
      updateEnrollmentStatus,
      recordAttendance,
      bulkRecordAttendance,
      submitJustification,
      reviewJustification,
      recordGrade,
      bulkRecordGrades,
      addSchedule,
      deleteSchedule,
      addAnnouncement,
      deleteAnnouncement,
      addObservation,
      deleteObservation,
      updateInstitution,
      logAction,
      resetDatabaseToSeed,
    }),
    [
      institution,
      academicPeriods,
      grades,
      sections,
      courses,
      teachers,
      teacherAssignments,
      students,
      guardians,
      studentGuardians,
      enrollments,
      attendances,
      justifications,
      gradeRecords,
      schedules,
      observations,
      announcements,
      notifications,
      auditLogs,
      isLoading,
      error,
      activeTeacherId,
      allGrades,
      allSections,
      allCourses,
      allStudents,
      allGuardians,
      allEnrollments,
      allAttendances,
      allGradeRecords,
      allSchedules,
      allTeachers,
      addStudent,
      updateStudent,
      deleteStudent,
      addGuardian,
      updateGuardian,
      deleteGuardian,
      linkStudentGuardian,
      addTeacher,
      updateTeacher,
      deleteTeacher,
      assignTeacherCourse,
      removeTeacherAssignment,
      addGrade,
      updateGrade,
      deleteGrade,
      addSection,
      updateSection,
      deleteSection,
      addCourse,
      updateCourse,
      deleteCourse,
      addAcademicPeriod,
      updateAcademicPeriod,
      enrollStudent,
      updateEnrollmentStatus,
      recordAttendance,
      bulkRecordAttendance,
      submitJustification,
      reviewJustification,
      recordGrade,
      bulkRecordGrades,
      addSchedule,
      deleteSchedule,
      addAnnouncement,
      deleteAnnouncement,
      addObservation,
      deleteObservation,
      updateInstitution,
      logAction,
      resetDatabaseToSeed,
    ]
  );

  return (
    <SchoolDatabaseContext.Provider value={contextValue}>
      {children}
    </SchoolDatabaseContext.Provider>
  );
};

export const useSchoolDatabase = () => {
  const context = useContext(SchoolDatabaseContext);
  if (!context) {
    throw new Error("useSchoolDatabase must be used within a SchoolDatabaseProvider");
  }
  return context;
};
