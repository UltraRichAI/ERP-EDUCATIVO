export type UserRole = 'admin' | 'teacher' | 'guardian' | 'student';

export type ErpUserRole = 'admin' | 'docente' | 'estudiante' | 'apoderado';

export interface SystemUserProfile {
  id: string;
  email: string;
  display_name: string;
  role: ErpUserRole;
  created_at?: string;
  updated_at?: string;
}

export type EducationalLevel = 'Inicial' | 'Primaria' | 'Secundaria';

export type StudentStatus = 'Activo' | 'Trasladado' | 'Retirado' | 'Egresado';

export type EnrollmentStatus = 'Matriculado' | 'Trasladado' | 'Retirado' | 'Finalizado';

export type AttendanceStatus = 'PRESENTE' | 'AUSENTE' | 'TARDANZA' | 'PERMISO';

export type JustificationType = 'Salud' | 'Familiar' | 'Trámite' | 'Climático' | 'Otro';

export type JustificationStatus = 'Pendiente' | 'Aprobado' | 'Rechazado';

export type LiteralGrade = 'AD' | 'A' | 'B' | 'C';
export type LiteralScore = LiteralGrade;

export type GradeScaleType = 'Literal' | 'Numérica';

export type DayOfWeek = 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes';

export type NotificationChannel = 'Email' | 'Sistema' | 'Telegram' | 'WhatsApp';

export interface Institution {
  id: string;
  name: string;
  modularCode: string;
  ugel: string;
  address: string;
  phone: string;
  email: string;
  principalName: string;
  ruc?: string;
  logoUrl?: string;
  currentAcademicPeriodId: string;
  teacherId?: string;
}

export interface AcademicPeriod {
  id: string;
  year: number;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: 'Activo' | 'Cerrado' | 'Planificación';
  teacherId?: string;
}

export interface Grade {
  id: string;
  level: EducationalLevel;
  name: string; // e.g. "1.°", "2.°", "5.°"
  order: number;
  teacherId?: string;
}

export interface Section {
  id: string;
  gradeId: string;
  name: string; // "A", "B", "C", "D"
  capacity: number;
  tutorTeacherId?: string;
  academicPeriodId: string;
  teacherId?: string;
}

export interface Course {
  id: string;
  name: string; // "Matemática", "Comunicación", etc.
  code: string;
  level: EducationalLevel;
  weeklyHours: number;
  color: string;
  description?: string;
  teacherId?: string;
}

export interface Teacher {
  id: string;
  code: string;
  dni: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialty: string;
  status: 'Activo' | 'Inactivo' | 'Licencia';
  hireDate: string;
  photo?: string;
}

export interface TeacherAssignment {
  id: string;
  teacherId: string;
  courseId: string;
  sectionId: string;
  academicPeriodId: string;
}

export interface Guardian {
  id: string;
  dni: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  relationship: 'Padre' | 'Madre' | 'Tutor Legal' | 'Apoderado';
  occupation?: string;
  status: 'Activo' | 'Inactivo';
  teacherId?: string;
}

export interface Student {
  id: string;
  studentCode: string;
  dni: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  gender: 'M' | 'F';
  address: string;
  phone?: string;
  email?: string;
  status: StudentStatus;
  photo?: string;
  bloodType?: string;
  emergencyContact?: string;
  notes?: string;
  teacherId?: string;
}

export interface StudentGuardianRelation {
  id: string;
  studentId: string;
  guardianId: string;
  isPrimaryContact: boolean;
  canPickUp: boolean;
}

export interface Enrollment {
  id: string;
  studentId: string;
  academicPeriodId: string;
  gradeId: string;
  sectionId: string;
  enrollmentCode: string;
  enrollmentDate: string;
  status: EnrollmentStatus;
  remarks?: string;
  teacherId?: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  sectionId: string;
  courseId?: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  recordedByTeacherId: string;
  recordedAt: string;
  remarks?: string;
  teacherId?: string;
}
export type Attendance = AttendanceRecord;

export interface Justification {
  id: string;
  attendanceId?: string;
  studentId: string;
  guardianId?: string;
  type: JustificationType;
  reason: string;
  documentUrl?: string;
  documentName?: string;
  dateSubmitted: string;
  createdAt?: string;
  targetDate: string;
  date?: string;
  status: JustificationStatus;
  reviewedBy?: string;
  reviewNotes?: string;
  reviewedAt?: string;
  teacherId?: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  courseId: string;
  sectionId: string;
  academicPeriodId: string;
  term: 'Bimestre I' | 'Bimestre II' | 'Bimestre III' | 'Bimestre IV';
  competency: string;
  scaleType: GradeScaleType;
  literalScore?: LiteralGrade;
  numericScore?: number; // 0-20
  remarks?: string;
  dateRecorded: string;
  teacherId: string;
}

export interface ScheduleItem {
  id: string;
  academicPeriodId: string;
  sectionId: string;
  courseId: string;
  teacherId: string;
  dayOfWeek: DayOfWeek;
  startTime: string; // "08:00"
  endTime: string; // "09:30"
  classroom: string;
}

export type Schedule = ScheduleItem;

export interface StudentObservation {
  id: string;
  studentId: string;
  teacherId: string;
  date: string;
  type: 'Mérito' | 'Conducta' | 'Atención' | 'Académico';
  title: string;
  description: string;
  actionTaken?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  targetRole: 'all' | 'teacher' | 'guardian' | 'student';
  targetSectionId?: string;
  priority: 'Baja' | 'Media' | 'Alta';
  publishedAt: string;
  authorName: string;
  authorRole: string;
  expiresAt?: string;
  teacherId?: string;
}

export interface SystemNotification {
  id: string;
  recipientGuardianId?: string;
  recipientUserId?: string;
  recipientRole?: UserRole;
  title: string;
  message: string;
  channel: NotificationChannel;
  status: 'Enviado' | 'Entregado' | 'Leído' | 'Fallido';
  sentAt: string;
  relatedStudentId?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: 'CREAR' | 'EDITAR' | 'ELIMINAR' | 'ACCESO' | 'EXPORTAR' | 'MATRÍCULA' | 'ASISTENCIA' | 'CALIFICACIÓN';
  module:
    | 'Alumnos'
    | 'Docentes'
    | 'Padres'
    | 'Asistencia'
    | 'Calificaciones'
    | 'Matrícula'
    | 'Justificaciones'
    | 'Horarios'
    | 'Comunicados'
    | 'Institución'
    | 'Sistema'
    | 'Tesorería'
    | 'Admisiones'
    | 'RRHH'
    | 'Logística'
    | 'Bienestar'
    | 'SIAGIE'
    | 'Usuarios'
    | 'Observaciones';
  description: string;
  recordId?: string;
  timestamp: string;
}

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  relatedEntityId?: string;
  avatar?: string;
}

// ==========================================
// ERP MODULE: TESORERÍA, PENSIONES & FACTURACIÓN
// ==========================================
export type PaymentMethod = 'Efectivo' | 'Transferencia' | 'Tarjeta' | 'Yape / Plin' | 'Depósito Bancario';
export type FeeStatus = 'Pendiente' | 'Pagado' | 'Vencido' | 'Exonerado';
export type ReceiptStatus = 'Emitido' | 'Anulado';

export interface StudentFee {
  id: string;
  studentId: string;
  academicPeriodId: string;
  concept: string; // e.g. "Matrícula 2026", "Pensión Marzo", "Pensión Abril"
  month?: number; // 1-12
  year: number;
  originalAmount: number;
  discountAmount: number;
  penaltyAmount: number;
  totalAmount: number;
  dueDate: string; // YYYY-MM-DD
  status: FeeStatus;
  notes?: string;
  paidAt?: string;
  receiptId?: string;
}

export interface PaymentReceipt {
  id: string;
  receiptNumber: string; // e.g. "B001-000452"
  series: string; // "B001" (Boleta) or "F001" (Factura)
  receiptType: 'Boleta Electrónica' | 'Factura' | 'Recibo de Caja';
  studentId: string;
  guardianId?: string;
  feeIds: string[];
  concepts: string[];
  subtotal: number;
  taxAmount: number;
  totalPaid: number;
  paymentMethod: PaymentMethod;
  paymentDate: string; // YYYY-MM-DD
  referenceCode?: string; // Número de operación bancaria
  cashierName: string;
  status: ReceiptStatus;
  notes?: string;
}

export interface SchoolExpense {
  id: string;
  category: 'Servicios Básicos' | 'Mantenimiento' | 'Material Educativo' | 'Planilla Docente' | 'Impuestos' | 'Otros';
  description: string;
  amount: number;
  expenseDate: string;
  supplierName: string;
  supplierRuc?: string;
  receiptNumber?: string;
  paymentMethod: PaymentMethod;
  recordedBy: string;
}

// ==========================================
// ERP MODULE: ADMISIÓN & PREMATRÍCULA ONLINE
// ==========================================
export type AdmissionStatus = 'Postulado' | 'Documentos Revisados' | 'En Evaluación' | 'Aprobado' | 'Vacante Reservada' | 'Rechazado';

export interface AdmissionApplicant {
  id: string;
  applicantCode: string; // "POST-2026-001"
  studentFirstName: string;
  studentLastName: string;
  dni: string;
  birthDate: string;
  gender: 'M' | 'F';
  targetLevel: EducationalLevel;
  targetGradeId: string;
  previousSchool?: string;
  guardianName: string;
  guardianDni: string;
  guardianPhone: string;
  guardianEmail: string;
  guardianRelationship: string;
  submissionDate: string;
  status: AdmissionStatus;
  documentsChecked: {
    birthCertificate: boolean;
    previousGradesCard: boolean;
    dniCopies: boolean;
    medicalCertificate: boolean;
    psychologicalReport: boolean;
  };
  interviewDate?: string;
  interviewNotes?: string;
  evaluatedBy?: string;
  assignedSectionId?: string;
}

// ==========================================
// ERP MODULE: RECURSOS HUMANOS & PLANILLAS
// ==========================================
export type PayrollStatus = 'Borrador' | 'Calculado' | 'Aprobado' | 'Pagado';

export interface StaffPayrollItem {
  id: string;
  teacherId: string;
  month: number; // 1-12
  year: number;
  baseSalary: number;
  pedagogicalHours: number;
  hourlyRate: number;
  bonusAmount: number;
  deductionTardiness: number;
  deductionAbsences: number;
  deductionPensionSystem: number; // AFP / ONP (approx 13%)
  totalDeductions: number;
  netPayable: number;
  status: PayrollStatus;
  paymentDate?: string;
  paymentMethod?: PaymentMethod;
  bankAccount?: string;
  pensionSystemName?: 'AFP Integra' | 'AFP Prima' | 'AFP Profuturo' | 'AFP Habitat' | 'ONP';
}

export interface StaffAttendanceLog {
  id: string;
  teacherId: string;
  date: string; // YYYY-MM-DD
  checkInTime: string; // HH:mm
  checkOutTime?: string; // HH:mm
  status: 'Puntual' | 'Tardanza' | 'Falta' | 'Permiso';
  minutesLate: number;
  notes?: string;
}

// ==========================================
// ERP MODULE: LOGÍSTICA, ACTIVOS & BIBLIOTECA
// ==========================================
export type AssetCondition = 'Excelente' | 'Bueno' | 'Regular' | 'En Reparación' | 'De Baja';
export type AssetCategory = 'Mobiliario Escolar' | 'Cómputo & TI' | 'Laboratorio de Ciencias' | 'Multimedia' | 'Instrumentos Musicales' | 'Deportes';

export interface AssetInventoryItem {
  id: string;
  code: string; // "ACT-COM-01"
  name: string;
  category: AssetCategory;
  location: string; // "Aula 101", "Lab de Cómputo", "Biblioteca"
  quantity: number;
  condition: AssetCondition;
  purchaseDate: string;
  purchaseValue: number;
  serialNumber?: string;
  responsiblePerson: string;
  notes?: string;
}

export interface LibraryBook {
  id: string;
  isbn?: string;
  code: string; // "LIB-MAT-001"
  title: string;
  author: string;
  editorial?: string;
  subjectCategory: string; // "Matemática", "Literatura", "Historia", etc.
  totalCopies: number;
  availableCopies: number;
  shelfLocation: string; // "Estante A-3"
  publicationYear?: number;
}

export interface LibraryLoan {
  id: string;
  bookId: string;
  borrowerType: 'student' | 'teacher';
  borrowerId: string;
  borrowerName: string;
  loanDate: string;
  dueDate: string;
  returnDate?: string;
  status: 'Activo' | 'Devuelto' | 'Vencido';
  conditionOnReturn?: string;
  fineAmount?: number;
}

export interface SchoolSupplyItem {
  id: string;
  code: string;
  name: string;
  category: 'Uniformes' | 'Textos Escolares' | 'Material de Oficina' | 'Artículos de Limpieza';
  unit: 'Unidad' | 'Caja' | 'Paquete' | 'Set';
  stock: number;
  minStock: number;
  unitPrice: number;
  location: string;
}

// ==========================================
// ERP MODULE: BIENESTAR ESTUDIANTIL, TÓPICO & PSICOPEDAGOGÍA
// ==========================================
export interface StudentMedicalRecord {
  id: string;
  studentId: string;
  bloodType: 'O+' | 'O-' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-';
  allergies: string[];
  chronicConditions: string[];
  healthInsurance: string; // "EsSalud", "SIS", "Rímac", "Pacífico"
  emergencyContactName: string;
  emergencyContactPhone: string;
  weightKg?: number;
  heightCm?: number;
  vaccinesComplete: boolean;
  medicalNotes?: string;
}

export interface InfirmaryAttention {
  id: string;
  attentionCode: string; // "TOP-2026-001"
  studentId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  reason: 'Dolor de Cabeza / Estómago' | 'Fiebre' | 'Caída / Golpe' | 'Herida Leve' | 'Reacción Alérgica' | 'Otro';
  symptoms: string;
  treatmentGiven: string;
  temperature?: number;
  restMinutes: number;
  notifiedGuardian: boolean;
  guardianNotifiedTime?: string;
  attendedBy: string;
  status: 'En Tópico' | 'Retornado al Aula' | 'Derivado a Centro de Salud' | 'Retirado con Apoderado';
}

export interface PsychopedagogyCase {
  id: string;
  caseNumber: string; // "PSI-2026-01"
  studentId: string;
  referralDate: string;
  referredBy: string; // Docente / Tutor / Dirección
  category: 'Dificultad de Aprendizaje' | 'Conductual' | 'Adaptación & Social' | 'Convivencia Escolar' | 'Orientación Vocacional';
  description: string;
  diagnosisSummary?: string;
  status: 'Abierto' | 'En Seguimiento' | 'Cerrado' | 'Derivado Externo';
  sessionsHeld: number;
  recommendationsForTeachers?: string;
  recommendationsForGuardians?: string;
  specialistName: string;
}

// ==========================================
// ERP MODULE: SIAGIE & NÓMINAS OFICIALES MINEDU
// ==========================================
export interface SiagieExportConfig {
  academicYear: number;
  modularCode: string;
  dreUgel: string;
  educationalLevel: EducationalLevel;
  gradeId: string;
  sectionId: string;
  exportType: 'Nomina_Matricula' | 'Acta_Evaluacion_Final' | 'Resumen_Asistencia' | 'Padron_Estudiantes';
  generatedAt: string;
}

export interface SiagieOfficialReport {
  id: string;
  academicYear: number;
  reportType: 'Nómina Oficial de Matrícula (MINEDU)' | 'Acta Consolidada de Evaluación' | 'Constancia de Vacantes' | 'Padrón de Asistencia Mensual';
  sectionId: string;
  generatedAt: string;
  generatedBy: string;
  status: 'Generado' | 'Firmado' | 'Transmitido SIAGIE';
  fileUrl?: string;
  studentDataSnapshot?: {
    studentId: string;
    studentCode: string;
    dni: string;
    fullName: string;
    birthDate: string;
    gender: 'M' | 'F';
  }[];
}
