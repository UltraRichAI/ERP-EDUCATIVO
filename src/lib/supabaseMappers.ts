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
  StudentFee,
  PaymentReceipt,
  SchoolExpense,
  AdmissionApplicant,
  StaffPayrollItem,
  StaffAttendanceLog,
  AssetInventoryItem,
  LibraryBook,
  LibraryLoan,
  SchoolSupplyItem,
  StudentMedicalRecord,
  InfirmaryAttention,
  PsychopedagogyCase,
  SiagieOfficialReport,
} from "../types";

function shortTime(val: string | null | undefined): string {
  if (!val) return "";
  return String(val).slice(0, 5);
}

function toNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export const rowToInstitution = (r: any): Institution => ({
  id: r.id,
  name: r.name || "",
  modularCode: r.modular_code || "",
  ugel: r.ugel || "",
  address: r.address || "",
  phone: r.phone || "",
  email: r.email || "",
  principalName: r.principal_name || "",
  ruc: r.ruc || undefined,
  logoUrl: r.logo_url || undefined,
  currentAcademicPeriodId: r.current_academic_period_id || "",
  teacherId: r.teacher_id || undefined,
});

export const rowToAcademicPeriod = (r: any): AcademicPeriod => ({
  id: r.id,
  year: toNum(r.year, new Date().getFullYear()),
  name: r.name || "",
  startDate: r.start_date || "",
  endDate: r.end_date || "",
  isCurrent: Boolean(r.is_current),
  status: r.status || "Activo",
  teacherId: r.teacher_id || undefined,
});

export const rowToGrade = (r: any): Grade => ({
  id: r.id,
  level: r.level || "Primaria",
  name: r.name || "",
  order: toNum(r.sort_order, 1),
  teacherId: r.teacher_id || undefined,
});

export const rowToSection = (r: any): Section => ({
  id: r.id,
  gradeId: r.grade_id,
  name: r.name || "",
  capacity: toNum(r.capacity, 30),
  tutorTeacherId: r.tutor_teacher_id || undefined,
  academicPeriodId: r.academic_period_id,
  teacherId: r.teacher_id || undefined,
});

export const rowToCourse = (r: any): Course => ({
  id: r.id,
  name: r.name || "",
  code: r.code || "",
  level: r.level || "Primaria",
  weeklyHours: toNum(r.weekly_hours, 2),
  color: r.color || "#2563eb",
  description: r.description || undefined,
  teacherId: r.teacher_id || undefined,
});

export const rowToTeacher = (r: any): Teacher => ({
  id: r.id,
  code: r.code || "",
  dni: r.dni || "",
  firstName: r.first_name || "",
  lastName: r.last_name || "",
  email: r.email || "",
  phone: r.phone || "",
  specialty: r.specialty || "",
  status: r.status || "Activo",
  hireDate: r.hire_date || "",
  photo: r.photo || undefined,
});

export const rowToTeacherAssignment = (r: any): TeacherAssignment => ({
  id: r.id,
  teacherId: r.teacher_id,
  courseId: r.course_id,
  sectionId: r.section_id,
  academicPeriodId: r.academic_period_id,
});

export const rowToStudent = (r: any): Student => ({
  id: r.id,
  studentCode: r.student_code || "",
  dni: r.dni || "",
  firstName: r.first_name || "",
  lastName: r.last_name || "",
  birthDate: r.birth_date || "",
  gender: r.gender === "F" ? "F" : "M",
  address: r.address || "",
  phone: r.phone || undefined,
  email: r.email || undefined,
  status: r.status || "Activo",
  photo: r.photo || undefined,
  bloodType: r.blood_type || undefined,
  emergencyContact: r.emergency_contact || undefined,
  notes: r.notes || undefined,
  teacherId: r.teacher_id || undefined,
});

export const rowToGuardian = (r: any): Guardian => ({
  id: r.id,
  dni: r.dni || "",
  firstName: r.first_name || "",
  lastName: r.last_name || "",
  phone: r.phone || "",
  email: r.email || "",
  address: r.address || "",
  relationship: r.relationship || "Apoderado",
  occupation: r.occupation || undefined,
  status: r.status || "Activo",
  teacherId: r.teacher_id || undefined,
});

export const rowToStudentGuardian = (r: any): StudentGuardianRelation => ({
  id: r.id,
  studentId: r.student_id,
  guardianId: r.guardian_id,
  isPrimaryContact: Boolean(r.is_primary_contact),
  canPickUp: Boolean(r.can_pick_up),
});

export const rowToEnrollment = (r: any): Enrollment => ({
  id: r.id,
  studentId: r.student_id,
  academicPeriodId: r.academic_period_id,
  gradeId: r.grade_id,
  sectionId: r.section_id,
  enrollmentCode: r.enrollment_code || "",
  enrollmentDate: r.enrollment_date || "",
  status: r.status || "Matriculado",
  remarks: r.remarks || undefined,
  teacherId: r.teacher_id || undefined,
});

export const rowToAttendance = (r: any): AttendanceRecord => ({
  id: r.id,
  studentId: r.student_id,
  sectionId: r.section_id,
  courseId: r.course_id || undefined,
  date: r.date || "",
  status: r.status || "PRESENTE",
  recordedByTeacherId: r.recorded_by_teacher_id || "admin",
  recordedAt: r.recorded_at || r.created_at || "",
  remarks: r.remarks || undefined,
  teacherId: r.teacher_id || undefined,
});

export const rowToJustification = (r: any): Justification => ({
  id: r.id,
  attendanceId: r.attendance_id || undefined,
  studentId: r.student_id,
  guardianId: r.guardian_id || undefined,
  type: r.type || "Otro",
  reason: r.reason || "",
  documentUrl: r.document_url || undefined,
  documentName: r.document_name || undefined,
  dateSubmitted: r.date_submitted || "",
  createdAt: r.created_at || undefined,
  targetDate: r.target_date || "",
  date: r.target_date || undefined,
  status: r.status || "Pendiente",
  reviewedBy: r.reviewed_by || undefined,
  reviewNotes: r.review_notes || undefined,
  reviewedAt: r.reviewed_at || undefined,
  teacherId: r.teacher_id || undefined,
});

export const rowToGradeRecord = (r: any): GradeRecord => ({
  id: r.id,
  studentId: r.student_id,
  courseId: r.course_id,
  sectionId: r.section_id,
  academicPeriodId: r.academic_period_id,
  term: r.term || "Bimestre I",
  competency: r.competency || "",
  scaleType: r.scale_type || "Literal",
  literalScore: r.literal_score || undefined,
  numericScore: r.numeric_score !== null && r.numeric_score !== undefined ? toNum(r.numeric_score) : undefined,
  remarks: r.remarks || undefined,
  dateRecorded: r.date_recorded || "",
  teacherId: r.teacher_id || "admin",
});

export const rowToSchedule = (r: any): ScheduleItem => ({
  id: r.id,
  academicPeriodId: r.academic_period_id,
  sectionId: r.section_id,
  courseId: r.course_id,
  teacherId: r.teacher_id,
  dayOfWeek: r.day_of_week || "Lunes",
  startTime: shortTime(r.start_time),
  endTime: shortTime(r.end_time),
  classroom: r.classroom || "",
});

export const rowToObservation = (r: any): StudentObservation => ({
  id: r.id,
  studentId: r.student_id,
  teacherId: r.teacher_id || "admin",
  date: r.date || "",
  type: r.type || "Académico",
  title: r.title || "",
  description: r.description || "",
  actionTaken: r.action_taken || undefined,
});

export const rowToAnnouncement = (r: any): Announcement => ({
  id: r.id,
  title: r.title || "",
  content: r.content || "",
  targetRole: r.target_role || "all",
  targetSectionId: r.target_section_id || undefined,
  priority: r.priority || "Media",
  publishedAt: r.published_at || r.created_at || "",
  authorName: r.author_name || "",
  authorRole: r.author_role || "",
  expiresAt: r.expires_at || undefined,
  teacherId: r.teacher_id || undefined,
});

export const rowToNotification = (r: any): SystemNotification => ({
  id: r.id,
  recipientGuardianId: r.recipient_guardian_id || undefined,
  recipientUserId: r.recipient_user_id || undefined,
  recipientRole: r.recipient_role || undefined,
  title: r.title || "",
  message: r.message || "",
  channel: r.channel || "Sistema",
  status: r.status || "Enviado",
  sentAt: r.sent_at || r.created_at || "",
  relatedStudentId: r.related_student_id || undefined,
});

export const rowToAuditLog = (r: any): AuditLog => ({
  id: r.id,
  userId: r.user_id || "",
  userName: r.user_name || "",
  userRole: r.user_role || "admin",
  action: r.action || "CREAR",
  module: r.module || "Sistema",
  description: r.description || "",
  recordId: r.record_id || undefined,
  timestamp: r.event_timestamp || r.created_at || "",
});

// ==========================================
// ERP MAPPERS (14 tables)
// ==========================================

export const rowToStudentFee = (r: any): StudentFee => ({
  id: r.id,
  studentId: r.student_id,
  academicPeriodId: r.academic_period_id,
  concept: r.concept || "",
  month: r.month !== null && r.month !== undefined ? toNum(r.month) : undefined,
  year: toNum(r.year, new Date().getFullYear()),
  originalAmount: toNum(r.original_amount),
  discountAmount: toNum(r.discount_amount),
  penaltyAmount: toNum(r.penalty_amount),
  totalAmount: toNum(r.total_amount),
  dueDate: r.due_date || "",
  status: r.status || "Pendiente",
  notes: r.notes || undefined,
  paidAt: r.paid_at || undefined,
  receiptId: r.receipt_id || undefined,
});

export const rowToPaymentReceipt = (r: any): PaymentReceipt => ({
  id: r.id,
  receiptNumber: r.receipt_number || "",
  series: r.series || "B001",
  receiptType: r.receipt_type || "Boleta Electrónica",
  studentId: r.student_id,
  guardianId: r.guardian_id || undefined,
  feeIds: Array.isArray(r.fee_ids) ? r.fee_ids : [],
  concepts: Array.isArray(r.concepts) ? r.concepts : [],
  subtotal: toNum(r.subtotal),
  taxAmount: toNum(r.tax_amount),
  totalPaid: toNum(r.total_paid),
  paymentMethod: r.payment_method || "Efectivo",
  paymentDate: r.payment_date || "",
  referenceCode: r.reference_code || undefined,
  cashierName: r.cashier_name || "",
  status: r.status || "Emitido",
  notes: r.notes || undefined,
});

export const rowToSchoolExpense = (r: any): SchoolExpense => ({
  id: r.id,
  category: r.category || "Otros",
  description: r.description || "",
  amount: toNum(r.amount),
  expenseDate: r.expense_date || "",
  supplierName: r.supplier_name || "",
  supplierRuc: r.supplier_ruc || undefined,
  receiptNumber: r.receipt_number || undefined,
  paymentMethod: r.payment_method || "Efectivo",
  recordedBy: r.recorded_by || "",
});

export const rowToAdmissionApplicant = (r: any): AdmissionApplicant => ({
  id: r.id,
  applicantCode: r.applicant_code || "",
  studentFirstName: r.student_first_name || "",
  studentLastName: r.student_last_name || "",
  dni: r.dni || "",
  birthDate: r.birth_date || "",
  gender: r.gender === "F" ? "F" : "M",
  targetLevel: r.target_level || "Primaria",
  targetGradeId: r.target_grade_id || "",
  previousSchool: r.previous_school || undefined,
  guardianName: r.guardian_name || "",
  guardianDni: r.guardian_dni || "",
  guardianPhone: r.guardian_phone || "",
  guardianEmail: r.guardian_email || "",
  guardianRelationship: r.guardian_relationship || "Apoderado",
  submissionDate: r.submission_date || "",
  status: r.status || "Postulado",
  documentsChecked: r.documents_checked || {
    birthCertificate: false,
    previousGradesCard: false,
    dniCopies: false,
    medicalCertificate: false,
    psychologicalReport: false,
  },
  interviewDate: r.interview_date || undefined,
  interviewNotes: r.interview_notes || undefined,
  evaluatedBy: r.evaluated_by || undefined,
  assignedSectionId: r.assigned_section_id || undefined,
});

export const rowToStaffPayroll = (r: any): StaffPayrollItem => ({
  id: r.id,
  teacherId: r.teacher_id,
  month: toNum(r.month, 1),
  year: toNum(r.year, new Date().getFullYear()),
  baseSalary: toNum(r.base_salary),
  pedagogicalHours: toNum(r.pedagogical_hours),
  hourlyRate: toNum(r.hourly_rate),
  bonusAmount: toNum(r.bonus_amount),
  deductionTardiness: toNum(r.deduction_tardiness),
  deductionAbsences: toNum(r.deduction_absences),
  deductionPensionSystem: toNum(r.deduction_pension_system),
  totalDeductions: toNum(r.total_deductions),
  netPayable: toNum(r.net_payable),
  status: r.status || "Borrador",
  paymentDate: r.payment_date || undefined,
  paymentMethod: r.payment_method || undefined,
  bankAccount: r.bank_account || undefined,
  pensionSystemName: r.pension_system_name || undefined,
});

export const rowToStaffAttendance = (r: any): StaffAttendanceLog => ({
  id: r.id,
  teacherId: r.teacher_id,
  date: r.date || "",
  checkInTime: shortTime(r.check_in_time),
  checkOutTime: r.check_out_time ? shortTime(r.check_out_time) : undefined,
  status: r.status || "Puntual",
  minutesLate: toNum(r.minutes_late),
  notes: r.notes || undefined,
});

export const rowToAssetItem = (r: any): AssetInventoryItem => ({
  id: r.id,
  code: r.code || "",
  name: r.name || "",
  category: r.category || "Mobiliario Escolar",
  location: r.location || "",
  quantity: toNum(r.quantity, 1),
  condition: r.condition || "Bueno",
  purchaseDate: r.purchase_date || "",
  purchaseValue: toNum(r.purchase_value),
  serialNumber: r.serial_number || undefined,
  responsiblePerson: r.responsible_person || "",
  notes: r.notes || undefined,
});

export const rowToLibraryBook = (r: any): LibraryBook => ({
  id: r.id,
  isbn: r.isbn || undefined,
  code: r.code || "",
  title: r.title || "",
  author: r.author || "",
  editorial: r.editorial || undefined,
  subjectCategory: r.subject_category || "",
  totalCopies: toNum(r.total_copies, 1),
  availableCopies: toNum(r.available_copies, 0),
  shelfLocation: r.shelf_location || "",
  publicationYear: r.publication_year !== null && r.publication_year !== undefined ? toNum(r.publication_year) : undefined,
});

export const rowToLibraryLoan = (r: any): LibraryLoan => ({
  id: r.id,
  bookId: r.book_id,
  borrowerType: r.borrower_type === "teacher" ? "teacher" : "student",
  borrowerId: r.borrower_type === "teacher" ? (r.borrower_teacher_id || "") : (r.borrower_student_id || ""),
  borrowerName: r.borrower_name || "",
  loanDate: r.loan_date || "",
  dueDate: r.due_date || "",
  returnDate: r.return_date || undefined,
  status: r.status || "Activo",
  conditionOnReturn: r.condition_on_return || undefined,
  fineAmount: r.fine_amount !== null && r.fine_amount !== undefined ? toNum(r.fine_amount) : undefined,
});

export const rowToSupplyItem = (r: any): SchoolSupplyItem => ({
  id: r.id,
  code: r.code || "",
  name: r.name || "",
  category: r.category || "Material de Oficina",
  unit: r.unit || "Unidad",
  stock: toNum(r.stock),
  minStock: toNum(r.min_stock),
  unitPrice: toNum(r.unit_price),
  location: r.location || "",
});

export const rowToMedicalRecord = (r: any): StudentMedicalRecord => ({
  id: r.id,
  studentId: r.student_id,
  bloodType: r.blood_type || "O+",
  allergies: Array.isArray(r.allergies) ? r.allergies : [],
  chronicConditions: Array.isArray(r.chronic_conditions) ? r.chronic_conditions : [],
  healthInsurance: r.health_insurance || "",
  emergencyContactName: r.emergency_contact_name || "",
  emergencyContactPhone: r.emergency_contact_phone || "",
  weightKg: r.weight_kg !== null && r.weight_kg !== undefined ? toNum(r.weight_kg) : undefined,
  heightCm: r.height_cm !== null && r.height_cm !== undefined ? toNum(r.height_cm) : undefined,
  vaccinesComplete: Boolean(r.vaccines_complete),
  medicalNotes: r.medical_notes || undefined,
});

export const rowToInfirmaryAttention = (r: any): InfirmaryAttention => ({
  id: r.id,
  attentionCode: r.attention_code || "",
  studentId: r.student_id,
  date: r.date || "",
  time: shortTime(r.time),
  reason: r.reason || "Otro",
  symptoms: r.symptoms || "",
  treatmentGiven: r.treatment_given || "",
  temperature: r.temperature !== null && r.temperature !== undefined ? toNum(r.temperature) : undefined,
  restMinutes: toNum(r.rest_minutes),
  notifiedGuardian: Boolean(r.notified_guardian),
  guardianNotifiedTime: r.guardian_notified_time ? shortTime(r.guardian_notified_time) : undefined,
  attendedBy: r.attended_by || "",
  status: r.status || "En Tópico",
});

export const rowToPsychopedagogyCase = (r: any): PsychopedagogyCase => ({
  id: r.id,
  caseNumber: r.case_number || "",
  studentId: r.student_id,
  referralDate: r.referral_date || "",
  referredBy: r.referred_by || "",
  category: r.category || "Dificultad de Aprendizaje",
  description: r.description || "",
  diagnosisSummary: r.diagnosis_summary || undefined,
  status: r.status || "Abierto",
  sessionsHeld: toNum(r.sessions_held),
  recommendationsForTeachers: r.recommendations_for_teachers || undefined,
  recommendationsForGuardians: r.recommendations_for_guardians || undefined,
  specialistName: r.specialist_name || "",
});

export const rowToSiagieReport = (r: any): SiagieOfficialReport => ({
  id: r.id,
  academicYear: toNum(r.academic_year, new Date().getFullYear()),
  reportType: r.report_type || "Nómina Oficial de Matrícula (MINEDU)",
  sectionId: r.section_id,
  generatedAt: r.generated_at || r.created_at || "",
  generatedBy: r.generated_by || "",
  status: r.status || "Generado",
  fileUrl: r.file_url || undefined,
  studentDataSnapshot: Array.isArray(r.student_data_snapshot) ? r.student_data_snapshot : [],
});
