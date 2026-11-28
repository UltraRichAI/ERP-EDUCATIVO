import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  supabase,
  createIsolatedAuthClient,
  normalizeToErpRole,
  generateUuid,
  asUuidOrNull,
  clampStr,
  clampOptStr,
  clampStrList,
  normalizeDateOrNull,
  normalizeTimeOrNull,
  formatSupabaseError,
} from "../lib/supabase";
import {
  rowToStudentFee,
  rowToPaymentReceipt,
  rowToSchoolExpense,
  rowToAdmissionApplicant,
  rowToStaffPayroll,
  rowToStaffAttendance,
  rowToAssetItem,
  rowToLibraryBook,
  rowToLibraryLoan,
  rowToSupplyItem,
  rowToMedicalRecord,
  rowToInfirmaryAttention,
  rowToPsychopedagogyCase,
  rowToSiagieReport,
} from "../lib/supabaseMappers";
import { useSupabaseAuth } from "./SupabaseAuthContext";
import {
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
  ErpUserRole,
  SystemUserProfile,
} from "../types";
import { useSchoolDatabase } from "../lib/db";
import { useAuth } from "./AuthContext";

export interface ErpContextType {
  // --- RBAC & GESTIÓN DE USUARIOS (public.users) ---
  userRole: ErpUserRole;
  sessionUserRole: ErpUserRole;
  displayName: string;
  userProfile: SystemUserProfile | null;
  isRoleLoading: boolean;
  systemUsers: SystemUserProfile[];
  isUsersLoading: boolean;
  refreshSystemUsers: () => Promise<void>;
  createSystemUser: (data: {
    displayName: string;
    email: string;
    password: string;
    role: ErpUserRole;
  }) => Promise<{ user: SystemUserProfile | null; needsEmailConfirmation: boolean }>;
  updateSystemUserRole: (userId: string, role: ErpUserRole) => Promise<void>;

  // --- TESORERÍA / FINANZAS ---
  studentFees: StudentFee[];
  paymentReceipts: PaymentReceipt[];
  schoolExpenses: SchoolExpense[];
  generateSectionFees: (sectionId: string, concept: string, amount: number, dueDate: string, month?: number) => Promise<number>;
  createStudentFee: (fee: Omit<StudentFee, "id" | "totalAmount">) => Promise<StudentFee>;
  updateStudentFee: (id: string, data: Partial<StudentFee>) => Promise<void>;
  deleteStudentFee: (id: string) => Promise<void>;
  processPayment: (data: {
    studentId: string;
    feeIds: string[];
    paymentMethod: PaymentReceipt["paymentMethod"];
    receiptType: PaymentReceipt["receiptType"];
    referenceCode?: string;
    notes?: string;
    cashierName: string;
  }) => Promise<PaymentReceipt>;
  cancelReceipt: (receiptId: string, reason?: string) => Promise<void>;
  addSchoolExpense: (expense: Omit<SchoolExpense, "id">) => Promise<SchoolExpense>;
  deleteSchoolExpense: (id: string) => Promise<void>;

  // --- ADMISIÓN & PREMATRÍCULA ---
  admissionApplicants: AdmissionApplicant[];
  createApplicant: (data: Omit<AdmissionApplicant, "id" | "applicantCode" | "submissionDate">) => Promise<AdmissionApplicant>;
  updateApplicantStatus: (id: string, status: AdmissionApplicant["status"], interviewNotes?: string, assignedSectionId?: string) => Promise<void>;
  deleteApplicant: (id: string) => Promise<void>;
  convertApplicantToEnrolledStudent: (applicantId: string, sectionId: string) => Promise<void>;

  // --- RRHH & PLANILLAS ---
  staffPayrolls: StaffPayrollItem[];
  staffAttendanceLogs: StaffAttendanceLog[];
  generateMonthlyPayroll: (month: number, year: number) => Promise<number>;
  updatePayrollItem: (id: string, data: Partial<StaffPayrollItem>) => Promise<void>;
  recordStaffAttendance: (log: Omit<StaffAttendanceLog, "id">) => Promise<StaffAttendanceLog>;
  markPayrollAsPaid: (id: string, paymentMethod: PaymentReceipt["paymentMethod"], bankAccount?: string) => Promise<void>;

  // --- LOGÍSTICA & BIBLIOTECA ---
  assetItems: AssetInventoryItem[];
  libraryBooks: LibraryBook[];
  libraryLoans: LibraryLoan[];
  supplyItems: SchoolSupplyItem[];
  addAssetItem: (asset: Omit<AssetInventoryItem, "id">) => Promise<AssetInventoryItem>;
  updateAssetItem: (id: string, data: Partial<AssetInventoryItem>) => Promise<void>;
  deleteAssetItem: (id: string) => Promise<void>;
  addLibraryBook: (book: Omit<LibraryBook, "id">) => Promise<LibraryBook>;
  updateLibraryBook: (id: string, data: Partial<LibraryBook>) => Promise<void>;
  deleteLibraryBook: (id: string) => Promise<void>;
  borrowBook: (data: { bookId: string; borrowerType: "student" | "teacher"; borrowerId: string; borrowerName: string; dueDate: string }) => Promise<LibraryLoan>;
  returnBook: (loanId: string, condition?: string) => Promise<void>;
  addSupplyItem: (supply: Omit<SchoolSupplyItem, "id">) => Promise<SchoolSupplyItem>;
  updateSupplyStock: (id: string, newStock: number) => Promise<void>;
  deleteSupplyItem: (id: string) => Promise<void>;

  // --- BIENESTAR & TÓPICO ---
  medicalRecords: StudentMedicalRecord[];
  infirmaryAttentions: InfirmaryAttention[];
  psychopedagogyCases: PsychopedagogyCase[];
  saveMedicalRecord: (record: Omit<StudentMedicalRecord, "id">) => Promise<StudentMedicalRecord>;
  recordInfirmaryVisit: (visit: Omit<InfirmaryAttention, "id" | "attentionCode">) => Promise<InfirmaryAttention>;
  updateInfirmaryVisitStatus: (id: string, status: InfirmaryAttention["status"]) => Promise<void>;
  createPsychopedagogyCase: (data: Omit<PsychopedagogyCase, "id" | "caseNumber">) => Promise<PsychopedagogyCase>;
  updatePsychopedagogyCase: (id: string, data: Partial<PsychopedagogyCase>) => Promise<void>;

  // --- SIAGIE MINEDU ---
  siagieOfficialReports: SiagieOfficialReport[];
  generateSiagieNomina: (sectionId: string, reportType?: SiagieOfficialReport["reportType"]) => Promise<SiagieOfficialReport>;
}

const ErpContext = createContext<ErpContextType | null>(null);

const ERP_REALTIME_TABLES = [
  "student_fees",
  "payment_receipts",
  "school_expenses",
  "admission_applicants",
  "staff_payrolls",
  "staff_attendance_logs",
  "asset_items",
  "library_books",
  "library_loans",
  "supply_items",
  "medical_records",
  "infirmary_attentions",
  "psychopedagogy_cases",
  "siagie_official_reports",
] as const;

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { supabaseUser, authVersion, isAuthReady, isEmailVerified } = useSupabaseAuth();
  const {
    students,
    teachers,
    guardians,
    studentGuardians,
    enrollments,
    academicPeriods,
    addAcademicPeriod,
    addStudent,
    logAction,
  } = useSchoolDatabase();
  const { currentUser, isRealAdmin, isSimulating } = useAuth();

  // --- RBAC Session Profile loaded from public.users ---
  const [userProfile, setUserProfile] = useState<SystemUserProfile | null>(null);
  const [sessionUserRole, setSessionUserRole] = useState<ErpUserRole>("estudiante");
  const [profileDisplayName, setProfileDisplayName] = useState<string>("");
  const [isRoleLoading, setIsRoleLoading] = useState<boolean>(false);
  const [systemUsers, setSystemUsers] = useState<SystemUserProfile[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState<boolean>(false);

  const [studentFees, setStudentFees] = useState<StudentFee[]>([]);
  const [paymentReceipts, setPaymentReceipts] = useState<PaymentReceipt[]>([]);
  const [schoolExpenses, setSchoolExpenses] = useState<SchoolExpense[]>([]);
  const [admissionApplicants, setAdmissionApplicants] = useState<AdmissionApplicant[]>([]);
  const [staffPayrolls, setStaffPayrolls] = useState<StaffPayrollItem[]>([]);
  const [staffAttendanceLogs, setStaffAttendanceLogs] = useState<StaffAttendanceLog[]>([]);
  const [assetItems, setAssetItems] = useState<AssetInventoryItem[]>([]);
  const [libraryBooks, setLibraryBooks] = useState<LibraryBook[]>([]);
  const [libraryLoans, setLibraryLoans] = useState<LibraryLoan[]>([]);
  const [supplyItems, setSupplyItems] = useState<SchoolSupplyItem[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<StudentMedicalRecord[]>([]);
  const [infirmaryAttentions, setInfirmaryAttentions] = useState<InfirmaryAttention[]>([]);
  const [psychopedagogyCases, setPsychopedagogyCases] = useState<PsychopedagogyCase[]>([]);
  const [siagieOfficialReports, setSiagieOfficialReports] = useState<SiagieOfficialReport[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState<boolean>(false);
  const seededCatalogRef = useRef<boolean>(false);
  const refreshTimerRef = useRef<number | null>(null);

  // 1. Load active user role & display_name directly from public.users by id
  useEffect(() => {
    if (!supabaseUser?.id) {
      setUserProfile(null);
      setSessionUserRole("estudiante");
      setProfileDisplayName("");
      setIsRoleLoading(false);
      setSystemUsers([]);
      return;
    }

    let cancelled = false;
    setIsRoleLoading(true);

    const fetchActiveUserRole = async () => {
      try {
        const { data, error } = await supabase
          .from("users")
          .select("id, email, display_name, role, created_at, updated_at")
          .eq("id", supabaseUser.id)
          .maybeSingle();

        if (cancelled) return;

        if (!error && data) {
          const normalizedRole = normalizeToErpRole(data.role);
          const resolvedName =
            (data.display_name && String(data.display_name).trim()) ||
            (supabaseUser.user_metadata?.display_name as string) ||
            (supabaseUser.user_metadata?.full_name as string) ||
            (supabaseUser.email ? supabaseUser.email.split("@")[0] : "Usuario");

          setUserProfile({
            id: data.id,
            email: data.email || supabaseUser.email || "",
            display_name: resolvedName,
            role: normalizedRole,
            created_at: data.created_at,
            updated_at: data.updated_at,
          });
          setSessionUserRole(normalizedRole);
          setProfileDisplayName(resolvedName);
        } else {
          const fallbackRole = normalizeToErpRole(
            supabaseUser.user_metadata?.role || currentUser.role
          );
          const fallbackName =
            (supabaseUser.user_metadata?.display_name as string) ||
            (supabaseUser.user_metadata?.full_name as string) ||
            currentUser.name ||
            (supabaseUser.email ? supabaseUser.email.split("@")[0] : "Usuario");

          setUserProfile({
            id: supabaseUser.id,
            email: supabaseUser.email || "",
            display_name: fallbackName,
            role: fallbackRole,
          });
          setSessionUserRole(fallbackRole);
          setProfileDisplayName(fallbackName);
        }
      } catch (err) {
        console.warn("ErpContext public.users fetch notice:", err);
      } finally {
        if (!cancelled) setIsRoleLoading(false);
      }
    };

    fetchActiveUserRole();
    return () => {
      cancelled = true;
    };
  }, [supabaseUser?.id, supabaseUser?.email, supabaseUser?.user_metadata, authVersion, currentUser.role, currentUser.name]);

  // Effective role & display_name (respects admin profile preview if active)
  const userRole: ErpUserRole = useMemo(() => {
    if (isSimulating) {
      return normalizeToErpRole(currentUser.role);
    }
    return userProfile?.role || normalizeToErpRole(currentUser.role);
  }, [isSimulating, currentUser.role, userProfile?.role]);

  const displayName: string = useMemo(() => {
    if (isSimulating) {
      return currentUser.name;
    }
    return profileDisplayName || currentUser.name;
  }, [isSimulating, profileDisplayName, currentUser.name]);

  const refreshSystemUsers = useCallback(async () => {
    if (!supabaseUser?.id || !isRealAdmin) {
      setSystemUsers([]);
      return;
    }
    setIsUsersLoading(true);
    try {
      const { data, error } = await supabase
        .from("users")
        .select("id, email, display_name, role, created_at, updated_at")
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("No se pudo listar public.users:", error.message);
        return;
      }

      const mapped: SystemUserProfile[] = (data || []).map((row: any) => ({
        id: row.id,
        email: row.email || "",
        display_name: row.display_name || (row.email ? row.email.split("@")[0] : "Usuario"),
        role: normalizeToErpRole(row.role),
        created_at: row.created_at,
        updated_at: row.updated_at,
      }));
      setSystemUsers(mapped);
    } catch (err) {
      console.warn("refreshSystemUsers notice:", err);
    } finally {
      setIsUsersLoading(false);
    }
  }, [supabaseUser?.id, isRealAdmin]);

  useEffect(() => {
    if (isAuthReady && supabaseUser?.id && isEmailVerified && isRealAdmin) {
      refreshSystemUsers();
    }
  }, [isAuthReady, supabaseUser?.id, isEmailVerified, isRealAdmin, refreshSystemUsers]);

  const createSystemUser = useCallback(
    async (data: {
      displayName: string;
      email: string;
      password: string;
      role: ErpUserRole;
    }): Promise<{ user: SystemUserProfile | null; needsEmailConfirmation: boolean }> => {
      if (!isRealAdmin || currentUser.role !== "admin") {
        throw new Error("Solo el Administrador puede registrar nuevos usuarios del sistema.");
      }

      const cleanName = clampStr(data.displayName, 160);
      const cleanEmail = clampStr(data.email, 160).toLowerCase();
      const selectedRole: ErpUserRole = normalizeToErpRole(data.role);

      if (!cleanName || cleanName.length < 2) {
        throw new Error("Ingrese el nombre completo del usuario.");
      }
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        throw new Error("Ingrese un correo electrónico válido.");
      }
      if (!data.password || data.password.length < 6) {
        throw new Error("La contraseña debe tener al menos 6 caracteres.");
      }

      // Use isolated client so admin's active session is never replaced by signUp()
      const isolatedClient = createIsolatedAuthClient();
      const { data: signUpData, error: signUpErr } = await isolatedClient.auth.signUp({
        email: cleanEmail,
        password: data.password,
        options: {
          data: {
            role: selectedRole,
            display_name: cleanName,
          },
        },
      });

      if (signUpErr) {
        const msg = (signUpErr.message || "").toLowerCase();
        if (msg.includes("already registered") || msg.includes("already exists")) {
          throw new Error("Ya existe un usuario registrado con ese correo electrónico.");
        }
        if (msg.includes("database error saving new user")) {
          throw new Error(
            "Error en el trigger de Supabase al guardar el rol en public.users. Verifique que la restricción CHECK de public.users acepte 'admin', 'docente', 'estudiante' y 'apoderado'."
          );
        }
        throw formatSupabaseError(signUpErr, "auth.signUp");
      }

      const createdAuthUser = signUpData.user;
      let createdProfile: SystemUserProfile | null = null;

      if (createdAuthUser?.id) {
        createdProfile = {
          id: createdAuthUser.id,
          email: cleanEmail,
          display_name: cleanName,
          role: selectedRole,
          created_at: createdAuthUser.created_at || new Date().toISOString(),
        };

        // Ensure public.users reflects the new user in case the trigger uses a deferred write
        await supabase.from("users").upsert(
          {
            id: createdAuthUser.id,
            email: cleanEmail,
            display_name: cleanName,
            role: selectedRole,
          },
          { onConflict: "id" }
        );
      }

      await refreshSystemUsers();
      await logAction(
        "CREAR",
        "Usuarios",
        `Se registró usuario ${cleanName} (${cleanEmail}) con rol "${selectedRole}".`,
        createdAuthUser?.id
      );

      return {
        user: createdProfile,
        needsEmailConfirmation: !signUpData.session,
      };
    },
    [isRealAdmin, currentUser.role, refreshSystemUsers, logAction]
  );

  const updateSystemUserRole = useCallback(
    async (userId: string, role: ErpUserRole) => {
      if (!isRealAdmin || currentUser.role !== "admin") {
        throw new Error("Solo el Administrador puede modificar roles de usuarios.");
      }
      if (supabaseUser?.id && userId === supabaseUser.id && role !== "admin") {
        throw new Error("No puede degradar su propio rol de Administrador activo.");
      }

      const normalizedRole = normalizeToErpRole(role);
      const { error } = await supabase
        .from("users")
        .update({ role: normalizedRole })
        .eq("id", userId);

      if (error) throw formatSupabaseError(error, "users");

      setSystemUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: normalizedRole } : u))
      );
      await logAction(
        "EDITAR",
        "Usuarios",
        `Se actualizó el rol del usuario (${userId}) a "${normalizedRole}".`,
        userId
      );
    },
    [isRealAdmin, currentUser.role, supabaseUser?.id, logAction]
  );

  const requireUid = useCallback(() => {
    if (!supabaseUser?.id) {
      throw new Error("Debe iniciar sesión para realizar esta operación.");
    }
    return supabaseUser.id;
  }, [supabaseUser]);

  const resolveGuardianEmailForStudent = useCallback(
    (studentId: string): string | null => {
      const rel = studentGuardians.find((sg) => sg.studentId === studentId);
      if (!rel) return null;
      const g = guardians.find((item) => item.id === rel.guardianId);
      return g?.email ? g.email.toLowerCase().trim() : null;
    },
    [studentGuardians, guardians]
  );

  const resolveAcademicPeriodId = useCallback(
    async (preferredId?: string): Promise<string> => {
      const valid = asUuidOrNull(preferredId);
      if (valid && academicPeriods.some((p) => p.id === valid)) {
        return valid;
      }
      const current = academicPeriods.find((p) => p.isCurrent) || academicPeriods[0];
      if (current && asUuidOrNull(current.id)) {
        return current.id;
      }
      const year = new Date().getFullYear();
      const created = await addAcademicPeriod({
        year,
        name: `Año Lectivo ${year}`,
        startDate: `${year}-03-01`,
        endDate: `${year}-12-20`,
        isCurrent: true,
        status: "Activo",
      });
      return created.id;
    },
    [academicPeriods, addAcademicPeriod]
  );

  const fetchAllErpTables = useCallback(async () => {
    if (!supabaseUser?.id) return;
    try {
      const [
        feesRes,
        receiptsRes,
        expensesRes,
        applicantsRes,
        payrollsRes,
        staffAttRes,
        assetsRes,
        booksRes,
        loansRes,
        suppliesRes,
        medRes,
        infRes,
        psyRes,
        siagieRes,
      ] = await Promise.all([
        supabase.from("student_fees").select("*").order("due_date", { ascending: true }),
        supabase.from("payment_receipts").select("*").order("payment_date", { ascending: false }),
        supabase.from("school_expenses").select("*").order("expense_date", { ascending: false }),
        supabase.from("admission_applicants").select("*").order("submission_date", { ascending: false }),
        supabase.from("staff_payrolls").select("*").order("year", { ascending: false }),
        supabase.from("staff_attendance_logs").select("*").order("date", { ascending: false }),
        supabase.from("asset_items").select("*"),
        supabase.from("library_books").select("*"),
        supabase.from("library_loans").select("*").order("loan_date", { ascending: false }),
        supabase.from("supply_items").select("*"),
        supabase.from("medical_records").select("*"),
        supabase.from("infirmary_attentions").select("*").order("date", { ascending: false }),
        supabase.from("psychopedagogy_cases").select("*").order("referral_date", { ascending: false }),
        supabase.from("siagie_official_reports").select("*").order("generated_at", { ascending: false }),
      ]);

      if (feesRes.data) setStudentFees(feesRes.data.map(rowToStudentFee));
      if (receiptsRes.data) setPaymentReceipts(receiptsRes.data.map(rowToPaymentReceipt));
      if (expensesRes.data) setSchoolExpenses(expensesRes.data.map(rowToSchoolExpense));
      if (applicantsRes.data) setAdmissionApplicants(applicantsRes.data.map(rowToAdmissionApplicant));
      if (payrollsRes.data) setStaffPayrolls(payrollsRes.data.map(rowToStaffPayroll));
      if (staffAttRes.data) setStaffAttendanceLogs(staffAttRes.data.map(rowToStaffAttendance));
      if (assetsRes.data) setAssetItems(assetsRes.data.map(rowToAssetItem));
      if (booksRes.data) setLibraryBooks(booksRes.data.map(rowToLibraryBook));
      if (loansRes.data) setLibraryLoans(loansRes.data.map(rowToLibraryLoan));
      if (suppliesRes.data) setSupplyItems(suppliesRes.data.map(rowToSupplyItem));
      if (medRes.data) setMedicalRecords(medRes.data.map(rowToMedicalRecord));
      if (infRes.data) setInfirmaryAttentions(infRes.data.map(rowToInfirmaryAttention));
      if (psyRes.data) setPsychopedagogyCases(psyRes.data.map(rowToPsychopedagogyCase));
      if (siagieRes.data) setSiagieOfficialReports(siagieRes.data.map(rowToSiagieReport));

      setCatalogLoaded(true);
    } catch (err) {
      console.error("Supabase ERP load error:", err);
      setCatalogLoaded(true);
    }
  }, [supabaseUser?.id]);

  // Initial load + Realtime subscriptions for all 14 ERP tables
  useEffect(() => {
    if (!isAuthReady) return;

    if (!supabaseUser || !isEmailVerified) {
      setStudentFees([]);
      setPaymentReceipts([]);
      setSchoolExpenses([]);
      setAdmissionApplicants([]);
      setStaffPayrolls([]);
      setStaffAttendanceLogs([]);
      setAssetItems([]);
      setLibraryBooks([]);
      setLibraryLoans([]);
      setSupplyItems([]);
      setMedicalRecords([]);
      setInfirmaryAttentions([]);
      setPsychopedagogyCases([]);
      setSiagieOfficialReports([]);
      setCatalogLoaded(false);
      return;
    }

    fetchAllErpTables();

    const scheduleRefresh = () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
      refreshTimerRef.current = window.setTimeout(() => {
        fetchAllErpTables();
      }, 350);
    };

    const channel = supabase.channel(`sigre-erp-${supabaseUser.id}`);
    ERP_REALTIME_TABLES.forEach((table) => {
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
  }, [isAuthReady, supabaseUser, authVersion, isEmailVerified, fetchAllErpTables]);

  // One-time baseline institutional catalog seed for Admin when Logistics & Library are completely empty
  useEffect(() => {
    if (!isRealAdmin || !supabaseUser?.id || !catalogLoaded || seededCatalogRef.current) return;
    if (supplyItems.length > 0 || libraryBooks.length > 0 || assetItems.length > 0) {
      seededCatalogRef.current = true;
      return;
    }

    seededCatalogRef.current = true;
    const uid = supabaseUser.id;

    const seedBaselineCatalog = async () => {
      try {
        const [supRes, bookRes, assetRes] = await Promise.all([
          supabase
            .from("supply_items")
            .insert([
              {
                id: generateUuid(),
                code: "UNI-POLO-M",
                name: "Polo Institucional Talla M",
                category: "Uniformes",
                unit: "Unidad",
                stock: 45,
                min_stock: 10,
                unit_price: 35.0,
                location: "Almacén Principal A-1",
                is_shared: true,
                owner_uid: uid,
              },
              {
                id: generateUuid(),
                code: "UNI-BUZO-L",
                name: "Buzo Deportivo Escolar Talla L",
                category: "Uniformes",
                unit: "Set",
                stock: 28,
                min_stock: 8,
                unit_price: 85.0,
                location: "Almacén Principal A-2",
                is_shared: true,
                owner_uid: uid,
              },
              {
                id: generateUuid(),
                code: "OFI-PAPEL-A4",
                name: "Papel Bond A4 75gr (Millar)",
                category: "Material de Oficina",
                unit: "Paquete",
                stock: 14,
                min_stock: 15,
                unit_price: 26.5,
                location: "Secretaría Académica",
                is_shared: true,
                owner_uid: uid,
              },
            ])
            .select("*"),
          supabase
            .from("library_books")
            .insert([
              {
                id: generateUuid(),
                isbn: "978-612-001",
                code: "LIB-MAT-001",
                title: "Aritmética y Álgebra Moderna",
                author: "A. Baldor",
                editorial: "Patria",
                subject_category: "Matemática",
                total_copies: 12,
                available_copies: 12,
                shelf_location: "Estante A-1",
                publication_year: 2022,
                is_shared: true,
                owner_uid: uid,
              },
              {
                id: generateUuid(),
                isbn: "978-612-002",
                code: "LIB-LIT-004",
                title: "Tradiciones Peruanas (Edición Escolar)",
                author: "Ricardo Palma",
                editorial: "Santillana",
                subject_category: "Literatura",
                total_copies: 18,
                available_copies: 18,
                shelf_location: "Estante B-3",
                publication_year: 2021,
                is_shared: true,
                owner_uid: uid,
              },
            ])
            .select("*"),
          supabase
            .from("asset_items")
            .insert([
              {
                id: generateUuid(),
                code: "ACT-TI-001",
                name: "Computadora de Escritorio Core i5 - Lab Cómputo",
                category: "Cómputo & TI",
                location: "Laboratorio de Cómputo 01",
                quantity: 25,
                condition: "Excelente",
                purchase_date: "2025-02-15",
                purchase_value: 2450.0,
                responsible_person: "Coordinación de TI",
                is_shared: true,
                owner_uid: uid,
              },
              {
                id: generateUuid(),
                code: "ACT-MOB-012",
                name: "Carpeta Unipersonal Ergonómica de Madera",
                category: "Mobiliario Escolar",
                location: "Pabellón Primaria",
                quantity: 120,
                condition: "Bueno",
                purchase_date: "2024-01-20",
                purchase_value: 145.0,
                responsible_person: "Administración General",
                is_shared: true,
                owner_uid: uid,
              },
            ])
            .select("*"),
        ]);

        if (supRes.data) setSupplyItems(supRes.data.map(rowToSupplyItem));
        if (bookRes.data) setLibraryBooks(bookRes.data.map(rowToLibraryBook));
        if (assetRes.data) setAssetItems(assetRes.data.map(rowToAssetItem));
      } catch (err) {
        console.warn("Baseline ERP catalog seed notice:", err);
      }
    };

    seedBaselineCatalog();
  }, [isRealAdmin, supabaseUser, catalogLoaded, supplyItems.length, libraryBooks.length, assetItems.length]);

  // ==========================================
  // TESORERÍA & PENSIONES
  // ==========================================
  const createStudentFee = useCallback(
    async (fee: Omit<StudentFee, "id" | "totalAmount">): Promise<StudentFee> => {
      const uid = requireUid();
      const periodId = await resolveAcademicPeriodId(fee.academicPeriodId);
      const totalAmount = Math.max(0, Number(fee.originalAmount) - Number(fee.discountAmount) + Number(fee.penaltyAmount));
      const guardianEmail = resolveGuardianEmailForStudent(fee.studentId);

      const { data: row, error: err } = await supabase
        .from("student_fees")
        .insert({
          id: generateUuid(),
          student_id: fee.studentId,
          academic_period_id: periodId,
          concept: clampStr(fee.concept, 160),
          month: fee.month ?? null,
          year: Number(fee.year) || new Date().getFullYear(),
          original_amount: Math.max(0, Number(fee.originalAmount) || 0),
          discount_amount: Math.max(0, Number(fee.discountAmount) || 0),
          penalty_amount: Math.max(0, Number(fee.penaltyAmount) || 0),
          total_amount: totalAmount,
          due_date: normalizeDateOrNull(fee.dueDate) || new Date().toISOString().split("T")[0],
          status: fee.status || "Pendiente",
          notes: clampOptStr(fee.notes, 500),
          paid_at: fee.paidAt || null,
          receipt_id: asUuidOrNull(fee.receiptId),
          guardian_email: clampOptStr(guardianEmail, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "student_fees");
      const created = rowToStudentFee(row);
      setStudentFees((prev) => [...prev, created]);
      await logAction("CREAR", "Tesorería", `Se generó cuota "${created.concept}" (S/ ${created.totalAmount.toFixed(2)}).`, created.id);
      return created;
    },
    [requireUid, resolveAcademicPeriodId, resolveGuardianEmailForStudent, logAction]
  );

  const generateSectionFees = useCallback(
    async (sectionId: string, concept: string, amount: number, dueDate: string, month?: number): Promise<number> => {
      const uid = requireUid();
      const periodId = await resolveAcademicPeriodId();
      const enrolledInSection = enrollments.filter((e) => e.sectionId === sectionId && e.status === "Matriculado");
      if (enrolledInSection.length === 0) return 0;

      const year = new Date().getFullYear();
      const cleanDue = normalizeDateOrNull(dueDate) || new Date().toISOString().split("T")[0];
      const rows: any[] = [];

      for (const enr of enrolledInSection) {
        const exists = studentFees.some(
          (f) => f.studentId === enr.studentId && f.concept.toLowerCase() === concept.toLowerCase() && f.year === year
        );
        if (exists) continue;
        const guardianEmail = resolveGuardianEmailForStudent(enr.studentId);
        rows.push({
          id: generateUuid(),
          student_id: enr.studentId,
          academic_period_id: periodId,
          concept: clampStr(concept, 160),
          month: month ?? null,
          year,
          original_amount: Math.max(0, Number(amount) || 0),
          discount_amount: 0,
          penalty_amount: 0,
          total_amount: Math.max(0, Number(amount) || 0),
          due_date: cleanDue,
          status: "Pendiente",
          guardian_email: clampOptStr(guardianEmail, 160),
          owner_uid: uid,
        });
      }

      if (rows.length === 0) return 0;

      const { data: inserted, error: err } = await supabase.from("student_fees").insert(rows).select("*");
      if (err) throw formatSupabaseError(err, "student_fees");
      const mapped = (inserted || []).map(rowToStudentFee);
      setStudentFees((prev) => [...prev, ...mapped]);
      await logAction(
        "CREAR",
        "Tesorería",
        `Generación masiva de ${mapped.length} cuota(s) de "${concept}" (S/ ${Number(amount).toFixed(2)}).`,
        sectionId
      );
      return mapped.length;
    },
    [requireUid, resolveAcademicPeriodId, enrollments, studentFees, resolveGuardianEmailForStudent, logAction]
  );

  const updateStudentFee = useCallback(
    async (id: string, data: Partial<StudentFee>) => {
      requireUid();
      const existing = studentFees.find((f) => f.id === id);
      if (!existing) return;

      const merged = { ...existing, ...data };
      const totalAmount = Math.max(
        0,
        Number(merged.originalAmount) - Number(merged.discountAmount) + Number(merged.penaltyAmount)
      );

      const { data: updated, error: err } = await supabase
        .from("student_fees")
        .update({
          concept: clampStr(merged.concept, 160),
          original_amount: Math.max(0, Number(merged.originalAmount)),
          discount_amount: Math.max(0, Number(merged.discountAmount)),
          penalty_amount: Math.max(0, Number(merged.penaltyAmount)),
          total_amount: totalAmount,
          due_date: normalizeDateOrNull(merged.dueDate) || existing.dueDate,
          status: merged.status,
          notes: clampOptStr(merged.notes, 500),
          paid_at: merged.paidAt || null,
          receipt_id: asUuidOrNull(merged.receiptId),
        })
        .eq("id", id)
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "student_fees");
      const mapped = rowToStudentFee(updated);
      setStudentFees((prev) => prev.map((f) => (f.id === id ? mapped : f)));
      await logAction("EDITAR", "Tesorería", `Se actualizó la cuota "${mapped.concept}".`, id);
    },
    [requireUid, studentFees, logAction]
  );

  const deleteStudentFee = useCallback(
    async (id: string) => {
      requireUid();
      const { error: err } = await supabase.from("student_fees").delete().eq("id", id);
      if (err) throw formatSupabaseError(err, "student_fees");
      setStudentFees((prev) => prev.filter((f) => f.id !== id));
      await logAction("ELIMINAR", "Tesorería", `Se eliminó la cuota (${id}).`, id);
    },
    [requireUid, logAction]
  );

  const processPayment = useCallback(
    async (data: {
      studentId: string;
      feeIds: string[];
      paymentMethod: PaymentReceipt["paymentMethod"];
      receiptType: PaymentReceipt["receiptType"];
      referenceCode?: string;
      notes?: string;
      cashierName: string;
    }): Promise<PaymentReceipt> => {
      const uid = requireUid();
      const targetFees = studentFees.filter((f) => data.feeIds.includes(f.id) && f.status !== "Pagado");
      if (targetFees.length === 0) {
        throw new Error("Seleccione al menos una cuota pendiente para procesar el cobro.");
      }

      const totalPaid = targetFees.reduce((sum, f) => sum + f.totalAmount, 0);
      const series =
        data.receiptType === "Factura" ? "F001" : data.receiptType === "Boleta Electrónica" ? "B001" : "R001";
      const nextNum = (paymentReceipts.length + 1).toString().padStart(5, "0");
      const receiptNumber = `${series}-${nextNum}-${Math.floor(10 + Math.random() * 89)}`;
      const receiptId = generateUuid();
      const today = new Date().toISOString().split("T")[0];
      const nowIso = new Date().toISOString();

      const rel = studentGuardians.find((sg) => sg.studentId === data.studentId);
      const guardianId = asUuidOrNull(rel?.guardianId);
      const guardianEmail = resolveGuardianEmailForStudent(data.studentId);

      const { data: recRow, error: recErr } = await supabase
        .from("payment_receipts")
        .insert({
          id: receiptId,
          receipt_number: clampStr(receiptNumber, 40),
          series,
          receipt_type: data.receiptType,
          student_id: data.studentId,
          guardian_id: guardianId,
          fee_ids: targetFees.map((f) => f.id),
          concepts: clampStrList(targetFees.map((f) => f.concept), 50, 160),
          subtotal: totalPaid,
          tax_amount: 0,
          total_paid: totalPaid,
          payment_method: data.paymentMethod,
          payment_date: today,
          reference_code: clampOptStr(data.referenceCode, 80),
          cashier_name: clampStr(data.cashierName || currentUser.name, 160),
          status: "Emitido",
          notes: clampOptStr(data.notes, 500),
          guardian_email: clampOptStr(guardianEmail, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (recErr) throw formatSupabaseError(recErr, "payment_receipts");

      // Insert junction table links
      await supabase.from("payment_receipt_fees").insert(
        targetFees.map((f) => ({
          receipt_id: receiptId,
          fee_id: f.id,
        }))
      );

      // Update paid student_fees
      const targetFeeIds = targetFees.map((f) => f.id);
      const { data: updatedFees, error: feeErr } = await supabase
        .from("student_fees")
        .update({
          status: "Pagado",
          paid_at: nowIso,
          receipt_id: receiptId,
        })
        .in("id", targetFeeIds)
        .select("*");

      if (feeErr) throw formatSupabaseError(feeErr, "student_fees");

      const createdReceipt = rowToPaymentReceipt(recRow);
      setPaymentReceipts((prev) => [createdReceipt, ...prev]);

      const updatedFeeMap = new Map<string, StudentFee>();
      (updatedFees || []).forEach((r) => {
        const m = rowToStudentFee(r);
        updatedFeeMap.set(m.id, m);
      });
      setStudentFees((prev) => prev.map((f) => updatedFeeMap.get(f.id) || f));

      await logAction(
        "CREAR",
        "Tesorería",
        `Se emitió ${createdReceipt.receiptType} ${createdReceipt.receiptNumber} por S/ ${totalPaid.toFixed(2)}.`,
        createdReceipt.id
      );

      return createdReceipt;
    },
    [requireUid, studentFees, paymentReceipts.length, studentGuardians, resolveGuardianEmailForStudent, currentUser.name, logAction]
  );

  const cancelReceipt = useCallback(
    async (receiptId: string, reason?: string) => {
      requireUid();
      const target = paymentReceipts.find((r) => r.id === receiptId);
      if (!target) return;

      const { data: updatedRec, error: recErr } = await supabase
        .from("payment_receipts")
        .update({
          status: "Anulado",
          notes: clampOptStr(reason ? `Anulado: ${reason}` : "Comprobante anulado", 500),
        })
        .eq("id", receiptId)
        .select("*")
        .single();

      if (recErr) throw formatSupabaseError(recErr, "payment_receipts");

      if (target.feeIds.length > 0) {
        const { data: revertedFees, error: feeErr } = await supabase
          .from("student_fees")
          .update({
            status: "Pendiente",
            paid_at: null,
            receipt_id: null,
          })
          .in("id", target.feeIds)
          .select("*");

        if (feeErr) throw formatSupabaseError(feeErr, "student_fees");
        const revertedMap = new Map<string, StudentFee>();
        (revertedFees || []).forEach((r) => {
          const m = rowToStudentFee(r);
          revertedMap.set(m.id, m);
        });
        setStudentFees((prev) => prev.map((f) => revertedMap.get(f.id) || f));
      }

      const mappedRec = rowToPaymentReceipt(updatedRec);
      setPaymentReceipts((prev) => prev.map((r) => (r.id === receiptId ? mappedRec : r)));

      await logAction(
        "EDITAR",
        "Tesorería",
        `Se anuló el comprobante ${target.receiptNumber} (${reason || "Sin motivo especificado"}).`,
        receiptId
      );
    },
    [requireUid, paymentReceipts, logAction]
  );

  const addSchoolExpense = useCallback(
    async (expense: Omit<SchoolExpense, "id">): Promise<SchoolExpense> => {
      const uid = requireUid();
      const { data: row, error: err } = await supabase
        .from("school_expenses")
        .insert({
          id: generateUuid(),
          category: expense.category,
          description: clampStr(expense.description, 500),
          amount: Math.max(0, Number(expense.amount) || 0),
          expense_date: normalizeDateOrNull(expense.expenseDate) || new Date().toISOString().split("T")[0],
          supplier_name: clampStr(expense.supplierName, 160),
          supplier_ruc: clampOptStr(expense.supplierRuc, 20),
          receipt_number: clampOptStr(expense.receiptNumber, 60),
          payment_method: expense.paymentMethod,
          recorded_by: clampStr(expense.recordedBy || currentUser.name, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "school_expenses");
      const created = rowToSchoolExpense(row);
      setSchoolExpenses((prev) => [created, ...prev]);
      await logAction(
        "CREAR",
        "Tesorería",
        `Se registró egreso "${created.category}" por S/ ${created.amount.toFixed(2)}.`,
        created.id
      );
      return created;
    },
    [requireUid, currentUser.name, logAction]
  );

  const deleteSchoolExpense = useCallback(
    async (id: string) => {
      requireUid();
      const { error: err } = await supabase.from("school_expenses").delete().eq("id", id);
      if (err) throw formatSupabaseError(err, "school_expenses");
      setSchoolExpenses((prev) => prev.filter((e) => e.id !== id));
      await logAction("ELIMINAR", "Tesorería", `Se eliminó el registro de egreso (${id}).`, id);
    },
    [requireUid, logAction]
  );

  // ==========================================
  // ADMISIÓN & PREMATRÍCULA
  // ==========================================
  const createApplicant = useCallback(
    async (data: Omit<AdmissionApplicant, "id" | "applicantCode" | "submissionDate">): Promise<AdmissionApplicant> => {
      const uid = requireUid();
      const year = new Date().getFullYear();
      const code = `POST-${year}-${(admissionApplicants.length + 1).toString().padStart(3, "0")}-${Math.floor(10 + Math.random() * 89)}`;

      const { data: row, error: err } = await supabase
        .from("admission_applicants")
        .insert({
          id: generateUuid(),
          applicant_code: clampStr(code, 40),
          student_first_name: clampStr(data.studentFirstName, 100),
          student_last_name: clampStr(data.studentLastName, 100),
          dni: clampStr(data.dni, 20),
          birth_date: normalizeDateOrNull(data.birthDate),
          gender: data.gender === "F" ? "F" : "M",
          target_level: data.targetLevel,
          target_grade_id: asUuidOrNull(data.targetGradeId),
          previous_school: clampOptStr(data.previousSchool, 160),
          guardian_name: clampStr(data.guardianName, 160),
          guardian_dni: clampStr(data.guardianDni, 20),
          guardian_phone: clampStr(data.guardianPhone, 40),
          guardian_email: clampStr(data.guardianEmail.toLowerCase(), 160),
          guardian_relationship: clampStr(data.guardianRelationship, 60),
          submission_date: new Date().toISOString().split("T")[0],
          status: data.status || "Postulado",
          documents_checked: data.documentsChecked || {
            birthCertificate: false,
            previousGradesCard: false,
            dniCopies: false,
            medicalCertificate: false,
            psychologicalReport: false,
          },
          interview_date: normalizeDateOrNull(data.interviewDate),
          interview_notes: clampOptStr(data.interviewNotes, 1000),
          evaluated_by: clampOptStr(data.evaluatedBy, 160),
          assigned_section_id: asUuidOrNull(data.assignedSectionId),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "admission_applicants");
      const created = rowToAdmissionApplicant(row);
      setAdmissionApplicants((prev) => [created, ...prev]);
      await logAction(
        "CREAR",
        "Admisiones",
        `Se registró postulante ${created.studentFirstName} ${created.studentLastName} (${created.applicantCode}).`,
        created.id
      );
      return created;
    },
    [requireUid, admissionApplicants.length, logAction]
  );

  const updateApplicantStatus = useCallback(
    async (
      id: string,
      status: AdmissionApplicant["status"],
      interviewNotes?: string,
      assignedSectionId?: string
    ) => {
      requireUid();
      const patch: Record<string, any> = {
        status,
        evaluated_by: clampStr(currentUser.name, 160),
      };
      if (interviewNotes !== undefined) patch.interview_notes = clampOptStr(interviewNotes, 1000);
      if (assignedSectionId !== undefined) patch.assigned_section_id = asUuidOrNull(assignedSectionId);

      const { data: updated, error: err } = await supabase
        .from("admission_applicants")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "admission_applicants");
      const mapped = rowToAdmissionApplicant(updated);
      setAdmissionApplicants((prev) => prev.map((a) => (a.id === id ? mapped : a)));
      await logAction("EDITAR", "Admisiones", `Postulante (${id}) actualizado a estado "${status}".`, id);
    },
    [requireUid, currentUser.name, logAction]
  );

  const deleteApplicant = useCallback(
    async (id: string) => {
      requireUid();
      const { error: err } = await supabase.from("admission_applicants").delete().eq("id", id);
      if (err) throw formatSupabaseError(err, "admission_applicants");
      setAdmissionApplicants((prev) => prev.filter((a) => a.id !== id));
      await logAction("ELIMINAR", "Admisiones", `Se eliminó la ficha de admisión (${id}).`, id);
    },
    [requireUid, logAction]
  );

  const convertApplicantToEnrolledStudent = useCallback(
    async (applicantId: string, sectionId: string) => {
      const applicant = admissionApplicants.find((a) => a.id === applicantId);
      if (!applicant) throw new Error("Postulante no encontrado.");

      const nameParts = applicant.guardianName.trim().split(" ");
      const gFirstName = nameParts[0] || applicant.guardianName;
      const gLastName = nameParts.slice(1).join(" ") || "-";
      const validRel = (["Padre", "Madre", "Tutor Legal", "Apoderado"].includes(applicant.guardianRelationship)
        ? applicant.guardianRelationship
        : "Apoderado") as "Padre" | "Madre" | "Tutor Legal" | "Apoderado";

      await addStudent(
        {
          firstName: applicant.studentFirstName,
          lastName: applicant.studentLastName,
          dni: applicant.dni,
          birthDate: applicant.birthDate,
          gender: applicant.gender,
          address: "",
          status: "Activo",
        },
        {
          isNew: true,
          isPrimary: true,
          guardian: {
            firstName: gFirstName,
            lastName: gLastName,
            dni: applicant.guardianDni,
            phone: applicant.guardianPhone,
            email: applicant.guardianEmail,
            address: "",
            relationship: validRel,
            status: "Activo",
          },
        },
        undefined,
        {
          gradeId: applicant.targetGradeId,
          sectionId,
          remarks: `Ingresante vía Admisión (${applicant.applicantCode})`,
        }
      );

      await updateApplicantStatus(applicantId, "Vacante Reservada", applicant.interviewNotes, sectionId);
    },
    [admissionApplicants, addStudent, updateApplicantStatus]
  );

  // ==========================================
  // RECURSOS HUMANOS & PLANILLAS
  // ==========================================
  const generateMonthlyPayroll = useCallback(
    async (month: number, year: number): Promise<number> => {
      const uid = requireUid();
      const activeTeachers = teachers.filter((t) => t.status === "Activo");
      const rows: any[] = [];

      for (const teacher of activeTeachers) {
        const exists = staffPayrolls.some(
          (p) => p.teacherId === teacher.id && p.month === month && p.year === year
        );
        if (exists) continue;

        const baseSalary = 2800;
        const pedagogicalHours = 120;
        const hourlyRate = Number((baseSalary / pedagogicalHours).toFixed(2));
        const bonusAmount = 250;
        const monthLogs = staffAttendanceLogs.filter((l) => {
          const d = new Date(l.date);
          return l.teacherId === teacher.id && d.getMonth() + 1 === month && d.getFullYear() === year;
        });
        const totalLateMinutes = monthLogs.reduce((acc, l) => acc + (l.minutesLate || 0), 0);
        const absences = monthLogs.filter((l) => l.status === "Falta").length;

        const deductionTardiness = Number(((totalLateMinutes / 60) * hourlyRate).toFixed(2));
        const deductionAbsences = Number((absences * (baseSalary / 30)).toFixed(2));
        const deductionPensionSystem = Number(((baseSalary + bonusAmount) * 0.13).toFixed(2));
        const totalDeductions = Number((deductionTardiness + deductionAbsences + deductionPensionSystem).toFixed(2));
        const netPayable = Math.max(0, Number((baseSalary + bonusAmount - totalDeductions).toFixed(2)));

        rows.push({
          id: generateUuid(),
          teacher_id: teacher.id,
          month,
          year,
          base_salary: baseSalary,
          pedagogical_hours: pedagogicalHours,
          hourly_rate: hourlyRate,
          bonus_amount: bonusAmount,
          deduction_tardiness: deductionTardiness,
          deduction_absences: deductionAbsences,
          deduction_pension_system: deductionPensionSystem,
          total_deductions: totalDeductions,
          net_payable: netPayable,
          status: "Calculado",
          pension_system_name: "AFP Integra",
          owner_uid: uid,
        });
      }

      if (rows.length === 0) return 0;

      const { data: inserted, error: err } = await supabase.from("staff_payrolls").insert(rows).select("*");
      if (err) throw formatSupabaseError(err, "staff_payrolls");
      const mapped = (inserted || []).map(rowToStaffPayroll);
      setStaffPayrolls((prev) => [...mapped, ...prev]);
      await logAction("CREAR", "RRHH", `Se generó la planilla ${month}/${year} para ${mapped.length} docente(s).`);
      return mapped.length;
    },
    [requireUid, teachers, staffPayrolls, staffAttendanceLogs, logAction]
  );

  const updatePayrollItem = useCallback(
    async (id: string, data: Partial<StaffPayrollItem>) => {
      requireUid();
      const existing = staffPayrolls.find((p) => p.id === id);
      if (!existing) return;

      const merged = { ...existing, ...data };
      const totalDeductions = Number(
        (
          Number(merged.deductionTardiness) +
          Number(merged.deductionAbsences) +
          Number(merged.deductionPensionSystem)
        ).toFixed(2)
      );
      const netPayable = Math.max(
        0,
        Number((Number(merged.baseSalary) + Number(merged.bonusAmount) - totalDeductions).toFixed(2))
      );

      const { data: updated, error: err } = await supabase
        .from("staff_payrolls")
        .update({
          base_salary: Number(merged.baseSalary),
          pedagogical_hours: Number(merged.pedagogicalHours),
          hourly_rate: Number(merged.hourlyRate),
          bonus_amount: Number(merged.bonusAmount),
          deduction_tardiness: Number(merged.deductionTardiness),
          deduction_absences: Number(merged.deductionAbsences),
          deduction_pension_system: Number(merged.deductionPensionSystem),
          total_deductions: totalDeductions,
          net_payable: netPayable,
          status: merged.status,
          payment_date: normalizeDateOrNull(merged.paymentDate),
          payment_method: merged.paymentMethod || null,
          bank_account: clampOptStr(merged.bankAccount, 80),
          pension_system_name: merged.pensionSystemName || null,
        })
        .eq("id", id)
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "staff_payrolls");
      const mapped = rowToStaffPayroll(updated);
      setStaffPayrolls((prev) => prev.map((p) => (p.id === id ? mapped : p)));
      await logAction("EDITAR", "RRHH", `Se actualizó boleta de planilla (${id}).`, id);
    },
    [requireUid, staffPayrolls, logAction]
  );

  const markPayrollAsPaid = useCallback(
    async (id: string, paymentMethod: PaymentReceipt["paymentMethod"], bankAccount?: string) => {
      await updatePayrollItem(id, {
        status: "Pagado",
        paymentDate: new Date().toISOString().split("T")[0],
        paymentMethod,
        bankAccount,
      });
    },
    [updatePayrollItem]
  );

  const recordStaffAttendance = useCallback(
    async (log: Omit<StaffAttendanceLog, "id">): Promise<StaffAttendanceLog> => {
      const uid = requireUid();
      const { data: row, error: err } = await supabase
        .from("staff_attendance_logs")
        .insert({
          id: generateUuid(),
          teacher_id: log.teacherId,
          date: normalizeDateOrNull(log.date) || new Date().toISOString().split("T")[0],
          check_in_time: normalizeTimeOrNull(log.checkInTime) || "08:00:00",
          check_out_time: normalizeTimeOrNull(log.checkOutTime),
          status: log.status,
          minutes_late: Math.max(0, Number(log.minutesLate) || 0),
          notes: clampOptStr(log.notes, 500),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "staff_attendance_logs");
      const created = rowToStaffAttendance(row);
      setStaffAttendanceLogs((prev) => [created, ...prev]);
      await logAction("ASISTENCIA", "RRHH", `Marcación docente registrada (${created.status}).`, created.id);
      return created;
    },
    [requireUid, logAction]
  );

  // ==========================================
  // LOGÍSTICA, ACTIVOS & BIBLIOTECA
  // ==========================================
  const addAssetItem = useCallback(
    async (asset: Omit<AssetInventoryItem, "id">): Promise<AssetInventoryItem> => {
      const uid = requireUid();
      const { data: row, error: err } = await supabase
        .from("asset_items")
        .insert({
          id: generateUuid(),
          code: clampStr(asset.code, 40),
          name: clampStr(asset.name, 200),
          category: asset.category,
          location: clampStr(asset.location, 160),
          quantity: Math.max(0, Number(asset.quantity) || 1),
          condition: asset.condition,
          purchase_date: normalizeDateOrNull(asset.purchaseDate) || new Date().toISOString().split("T")[0],
          purchase_value: Math.max(0, Number(asset.purchaseValue) || 0),
          serial_number: clampOptStr(asset.serialNumber, 80),
          responsible_person: clampStr(asset.responsiblePerson, 160),
          notes: clampOptStr(asset.notes, 500),
          is_shared: true,
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "asset_items");
      const created = rowToAssetItem(row);
      setAssetItems((prev) => [...prev, created]);
      await logAction("CREAR", "Logística", `Se registró activo fijo "${created.name}" (${created.code}).`, created.id);
      return created;
    },
    [requireUid, logAction]
  );

  const updateAssetItem = useCallback(
    async (id: string, data: Partial<AssetInventoryItem>) => {
      requireUid();
      const patch: Record<string, any> = {};
      if (data.code !== undefined) patch.code = clampStr(data.code, 40);
      if (data.name !== undefined) patch.name = clampStr(data.name, 200);
      if (data.category !== undefined) patch.category = data.category;
      if (data.location !== undefined) patch.location = clampStr(data.location, 160);
      if (data.quantity !== undefined) patch.quantity = Math.max(0, Number(data.quantity));
      if (data.condition !== undefined) patch.condition = data.condition;
      if (data.purchaseDate !== undefined) patch.purchase_date = normalizeDateOrNull(data.purchaseDate);
      if (data.purchaseValue !== undefined) patch.purchase_value = Math.max(0, Number(data.purchaseValue));
      if (data.serialNumber !== undefined) patch.serial_number = clampOptStr(data.serialNumber, 80);
      if (data.responsiblePerson !== undefined) patch.responsible_person = clampStr(data.responsiblePerson, 160);
      if (data.notes !== undefined) patch.notes = clampOptStr(data.notes, 500);

      const { data: updated, error: err } = await supabase
        .from("asset_items")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "asset_items");
      const mapped = rowToAssetItem(updated);
      setAssetItems((prev) => prev.map((a) => (a.id === id ? mapped : a)));
    },
    [requireUid]
  );

  const deleteAssetItem = useCallback(
    async (id: string) => {
      requireUid();
      const { error: err } = await supabase.from("asset_items").delete().eq("id", id);
      if (err) throw formatSupabaseError(err, "asset_items");
      setAssetItems((prev) => prev.filter((a) => a.id !== id));
    },
    [requireUid]
  );

  const addLibraryBook = useCallback(
    async (book: Omit<LibraryBook, "id">): Promise<LibraryBook> => {
      const uid = requireUid();
      const total = Math.max(0, Number(book.totalCopies) || 1);
      const avail = Math.min(total, Math.max(0, Number(book.availableCopies ?? total)));

      const { data: row, error: err } = await supabase
        .from("library_books")
        .insert({
          id: generateUuid(),
          isbn: clampOptStr(book.isbn, 40),
          code: clampStr(book.code, 40),
          title: clampStr(book.title, 200),
          author: clampStr(book.author, 160),
          editorial: clampOptStr(book.editorial, 120),
          subject_category: clampStr(book.subjectCategory, 80),
          total_copies: total,
          available_copies: avail,
          shelf_location: clampStr(book.shelfLocation, 80),
          publication_year: book.publicationYear ?? null,
          is_shared: true,
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "library_books");
      const created = rowToLibraryBook(row);
      setLibraryBooks((prev) => [...prev, created]);
      return created;
    },
    [requireUid]
  );

  const updateLibraryBook = useCallback(
    async (id: string, data: Partial<LibraryBook>) => {
      requireUid();
      const patch: Record<string, any> = {};
      if (data.isbn !== undefined) patch.isbn = clampOptStr(data.isbn, 40);
      if (data.code !== undefined) patch.code = clampStr(data.code, 40);
      if (data.title !== undefined) patch.title = clampStr(data.title, 200);
      if (data.author !== undefined) patch.author = clampStr(data.author, 160);
      if (data.editorial !== undefined) patch.editorial = clampOptStr(data.editorial, 120);
      if (data.subjectCategory !== undefined) patch.subject_category = clampStr(data.subjectCategory, 80);
      if (data.totalCopies !== undefined) patch.total_copies = Math.max(0, Number(data.totalCopies));
      if (data.availableCopies !== undefined) patch.available_copies = Math.max(0, Number(data.availableCopies));
      if (data.shelfLocation !== undefined) patch.shelf_location = clampStr(data.shelfLocation, 80);
      if (data.publicationYear !== undefined) patch.publication_year = data.publicationYear;

      const { data: updated, error: err } = await supabase
        .from("library_books")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "library_books");
      const mapped = rowToLibraryBook(updated);
      setLibraryBooks((prev) => prev.map((b) => (b.id === id ? mapped : b)));
    },
    [requireUid]
  );

  const deleteLibraryBook = useCallback(
    async (id: string) => {
      requireUid();
      const { error: err } = await supabase.from("library_books").delete().eq("id", id);
      if (err) throw formatSupabaseError(err, "library_books");
      setLibraryBooks((prev) => prev.filter((b) => b.id !== id));
    },
    [requireUid]
  );

  const borrowBook = useCallback(
    async (data: {
      bookId: string;
      borrowerType: "student" | "teacher";
      borrowerId: string;
      borrowerName: string;
      dueDate: string;
    }): Promise<LibraryLoan> => {
      const uid = requireUid();
      const book = libraryBooks.find((b) => b.id === data.bookId);
      if (!book || book.availableCopies <= 0) {
        throw new Error("No hay ejemplares disponibles para préstamo.");
      }

      const borrowerUuid = asUuidOrNull(data.borrowerId);
      if (!borrowerUuid) {
        throw new Error("Seleccione un estudiante o docente válido para el préstamo.");
      }

      const { data: loanRow, error: loanErr } = await supabase
        .from("library_loans")
        .insert({
          id: generateUuid(),
          book_id: data.bookId,
          borrower_type: data.borrowerType,
          borrower_student_id: data.borrowerType === "student" ? borrowerUuid : null,
          borrower_teacher_id: data.borrowerType === "teacher" ? borrowerUuid : null,
          borrower_name: clampStr(data.borrowerName, 160),
          loan_date: new Date().toISOString().split("T")[0],
          due_date: normalizeDateOrNull(data.dueDate) || new Date().toISOString().split("T")[0],
          status: "Activo",
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (loanErr) throw formatSupabaseError(loanErr, "library_loans");

      const { data: updatedBook, error: bookErr } = await supabase
        .from("library_books")
        .update({ available_copies: Math.max(0, book.availableCopies - 1) })
        .eq("id", book.id)
        .select("*")
        .single();

      if (bookErr) throw formatSupabaseError(bookErr, "library_books");

      const createdLoan = rowToLibraryLoan(loanRow);
      setLibraryLoans((prev) => [createdLoan, ...prev]);
      const mappedBook = rowToLibraryBook(updatedBook);
      setLibraryBooks((prev) => prev.map((b) => (b.id === book.id ? mappedBook : b)));
      await logAction("CREAR", "Logística", `Préstamo de "${book.title}" a ${createdLoan.borrowerName}.`, createdLoan.id);
      return createdLoan;
    },
    [requireUid, libraryBooks, logAction]
  );

  const returnBook = useCallback(
    async (loanId: string, condition?: string) => {
      requireUid();
      const loan = libraryLoans.find((l) => l.id === loanId);
      if (!loan || loan.status === "Devuelto") return;

      const { data: updatedLoan, error: loanErr } = await supabase
        .from("library_loans")
        .update({
          status: "Devuelto",
          return_date: new Date().toISOString().split("T")[0],
          condition_on_return: clampOptStr(condition || "Buen estado", 160),
        })
        .eq("id", loanId)
        .select("*")
        .single();

      if (loanErr) throw formatSupabaseError(loanErr, "library_loans");

      const book = libraryBooks.find((b) => b.id === loan.bookId);
      if (book) {
        const nextAvail = Math.min(book.totalCopies, book.availableCopies + 1);
        const { data: updatedBook } = await supabase
          .from("library_books")
          .update({ available_copies: nextAvail })
          .eq("id", book.id)
          .select("*")
          .single();
        if (updatedBook) {
          const mappedBook = rowToLibraryBook(updatedBook);
          setLibraryBooks((prev) => prev.map((b) => (b.id === book.id ? mappedBook : b)));
        }
      }

      const mappedLoan = rowToLibraryLoan(updatedLoan);
      setLibraryLoans((prev) => prev.map((l) => (l.id === loanId ? mappedLoan : l)));
      await logAction("EDITAR", "Logística", `Devolución registrada del préstamo (${loanId}).`, loanId);
    },
    [requireUid, libraryLoans, libraryBooks, logAction]
  );

  const addSupplyItem = useCallback(
    async (supply: Omit<SchoolSupplyItem, "id">): Promise<SchoolSupplyItem> => {
      const uid = requireUid();
      const { data: row, error: err } = await supabase
        .from("supply_items")
        .insert({
          id: generateUuid(),
          code: clampStr(supply.code, 40),
          name: clampStr(supply.name, 200),
          category: supply.category,
          unit: supply.unit,
          stock: Math.max(0, Number(supply.stock) || 0),
          min_stock: Math.max(0, Number(supply.minStock) || 0),
          unit_price: Math.max(0, Number(supply.unitPrice) || 0),
          location: clampStr(supply.location, 160),
          is_shared: true,
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "supply_items");
      const created = rowToSupplyItem(row);
      setSupplyItems((prev) => [...prev, created]);
      return created;
    },
    [requireUid]
  );

  const updateSupplyStock = useCallback(
    async (id: string, newStock: number) => {
      requireUid();
      const { data: updated, error: err } = await supabase
        .from("supply_items")
        .update({ stock: Math.max(0, Number(newStock) || 0) })
        .eq("id", id)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "supply_items");
      const mapped = rowToSupplyItem(updated);
      setSupplyItems((prev) => prev.map((s) => (s.id === id ? mapped : s)));
    },
    [requireUid]
  );

  const deleteSupplyItem = useCallback(
    async (id: string) => {
      requireUid();
      const { error: err } = await supabase.from("supply_items").delete().eq("id", id);
      if (err) throw formatSupabaseError(err, "supply_items");
      setSupplyItems((prev) => prev.filter((s) => s.id !== id));
    },
    [requireUid]
  );

  // ==========================================
  // BIENESTAR ESTUDIANTIL, TÓPICO & PSICOPEDAGOGÍA
  // ==========================================
  const saveMedicalRecord = useCallback(
    async (record: Omit<StudentMedicalRecord, "id">): Promise<StudentMedicalRecord> => {
      const uid = requireUid();
      const existing = medicalRecords.find((m) => m.studentId === record.studentId);
      const id = existing?.id || generateUuid();

      const { data: row, error: err } = await supabase
        .from("medical_records")
        .upsert(
          {
            id,
            student_id: record.studentId,
            blood_type: record.bloodType,
            allergies: clampStrList(record.allergies, 30, 120),
            chronic_conditions: clampStrList(record.chronicConditions, 30, 120),
            health_insurance: clampStr(record.healthInsurance, 120),
            emergency_contact_name: clampStr(record.emergencyContactName, 160),
            emergency_contact_phone: clampStr(record.emergencyContactPhone, 40),
            weight_kg: record.weightKg ?? null,
            height_cm: record.heightCm ?? null,
            vaccines_complete: Boolean(record.vaccinesComplete),
            medical_notes: clampOptStr(record.medicalNotes, 1000),
            owner_uid: uid,
          },
          { onConflict: "student_id" }
        )
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "medical_records");
      const saved = rowToMedicalRecord(row);
      setMedicalRecords((prev) => {
        const idx = prev.findIndex((m) => m.studentId === saved.studentId);
        return idx >= 0 ? prev.map((m) => (m.studentId === saved.studentId ? saved : m)) : [...prev, saved];
      });
      await logAction("EDITAR", "Bienestar", `Se guardó ficha médica del estudiante (${record.studentId}).`, saved.id);
      return saved;
    },
    [requireUid, medicalRecords, logAction]
  );

  const recordInfirmaryVisit = useCallback(
    async (visit: Omit<InfirmaryAttention, "id" | "attentionCode">): Promise<InfirmaryAttention> => {
      const uid = requireUid();
      const year = new Date().getFullYear();
      const code = `TOP-${year}-${(infirmaryAttentions.length + 1).toString().padStart(3, "0")}-${Math.floor(10 + Math.random() * 89)}`;

      const { data: row, error: err } = await supabase
        .from("infirmary_attentions")
        .insert({
          id: generateUuid(),
          attention_code: clampStr(code, 40),
          student_id: visit.studentId,
          date: normalizeDateOrNull(visit.date) || new Date().toISOString().split("T")[0],
          time: normalizeTimeOrNull(visit.time) || "10:00:00",
          reason: visit.reason,
          symptoms: clampStr(visit.symptoms, 1000),
          treatment_given: clampStr(visit.treatmentGiven, 1000),
          temperature: visit.temperature ?? null,
          rest_minutes: Math.max(0, Number(visit.restMinutes) || 0),
          notified_guardian: Boolean(visit.notifiedGuardian),
          guardian_notified_time: normalizeTimeOrNull(visit.guardianNotifiedTime),
          attended_by: clampStr(visit.attendedBy || currentUser.name, 160),
          status: visit.status || "En Tópico",
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "infirmary_attentions");
      const created = rowToInfirmaryAttention(row);
      setInfirmaryAttentions((prev) => [created, ...prev]);
      await logAction("CREAR", "Bienestar", `Atención en tópico ${created.attentionCode} (${created.reason}).`, created.id);
      return created;
    },
    [requireUid, infirmaryAttentions.length, currentUser.name, logAction]
  );

  const updateInfirmaryVisitStatus = useCallback(
    async (id: string, status: InfirmaryAttention["status"]) => {
      requireUid();
      const { data: updated, error: err } = await supabase
        .from("infirmary_attentions")
        .update({ status })
        .eq("id", id)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "infirmary_attentions");
      const mapped = rowToInfirmaryAttention(updated);
      setInfirmaryAttentions((prev) => prev.map((v) => (v.id === id ? mapped : v)));
    },
    [requireUid]
  );

  const createPsychopedagogyCase = useCallback(
    async (data: Omit<PsychopedagogyCase, "id" | "caseNumber">): Promise<PsychopedagogyCase> => {
      const uid = requireUid();
      const year = new Date().getFullYear();
      const caseNum = `PSI-${year}-${(psychopedagogyCases.length + 1).toString().padStart(2, "0")}-${Math.floor(10 + Math.random() * 89)}`;

      const { data: row, error: err } = await supabase
        .from("psychopedagogy_cases")
        .insert({
          id: generateUuid(),
          case_number: clampStr(caseNum, 40),
          student_id: data.studentId,
          referral_date: normalizeDateOrNull(data.referralDate) || new Date().toISOString().split("T")[0],
          referred_by: clampStr(data.referredBy, 160),
          category: data.category,
          description: clampStr(data.description, 2000),
          diagnosis_summary: clampOptStr(data.diagnosisSummary, 2000),
          status: data.status || "Abierto",
          sessions_held: Math.max(0, Number(data.sessionsHeld) || 0),
          recommendations_for_teachers: clampOptStr(data.recommendationsForTeachers, 1000),
          recommendations_for_guardians: clampOptStr(data.recommendationsForGuardians, 1000),
          specialist_name: clampStr(data.specialistName || currentUser.name, 160),
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "psychopedagogy_cases");
      const created = rowToPsychopedagogyCase(row);
      setPsychopedagogyCases((prev) => [created, ...prev]);
      await logAction("CREAR", "Bienestar", `Se aperturó caso psicopedagógico ${created.caseNumber}.`, created.id);
      return created;
    },
    [requireUid, psychopedagogyCases.length, currentUser.name, logAction]
  );

  const updatePsychopedagogyCase = useCallback(
    async (id: string, data: Partial<PsychopedagogyCase>) => {
      requireUid();
      const patch: Record<string, any> = {};
      if (data.status !== undefined) patch.status = data.status;
      if (data.diagnosisSummary !== undefined) patch.diagnosis_summary = clampOptStr(data.diagnosisSummary, 2000);
      if (data.sessionsHeld !== undefined) patch.sessions_held = Math.max(0, Number(data.sessionsHeld));
      if (data.recommendationsForTeachers !== undefined) {
        patch.recommendations_for_teachers = clampOptStr(data.recommendationsForTeachers, 1000);
      }
      if (data.recommendationsForGuardians !== undefined) {
        patch.recommendations_for_guardians = clampOptStr(data.recommendationsForGuardians, 1000);
      }

      const { data: updated, error: err } = await supabase
        .from("psychopedagogy_cases")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
      if (err) throw formatSupabaseError(err, "psychopedagogy_cases");
      const mapped = rowToPsychopedagogyCase(updated);
      setPsychopedagogyCases((prev) => prev.map((c) => (c.id === id ? mapped : c)));
    },
    [requireUid]
  );

  // ==========================================
  // SIAGIE MINEDU
  // ==========================================
  const generateSiagieNomina = useCallback(
    async (
      sectionId: string,
      reportType: SiagieOfficialReport["reportType"] = "Nómina Oficial de Matrícula (MINEDU)"
    ): Promise<SiagieOfficialReport> => {
      const uid = requireUid();
      const enrolled = enrollments.filter((e) => e.sectionId === sectionId && e.status === "Matriculado");
      const snapshot = enrolled
        .map((e) => students.find((s) => s.id === e.studentId))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
        .map((s) => ({
          studentId: s.id,
          studentCode: s.studentCode,
          dni: s.dni,
          fullName: `${s.lastName}, ${s.firstName}`,
          birthDate: s.birthDate || "",
          gender: s.gender,
        }));

      const { data: row, error: err } = await supabase
        .from("siagie_official_reports")
        .insert({
          id: generateUuid(),
          academic_year: new Date().getFullYear(),
          report_type: reportType,
          section_id: sectionId,
          generated_at: new Date().toISOString(),
          generated_by: clampStr(currentUser.name, 160),
          status: "Generado",
          student_data_snapshot: snapshot,
          owner_uid: uid,
        })
        .select("*")
        .single();

      if (err) throw formatSupabaseError(err, "siagie_official_reports");
      const created = rowToSiagieReport(row);
      setSiagieOfficialReports((prev) => [created, ...prev]);
      await logAction(
        "EXPORTAR",
        "SIAGIE",
        `Se generó "${reportType}" con ${snapshot.length} estudiante(s).`,
        created.id
      );
      return created;
    },
    [requireUid, enrollments, students, currentUser.name, logAction]
  );

  const value = useMemo<ErpContextType>(
    () => ({
      userRole,
      sessionUserRole,
      displayName,
      userProfile,
      isRoleLoading,
      systemUsers,
      isUsersLoading,
      refreshSystemUsers,
      createSystemUser,
      updateSystemUserRole,

      studentFees,
      paymentReceipts,
      schoolExpenses,
      generateSectionFees,
      createStudentFee,
      updateStudentFee,
      deleteStudentFee,
      processPayment,
      cancelReceipt,
      addSchoolExpense,
      deleteSchoolExpense,

      admissionApplicants,
      createApplicant,
      updateApplicantStatus,
      deleteApplicant,
      convertApplicantToEnrolledStudent,

      staffPayrolls,
      staffAttendanceLogs,
      generateMonthlyPayroll,
      updatePayrollItem,
      recordStaffAttendance,
      markPayrollAsPaid,

      assetItems,
      libraryBooks,
      libraryLoans,
      supplyItems,
      addAssetItem,
      updateAssetItem,
      deleteAssetItem,
      addLibraryBook,
      updateLibraryBook,
      deleteLibraryBook,
      borrowBook,
      returnBook,
      addSupplyItem,
      updateSupplyStock,
      deleteSupplyItem,

      medicalRecords,
      infirmaryAttentions,
      psychopedagogyCases,
      saveMedicalRecord,
      recordInfirmaryVisit,
      updateInfirmaryVisitStatus,
      createPsychopedagogyCase,
      updatePsychopedagogyCase,

      siagieOfficialReports,
      generateSiagieNomina,
    }),
    [
      userRole,
      sessionUserRole,
      displayName,
      userProfile,
      isRoleLoading,
      systemUsers,
      isUsersLoading,
      refreshSystemUsers,
      createSystemUser,
      updateSystemUserRole,
      studentFees,
      paymentReceipts,
      schoolExpenses,
      generateSectionFees,
      createStudentFee,
      updateStudentFee,
      deleteStudentFee,
      processPayment,
      cancelReceipt,
      addSchoolExpense,
      deleteSchoolExpense,
      admissionApplicants,
      createApplicant,
      updateApplicantStatus,
      deleteApplicant,
      convertApplicantToEnrolledStudent,
      staffPayrolls,
      staffAttendanceLogs,
      generateMonthlyPayroll,
      updatePayrollItem,
      recordStaffAttendance,
      markPayrollAsPaid,
      assetItems,
      libraryBooks,
      libraryLoans,
      supplyItems,
      addAssetItem,
      updateAssetItem,
      deleteAssetItem,
      addLibraryBook,
      updateLibraryBook,
      deleteLibraryBook,
      borrowBook,
      returnBook,
      addSupplyItem,
      updateSupplyStock,
      deleteSupplyItem,
      medicalRecords,
      infirmaryAttentions,
      psychopedagogyCases,
      saveMedicalRecord,
      recordInfirmaryVisit,
      updateInfirmaryVisitStatus,
      createPsychopedagogyCase,
      updatePsychopedagogyCase,
      siagieOfficialReports,
      generateSiagieNomina,
    ]
  );

  return <ErpContext.Provider value={value}>{children}</ErpContext.Provider>;
};

export const useErp = () => {
  const context = useContext(ErpContext);
  if (!context) {
    throw new Error("useErp must be used within an ErpProvider");
  }
  return context;
};
