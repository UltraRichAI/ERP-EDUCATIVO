import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import type { User } from "@supabase/supabase-js";
import { ErpUserRole, UserRole, UserSession } from "../types";
import { useSchoolDatabase } from "../lib/db";
import {
  supabase,
  BOOTSTRAPPED_ADMIN_EMAIL,
  clampStr,
  normalizeToErpRole,
  normalizeToUserRole,
} from "../lib/supabase";
import { useSupabaseAuth } from "./SupabaseAuthContext";
import { defaultAdminUser } from "../lib/seedData";

interface AuthContextType {
  currentUser: UserSession;
  erpRole: ErpUserRole;
  displayName: string;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  authError?: string | null;
  authUser: User | null;
  pendingVerificationEmail: string | null;
  isAuthorizedAccount: boolean;
  needsEmailVerification: boolean;
  unauthorizedReason: string | null;
  isRealAdmin: boolean;
  isSimulating: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  registerWithEmail: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ user: User | null; needsEmailConfirmation: boolean }>;
  resendVerificationEmail: (overrideEmail?: string) => Promise<void>;
  reloadCurrentUser: () => Promise<boolean>;
  clearPendingVerification: () => void;
  loginAs: (role: UserRole, userId?: string) => void;
  resetToAdminProfile: () => void;
  logout: () => Promise<void>;
  availableUsers: UserSession[];

  // Granular RBAC flags
  isAdmin: boolean;
  isTeacher: boolean;
  isReadOnlyRole: boolean;
  canDeleteGlobal: boolean;
  canManageAcademics: boolean;
  canManageUsers: boolean;
  canRecordAttendance: boolean;
  canRecordGrades: boolean;
  canRecordObservations: boolean;
  canApproveJustifications: boolean;
  canViewAuditLogs: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    supabaseUser,
    pendingVerificationEmail,
    authVersion,
    isAuthReady,
    isEmailVerified,
    isBootstrappedAdmin,
    authError,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    reloadCurrentUser,
    clearPendingVerification,
    signOutUser,
  } = useSupabaseAuth();
  const {
    institution,
    teachers,
    guardians,
    students,
    isLoading: isDbLoading,
    setActiveTeacherId,
  } = useSchoolDatabase();

  const [simulationUserId, setSimulationUserId] = useState<string | null>(null);
  const [isAdminTableMatch, setIsAdminTableMatch] = useState<boolean>(false);
  const [profileRowExists, setProfileRowExists] = useState<boolean>(false);
  const [profileRole, setProfileRole] = useState<UserRole | null>(null);
  const [profileDisplayName, setProfileDisplayName] = useState<string | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState<boolean>(false);

  // Query public.users (id, email, display_name, role) and public.admins on active session
  useEffect(() => {
    if (!supabaseUser?.id) {
      setIsAdminTableMatch(false);
      setProfileRowExists(false);
      setProfileRole(null);
      setProfileDisplayName(null);
      setIsProfileLoading(false);
      return;
    }

    let cancelled = false;
    setIsProfileLoading(true);

    const loadRoleInfo = async () => {
      try {
        const [adminRes, userRes] = await Promise.all([
          supabase.from("admins").select("user_id").eq("user_id", supabaseUser.id).maybeSingle(),
          supabase
            .from("users")
            .select("id, email, display_name, role")
            .eq("id", supabaseUser.id)
            .maybeSingle(),
        ]);

        if (cancelled) return;
        setIsAdminTableMatch(Boolean(adminRes.data?.user_id));

        if (userRes.data) {
          setProfileRowExists(true);
          setProfileRole(normalizeToUserRole(userRes.data.role));
          setProfileDisplayName(
            typeof userRes.data.display_name === "string" && userRes.data.display_name.trim()
              ? userRes.data.display_name.trim()
              : null
          );
        } else {
          setProfileRowExists(false);
          // Fallback to user_metadata.role if trigger hasn't populated public.users yet
          const metaRole = supabaseUser.user_metadata?.role;
          setProfileRole(metaRole ? normalizeToUserRole(metaRole) : null);
          const metaDisplay =
            (supabaseUser.user_metadata?.display_name as string) ||
            (supabaseUser.user_metadata?.full_name as string) ||
            (supabaseUser.user_metadata?.name as string) ||
            null;
          setProfileDisplayName(metaDisplay ? metaDisplay.trim() : null);
        }
      } catch (err) {
        console.warn("Role lookup notice:", err);
      } finally {
        if (!cancelled) setIsProfileLoading(false);
      }
    };

    loadRoleInfo();
    return () => {
      cancelled = true;
    };
  }, [supabaseUser?.id, supabaseUser?.user_metadata, authVersion]);

  const availableUsers: UserSession[] = useMemo(() => {
    const adminUser: UserSession = {
      id: "usr-admin",
      email: institution.email || defaultAdminUser.email,
      name:
        profileDisplayName ||
        (institution.principalName
          ? `${institution.principalName} (Director/Admin)`
          : "Administrador del Sistema"),
      role: "admin",
      avatar: "",
    };

    const teacherUsers: UserSession[] = teachers
      .filter((t) => t.status === "Activo")
      .map((t) => ({
        id: `usr-t-${t.id}`,
        email: t.email || `docente.${t.code.toLowerCase()}@institucion.edu`,
        name: `${t.firstName} ${t.lastName} (Docente)`,
        role: "teacher" as UserRole,
        relatedEntityId: t.id,
        avatar: t.photo || "",
      }));

    const guardianUsers: UserSession[] = guardians
      .filter((g) => g.status === "Activo")
      .map((g) => ({
        id: `usr-g-${g.id}`,
        email: g.email || `apoderado.${g.dni}@institucion.edu`,
        name: `${g.firstName} ${g.lastName} (Apoderado)`,
        role: "guardian" as UserRole,
        relatedEntityId: g.id,
        avatar: "",
      }));

    const studentUsers: UserSession[] = students
      .filter((s) => s.status === "Activo")
      .map((s) => ({
        id: `usr-s-${s.id}`,
        email: s.email || `${s.studentCode.toLowerCase()}@alumnos.edu`,
        name: `${s.firstName} ${s.lastName} (Estudiante)`,
        role: "student" as UserRole,
        relatedEntityId: s.id,
        avatar: s.photo || "",
      }));

    return [adminUser, ...teacherUsers, ...guardianUsers, ...studentUsers];
  }, [institution, profileDisplayName, teachers, guardians, students]);

  const authorizationCheck = useMemo(() => {
    if (!supabaseUser) {
      return { authorized: false, reason: null as string | null, detectedRole: "admin" as UserRole };
    }
    const clean = (supabaseUser.email || "").toLowerCase().trim();

    if (
      isBootstrappedAdmin ||
      isAdminTableMatch ||
      profileRole === "admin" ||
      clean === BOOTSTRAPPED_ADMIN_EMAIL ||
      clean === defaultAdminUser.email.toLowerCase().trim() ||
      (institution.email && clean === institution.email.toLowerCase().trim())
    ) {
      return { authorized: true, reason: null, detectedRole: "admin" as UserRole };
    }

    // Check if explicitly assigned a role in public.users (docente, estudiante, apoderado)
    if (profileRole) {
      if (profileRole === "teacher") {
        const registeredTeacher = teachers.find((t) => (t.email || "").toLowerCase().trim() === clean);
        if (registeredTeacher && registeredTeacher.status === "Inactivo") {
          return {
            authorized: false,
            reason: "Cuenta docente inactiva. Comuníquese con la administración.",
            detectedRole: "teacher" as UserRole,
          };
        }
      }
      if (profileRole === "guardian") {
        const registeredGuardian = guardians.find((g) => (g.email || "").toLowerCase().trim() === clean);
        if (registeredGuardian && registeredGuardian.status === "Inactivo") {
          return {
            authorized: false,
            reason: "Cuenta de apoderado inactiva. Comuníquese con la institución.",
            detectedRole: "guardian" as UserRole,
          };
        }
      }
      if (profileRole === "student") {
        const registeredStudent = students.find((s) => (s.email || "").toLowerCase().trim() === clean);
        if (registeredStudent && registeredStudent.status !== "Activo") {
          return {
            authorized: false,
            reason: "Cuenta de estudiante inactiva. Comuníquese con la institución.",
            detectedRole: "student" as UserRole,
          };
        }
      }
      return { authorized: true, reason: null, detectedRole: profileRole };
    }

    const registeredTeacher = teachers.find((t) => (t.email || "").toLowerCase().trim() === clean);
    if (registeredTeacher) {
      if (registeredTeacher.status === "Inactivo") {
        return {
          authorized: false,
          reason: "Cuenta docente inactiva. Comuníquese con la administración.",
          detectedRole: "teacher" as UserRole,
        };
      }
      return { authorized: true, reason: null, detectedRole: "teacher" as UserRole };
    }

    const registeredGuardian = guardians.find((g) => (g.email || "").toLowerCase().trim() === clean);
    if (registeredGuardian) {
      if (registeredGuardian.status === "Inactivo") {
        return {
          authorized: false,
          reason: "Cuenta de apoderado inactiva. Comuníquese con la institución.",
          detectedRole: "guardian" as UserRole,
        };
      }
      return { authorized: true, reason: null, detectedRole: "guardian" as UserRole };
    }

    const registeredStudent = students.find((s) => (s.email || "").toLowerCase().trim() === clean);
    if (registeredStudent) {
      if (registeredStudent.status !== "Activo") {
        return {
          authorized: false,
          reason: "Cuenta de estudiante inactiva. Comuníquese con la institución.",
          detectedRole: "student" as UserRole,
        };
      }
      return { authorized: true, reason: null, detectedRole: "student" as UserRole };
    }

    if (isDbLoading || isProfileLoading) {
      return { authorized: false, reason: null, detectedRole: "admin" as UserRole };
    }

    // Fresh empty Supabase database bootstrap: allow initial authenticated user as admin
    if (teachers.length === 0 && guardians.length === 0 && students.length === 0) {
      return { authorized: true, reason: null, detectedRole: "admin" as UserRole };
    }

    return {
      authorized: false,
      reason: `El correo ${clean} no figura en el padrón institucional. Solicite su registro a la administración o inicie sesión con otra cuenta.`,
      detectedRole: "student" as UserRole,
    };
  }, [
    supabaseUser,
    authVersion,
    isBootstrappedAdmin,
    isAdminTableMatch,
    profileRole,
    institution.email,
    teachers,
    guardians,
    students,
    isDbLoading,
    isProfileLoading,
  ]);

  // Only create a public.users row if it does not exist yet (never overwrite an existing DB role)
  useEffect(() => {
    if (
      !supabaseUser ||
      !isEmailVerified ||
      !authorizationCheck.authorized ||
      isProfileLoading ||
      profileRowExists
    ) {
      return;
    }

    const ensureProfileRow = async () => {
      try {
        const resolvedDisplayName = clampStr(
          (supabaseUser.user_metadata?.display_name as string) ||
            (supabaseUser.user_metadata?.full_name as string) ||
            (supabaseUser.user_metadata?.name as string) ||
            (supabaseUser.email ? supabaseUser.email.split("@")[0] : "Usuario"),
          160
        );
        const erpRoleVal = normalizeToErpRole(authorizationCheck.detectedRole);
        const { error } = await supabase.from("users").insert({
          id: supabaseUser.id,
          email: clampStr((supabaseUser.email || "").toLowerCase(), 160),
          display_name: resolvedDisplayName,
          role: erpRoleVal,
        });
        if (!error) {
          setProfileRowExists(true);
          setProfileRole(normalizeToUserRole(erpRoleVal));
          setProfileDisplayName(resolvedDisplayName);
        }
      } catch (err) {
        console.warn("User profile sync notice:", err);
      }
    };

    ensureProfileRow();
  }, [
    supabaseUser,
    isEmailVerified,
    authorizationCheck.authorized,
    authorizationCheck.detectedRole,
    isProfileLoading,
    profileRowExists,
  ]);

  const currentUser: UserSession = useMemo(() => {
    if (!supabaseUser) {
      return defaultAdminUser;
    }

    if (simulationUserId) {
      const simulated = availableUsers.find((u) => u.id === simulationUserId);
      if (simulated) return simulated;
    }

    const authEmail = (supabaseUser.email || "").toLowerCase().trim();
    const resolvedRole = authorizationCheck.detectedRole;
    const metaName =
      profileDisplayName ||
      (supabaseUser.user_metadata?.display_name as string) ||
      (supabaseUser.user_metadata?.full_name as string) ||
      (supabaseUser.user_metadata?.name as string);

    if (resolvedRole === "teacher") {
      const matchingTeacher = teachers.find((t) => (t.email || "").toLowerCase().trim() === authEmail);
      return {
        id: supabaseUser.id,
        email: matchingTeacher?.email || authEmail,
        name:
          profileDisplayName ||
          (matchingTeacher ? `${matchingTeacher.firstName} ${matchingTeacher.lastName}` : metaName || "Docente"),
        role: "teacher",
        relatedEntityId: matchingTeacher?.id,
        avatar: matchingTeacher?.photo || "",
      };
    }

    if (resolvedRole === "guardian") {
      const matchingGuardian = guardians.find((g) => (g.email || "").toLowerCase().trim() === authEmail);
      return {
        id: supabaseUser.id,
        email: matchingGuardian?.email || authEmail,
        name:
          profileDisplayName ||
          (matchingGuardian
            ? `${matchingGuardian.firstName} ${matchingGuardian.lastName}`
            : metaName || "Apoderado"),
        role: "guardian",
        relatedEntityId: matchingGuardian?.id,
        avatar: "",
      };
    }

    if (resolvedRole === "student") {
      const matchingStudent = students.find((s) => (s.email || "").toLowerCase().trim() === authEmail);
      return {
        id: supabaseUser.id,
        email: matchingStudent?.email || authEmail,
        name:
          profileDisplayName ||
          (matchingStudent
            ? `${matchingStudent.firstName} ${matchingStudent.lastName}`
            : metaName || "Estudiante"),
        role: "student",
        relatedEntityId: matchingStudent?.id,
        avatar: matchingStudent?.photo || "",
      };
    }

    return {
      id: supabaseUser.id || "usr-admin",
      email: supabaseUser.email || institution.email || defaultAdminUser.email,
      name:
        profileDisplayName ||
        (institution.principalName && institution.principalName !== "Director(a) General"
          ? institution.principalName
          : metaName || (supabaseUser.email ? supabaseUser.email.split("@")[0] : "Administrador")),
      role: "admin",
      avatar: "",
    };
  }, [
    supabaseUser,
    authorizationCheck.detectedRole,
    profileDisplayName,
    simulationUserId,
    availableUsers,
    institution,
    teachers,
    guardians,
    students,
  ]);

  useEffect(() => {
    if (currentUser.role === "teacher" && currentUser.relatedEntityId) {
      setActiveTeacherId(currentUser.relatedEntityId);
    } else {
      setActiveTeacherId(null);
    }
  }, [currentUser.role, currentUser.relatedEntityId, setActiveTeacherId]);

  const isRealAdmin = useMemo(() => {
    if (!supabaseUser || !isEmailVerified) return false;
    if (isBootstrappedAdmin || isAdminTableMatch || profileRole === "admin") return true;
    const email = (supabaseUser.email || "").toLowerCase().trim();
    if (
      email === BOOTSTRAPPED_ADMIN_EMAIL ||
      email === defaultAdminUser.email.toLowerCase().trim() ||
      (Boolean(institution.email) && email === institution.email.toLowerCase().trim())
    ) {
      return true;
    }
    return teachers.length === 0 && guardians.length === 0 && students.length === 0;
  }, [
    supabaseUser,
    authVersion,
    isEmailVerified,
    isBootstrappedAdmin,
    isAdminTableMatch,
    profileRole,
    institution.email,
    teachers.length,
    guardians.length,
    students.length,
  ]);

  const isSimulating = simulationUserId !== null;

  const resetToAdminProfile = useCallback(() => {
    setSimulationUserId(null);
  }, []);

  const loginAs = useCallback(
    (role: UserRole, userId?: string) => {
      if (!isRealAdmin) return;
      if (role === "admin" && (!userId || userId === "usr-admin")) {
        setSimulationUserId(null);
        return;
      }
      let target = availableUsers.find((u) => u.id === userId);
      if (!target) {
        target = availableUsers.find((u) => u.role === role) || availableUsers[0];
      }
      if (target) {
        setSimulationUserId(target.id);
      }
    },
    [isRealAdmin, availableUsers]
  );

  const logout = useCallback(async () => {
    setSimulationUserId(null);
    try {
      await signOutUser();
    } catch (e) {
      console.warn("Sign out error", e);
    }
  }, [signOutUser]);

  const isAuthLoading =
    !isAuthReady ||
    (Boolean(supabaseUser) && isProfileLoading) ||
    (Boolean(supabaseUser) && !isRealAdmin && !profileRole && isDbLoading);
  const isAuthenticated = Boolean(supabaseUser) && authorizationCheck.authorized;
  const needsEmailVerification = Boolean(pendingVerificationEmail) && !supabaseUser;

  const isAdmin = currentUser.role === "admin";
  const isTeacher = currentUser.role === "teacher";
  const isReadOnlyRole = currentUser.role === "student" || currentUser.role === "guardian";
  const canDeleteGlobal = isAdmin;
  const canManageUsers = isAdmin;
  const canManageAcademics = isAdmin;
  const canRecordAttendance = isAdmin || isTeacher;
  const canRecordGrades = isAdmin || isTeacher;
  const canRecordObservations = isAdmin || isTeacher;
  const canApproveJustifications = isAdmin;
  const canViewAuditLogs = isAdmin;
  const erpRole = normalizeToErpRole(currentUser.role);
  const displayName = currentUser.name;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        erpRole,
        displayName,
        isAuthenticated,
        isAuthLoading,
        authError,
        authUser: supabaseUser,
        pendingVerificationEmail,
        isAuthorizedAccount: authorizationCheck.authorized,
        needsEmailVerification,
        unauthorizedReason: authorizationCheck.reason,
        isRealAdmin,
        isSimulating,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resendVerificationEmail,
        reloadCurrentUser,
        clearPendingVerification,
        loginAs,
        resetToAdminProfile,
        logout,
        availableUsers,
        isAdmin,
        isTeacher,
        isReadOnlyRole,
        canDeleteGlobal,
        canManageAcademics,
        canManageUsers,
        canRecordAttendance,
        canRecordGrades,
        canRecordObservations,
        canApproveJustifications,
        canViewAuditLogs,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
