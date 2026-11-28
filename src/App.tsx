import React, { useState, useEffect } from "react";
import { ToastProvider } from "./context/ToastContext";
import { SupabaseAuthProvider } from "./context/SupabaseAuthContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SchoolDatabaseProvider } from "./lib/db";
import { ErpProvider } from "./context/ErpContext";
import { Sidebar, NavTab } from "./components/common/Sidebar";
import { Header } from "./components/common/Header";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { LoginView } from "./features/auth/LoginView";
import { School, RefreshCw } from "lucide-react";
import { UserRole } from "./types";

// Feature Views
import { DashboardView } from "./features/dashboard/DashboardView";
import { StudentsView } from "./features/students/StudentsView";
import { GuardiansView } from "./features/guardians/GuardiansView";
import { TeachersView } from "./features/teachers/TeachersView";
import { GradesSectionsCoursesView } from "./features/academics/GradesSectionsCoursesView";
import { EnrollmentView } from "./features/enrollment/EnrollmentView";
import { AttendanceView } from "./features/attendance/AttendanceView";
import { JustificationsView } from "./features/justifications/JustificationsView";
import { GradesView } from "./features/grades/GradesView";
import { SchedulesView } from "./features/schedules/SchedulesView";
import { ObservationsView } from "./features/observations/ObservationsView";
import { AnnouncementsView } from "./features/announcements/AnnouncementsView";
import { ReportsView } from "./features/reports/ReportsView";
import { AuditView } from "./features/audit/AuditView";
import { SettingsView } from "./features/settings/SettingsView";
import { UsersManagementView } from "./features/users/UsersManagementView";

// ERP Views
import { TreasuryView } from "./features/treasury/TreasuryView";
import { AdmissionsView } from "./features/admissions/AdmissionsView";
import { HumanResourcesView } from "./features/hr/HumanResourcesView";
import { LogisticsView } from "./features/logistics/LogisticsView";
import { WellnessView } from "./features/wellness/WellnessView";
import { SiagieExportView } from "./features/siagie/SiagieExportView";
import { GuardianPortalView } from "./features/guardian_portal/GuardianPortalView";

const TAB_ALLOWED_ROLES: Record<NavTab, UserRole[]> = {
  // Admin + Docente
  dashboard: ["admin", "teacher"],
  academics: ["admin", "teacher"],
  observations: ["admin", "teacher"],

  // Portal Académico (Estudiante / Apoderado + Admin)
  guardian_portal: ["admin", "guardian", "student"],
  announcements: ["admin", "guardian", "student"],

  // Shared Academic Views (Read-only for Estudiante / Apoderado)
  attendance: ["admin", "teacher", "guardian", "student"],
  grades: ["admin", "teacher", "guardian", "student"],
  schedules: ["admin", "teacher", "guardian", "student"],

  // Admin-only ERP & Institutional Modules
  treasury: ["admin"],
  admissions: ["admin"],
  hr: ["admin"],
  logistics: ["admin"],
  wellness: ["admin"],
  siagie: ["admin"],
  users: ["admin"],
  students: ["admin"],
  guardians: ["admin"],
  teachers: ["admin"],
  enrollment: ["admin"],
  justifications: ["admin"],
  reports: ["admin"],
  audit: ["admin"],
  settings: ["admin"],
};

const getDefaultTabForRole = (role: UserRole): NavTab => {
  if (role === "guardian" || role === "student") {
    return "guardian_portal";
  }
  return "dashboard";
};

const MainAppLayout: React.FC = () => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>(() => getDefaultTabForRole(currentUser.role));
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

  useEffect(() => {
    const allowed = TAB_ALLOWED_ROLES[activeTab] || ["admin"];
    if (!allowed.includes(currentUser.role)) {
      setActiveTab(getDefaultTabForRole(currentUser.role));
    }
  }, [activeTab, currentUser.role]);

  const handleNavigate = (tab: NavTab) => {
    const allowed = TAB_ALLOWED_ROLES[tab] || ["admin"];
    if (!allowed.includes(currentUser.role)) return;
    setActiveTab(tab);
    setIsMobileSidebarOpen(false);
  };

  const canAccess = (tab: NavTab) => (TAB_ALLOWED_ROLES[tab] || ["admin"]).includes(currentUser.role);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans">
      <Header
        onToggleSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
        onOpenSettings={canAccess("settings") ? () => handleNavigate("settings") : undefined}
        onNavigate={handleNavigate}
        searchTerm={globalSearch}
        onSearchChange={setGlobalSearch}
      />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={handleNavigate}
          isOpen={isMobileSidebarOpen}
          onClose={() => setIsMobileSidebarOpen(false)}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-100/90">
          <div className="max-w-7xl mx-auto space-y-6">
            <ErrorBoundary key={activeTab} sectionName="este módulo">
              {activeTab === "dashboard" && canAccess("dashboard") && <DashboardView onNavigate={handleNavigate} />}
              {activeTab === "guardian_portal" && canAccess("guardian_portal") && <GuardianPortalView />}

              {/* ERP Modules */}
              {activeTab === "treasury" && canAccess("treasury") && <TreasuryView />}
              {activeTab === "admissions" && canAccess("admissions") && <AdmissionsView />}
              {activeTab === "hr" && canAccess("hr") && <HumanResourcesView />}
              {activeTab === "logistics" && canAccess("logistics") && <LogisticsView />}
              {activeTab === "wellness" && canAccess("wellness") && <WellnessView />}
              {activeTab === "siagie" && canAccess("siagie") && <SiagieExportView />}
              {activeTab === "users" && canAccess("users") && <UsersManagementView />}

              {/* Core Academic Modules */}
              {activeTab === "students" && canAccess("students") && <StudentsView />}
              {activeTab === "guardians" && canAccess("guardians") && <GuardiansView />}
              {activeTab === "teachers" && canAccess("teachers") && <TeachersView />}
              {activeTab === "academics" && canAccess("academics") && <GradesSectionsCoursesView />}
              {activeTab === "enrollment" && canAccess("enrollment") && <EnrollmentView />}
              {activeTab === "attendance" && canAccess("attendance") && <AttendanceView />}
              {activeTab === "justifications" && canAccess("justifications") && <JustificationsView />}
              {activeTab === "grades" && canAccess("grades") && <GradesView />}
              {activeTab === "schedules" && canAccess("schedules") && <SchedulesView />}
              {activeTab === "observations" && canAccess("observations") && <ObservationsView />}
              {activeTab === "announcements" && canAccess("announcements") && <AnnouncementsView />}
              {activeTab === "reports" && canAccess("reports") && <ReportsView />}
              {activeTab === "audit" && canAccess("audit") && <AuditView />}
              {activeTab === "settings" && canAccess("settings") && <SettingsView />}
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
};

const AppContent: React.FC = () => {
  const { isAuthenticated, isAuthLoading } = useAuth();

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center space-y-4 text-slate-100">
        <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-xl shadow-blue-600/30 animate-pulse">
          <School className="w-8 h-8" />
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-400 font-medium">
          <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
          <span>Cargando plataforma institucional...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginView />;
  }

  return <MainAppLayout />;
};

export default function App() {
  return (
    <ErrorBoundary sectionName="la aplicación">
      <ToastProvider>
        <SupabaseAuthProvider>
          <SchoolDatabaseProvider>
            <AuthProvider>
              <ErpProvider>
                <AppContent />
              </ErpProvider>
            </AuthProvider>
          </SchoolDatabaseProvider>
        </SupabaseAuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
