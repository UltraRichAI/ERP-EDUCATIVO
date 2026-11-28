import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { supabase } from "../../lib/supabase";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MailCheck,
  RefreshCw,
  Settings,
  TrendingUp,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import loginBgImage from "../../assets/images/eduerp_login_bg_1795890526504.jpg";

const REMEMBERED_EMAIL_KEY = "eduerp_remembered_email";

const EduErpEmblem: React.FC<{ variant: "hero" | "card" }> = ({ variant }) => {
  const isHero = variant === "hero";
  const capFill = isHero ? "#FFFFFF" : "#0C2559";
  const capShadowFill = isHero ? "#E8F2FF" : "#071A42";
  const tasselFill = isHero ? "#38BDF8" : "#0B74FF";
  const uid = isHero ? "hero" : "card";

  return (
    <svg
      viewBox="0 0 180 126"
      className={
        isHero
          ? "w-[138px] sm:w-[156px] xl:w-[172px] h-auto drop-shadow-[0_10px_24px_rgba(4,24,68,0.45)]"
          : "w-[106px] sm:w-[114px] h-auto"
      }
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`bookTop-${uid}`} x1="16" y1="66" x2="164" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1DB7FF" />
          <stop offset="50%" stopColor="#007BFF" />
          <stop offset="100%" stopColor="#005CE6" />
        </linearGradient>
        <linearGradient id={`bookBottom-${uid}`} x1="10" y1="84" x2="170" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#32C4FF" />
          <stop offset="50%" stopColor="#0884FF" />
          <stop offset="100%" stopColor="#0060F0" />
        </linearGradient>
      </defs>

      {/* Mortarboard top diamond */}
      <path d="M90 8L26 36.5L90 64L154 36.5L90 8Z" fill={capFill} />

      {/* Mortarboard lower skull band */}
      <path
        d="M52 51.5V66.5C52 72.5 69 78.5 90 78.5C111 78.5 128 72.5 128 66.5V51.5L90 67.8L52 51.5Z"
        fill={capShadowFill}
      />

      {/* Tassel cord & teardrop */}
      <path
        d="M140.5 41.5V63"
        stroke={capFill}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="140.5" cy="64" r="3.4" fill={capFill} />
      <path
        d="M140.5 65.5C137 72 134.8 78.2 135.8 82.4C136.6 85.2 138.4 86.8 140.5 86.8C142.6 86.8 144.4 85.2 145.2 82.4C146.2 78.2 144 72 140.5 65.5Z"
        fill={tasselFill}
        stroke={capFill}
        strokeWidth="1.6"
      />

      {/* Upper open-book sweeping pages */}
      <path
        d="M27 72C49 72 72 80.5 87.5 96.5C71 89.2 48.5 85.5 27 87.2V72Z"
        fill={`url(#bookTop-${uid})`}
      />
      <path
        d="M153 72C131 72 108 80.5 92.5 96.5C109 89.2 131.5 85.5 153 87.2V72Z"
        fill={`url(#bookTop-${uid})`}
      />

      {/* Lower open-book sweeping pages */}
      <path
        d="M14 91.5C43 89 71 97.5 88 116.5C69 107.2 42 103.5 14 106.5V91.5Z"
        fill={`url(#bookBottom-${uid})`}
      />
      <path
        d="M166 91.5C137 89 109 97.5 92 116.5C111 107.2 138 103.5 166 106.5V91.5Z"
        fill={`url(#bookBottom-${uid})`}
      />
    </svg>
  );
};

const InstitutionTempleIcon: React.FC = () => (
  <svg
    viewBox="0 0 36 36"
    className="w-8 h-8 shrink-0 text-[#0B2D7A]"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path d="M18 4L4 12.2H32L18 4Z" fill="currentColor" />
    <circle cx="18" cy="9.4" r="1.4" fill="#FFFFFF" />
    <rect x="6" y="13.8" width="24" height="2" rx="0.8" fill="currentColor" />
    <rect x="8.2" y="17.2" width="3.2" height="10.2" rx="0.6" fill="currentColor" />
    <rect x="14.1" y="17.2" width="3.2" height="10.2" rx="0.6" fill="currentColor" />
    <rect x="19.9" y="17.2" width="3.2" height="10.2" rx="0.6" fill="currentColor" />
    <rect x="25.8" y="17.2" width="3.2" height="10.2" rx="0.6" fill="currentColor" />
    <rect x="5" y="28.6" width="26" height="2.4" rx="0.8" fill="currentColor" />
    <rect x="3.5" y="31.8" width="29" height="2.2" rx="0.8" fill="currentColor" />
  </svg>
);

const EduErpCampusBackdrop: React.FC = () => (
  <div
    className="fixed inset-0 overflow-hidden pointer-events-none select-none bg-[#041B4D]"
    aria-hidden="true"
  >
    <img
      src={loginBgImage}
      alt=""
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover object-left"
    />
    {/* Subtle mobile-only scrim so the centered card stays crisp on narrow viewports */}
    <div className="absolute inset-0 bg-[#051B48]/45 backdrop-blur-[2px] lg:hidden" />
  </div>
);

export const LoginView: React.FC = () => {
  const {
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    reloadCurrentUser,
    clearPendingVerification,
    logout,
    isAuthLoading,
    authUser,
    pendingVerificationEmail,
    needsEmailVerification,
    unauthorizedReason,
    authError,
  } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [rememberSession, setRememberSession] = useState<boolean>(true);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBERED_EMAIL_KEY);
      if (saved) {
        setEmail(saved);
        setRememberSession(true);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const displayError =
    localError || (!needsEmailVerification ? unauthorizedReason : null) || authError;

  const switchMode = (next: "login" | "register" | "forgot") => {
    setMode(next);
    setLocalError(null);
    setInfoMessage(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setLocalError(null);
    setInfoMessage(null);

    try {
      if (mode === "forgot") {
        const cleanEmail = email.trim();
        if (!cleanEmail) {
          throw new Error("Ingrese su correo electrónico para recibir el enlace de recuperación.");
        }
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: window.location.origin,
        });
        if (error) {
          throw new Error(error.message || "No se pudo enviar el correo de recuperación.");
        }
        setInfoMessage(
          `Enviamos un enlace de recuperación a ${cleanEmail}. Revise su bandeja de entrada o carpeta de spam.`
        );
        showToast(
          "success",
          "Enlace enviado",
          "Revise su correo electrónico para restablecer su contraseña."
        );
      } else if (mode === "login") {
        try {
          if (rememberSession && email.trim()) {
            window.localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
          } else {
            window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
          }
        } catch {
          // Ignore storage errors
        }

        await signInWithEmail(email, password);
        showToast("success", "Sesión iniciada", "Cargando entorno académico EduERP...");
      } else {
        const result = await registerWithEmail(fullName, email, password);
        if (result.needsEmailConfirmation) {
          setInfoMessage(
            "Cuenta creada correctamente. Revise su correo electrónico para confirmar su dirección y luego inicie sesión."
          );
          showToast(
            "success",
            "Usuario registrado",
            "Se envió un enlace de confirmación a su correo electrónico."
          );
        } else {
          showToast("success", "Cuenta creada", "Ingresando al sistema académico...");
        }
      }
    } catch (err: any) {
      const msg = err?.message || "No se pudo completar la operación.";
      setLocalError(msg);
      showToast("error", "Error de acceso", msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setLocalError(null);
    setInfoMessage(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      const msg = err?.message || "No se pudo iniciar sesión institucional.";
      setLocalError(msg);
      showToast("error", "Error de acceso", msg);
      setGoogleLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    setLoading(true);
    setLocalError(null);
    try {
      const verified = await reloadCurrentUser();
      if (verified) {
        showToast("success", "Correo verificado", "Ingresando al sistema académico...");
      } else {
        clearPendingVerification();
        setMode("login");
        setInfoMessage("Si ya confirmó su correo, ingrese su contraseña para iniciar sesión.");
      }
    } catch (err: any) {
      setLocalError(err?.message || "No se pudo comprobar el estado de verificación.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setLoading(true);
    setLocalError(null);
    try {
      await resendVerificationEmail(pendingVerificationEmail || email);
      setInfoMessage(
        "Se reenvió el correo de verificación. Revise su bandeja de entrada o carpeta de spam."
      );
      showToast("info", "Correo reenviado", "Verifique su bandeja de entrada.");
    } catch (err: any) {
      setLocalError(err?.message || "No se pudo reenviar el correo de verificación.");
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    setLoading(true);
    setLocalError(null);
    setInfoMessage(null);
    try {
      clearPendingVerification();
      await logout();
      setMode("login");
    } finally {
      setLoading(false);
    }
  };

  const isBusy = loading || googleLoading || isAuthLoading;

  const featureHighlights = [
    {
      icon: Users,
      line1: "Gestión de",
      line2: "Estudiantes",
    },
    {
      icon: CalendarDays,
      line1: "Control de",
      line2: "Asistencias",
    },
    {
      icon: TrendingUp,
      line1: "Reportes",
      line2: "Académicos",
    },
    {
      icon: Settings,
      line1: "Administración",
      line2: "Integral",
    },
  ];

  const cardHeading = needsEmailVerification
    ? "Verificar Correo"
    : mode === "register"
      ? "Crear Cuenta"
      : mode === "forgot"
        ? "Recuperar Acceso"
        : "Bienvenido";

  const cardSubheading = needsEmailVerification
    ? "Confirma tu correo electrónico para ingresar"
    : mode === "register"
      ? "Registra tu cuenta en la plataforma educativa"
      : mode === "forgot"
        ? "Te enviaremos un enlace de restablecimiento"
        : "Inicia sesión en tu cuenta";

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden flex items-center">
      <EduErpCampusBackdrop />

      {/* Compact Glowing 4-Module Bar centered directly under "Gestionando el futuro de nuestra educación" */}
      <aside
        aria-label="Módulos principales de EduERP"
        className="hidden lg:block fixed left-[max(24.5vw,43.55vh)] -translate-x-1/2 top-[min(calc(100vh_-_92px),calc(50vh_+_0.29_*_max(100vh,56.25vw)))] z-10 w-[435px] xl:w-[470px] rounded-[16px] bg-[#062052]/80 backdrop-blur-md border border-[#38BDF8]/65 shadow-[0_0_22px_rgba(14,165,233,0.42),inset_0_1px_0_rgba(186,230,253,0.38)] overflow-hidden"
      >
        <div className="grid grid-cols-4 divide-x divide-white/25 py-2.5">
          {featureHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.line1}
                className="px-2 flex flex-col items-center justify-center gap-1 text-white"
              >
                <Icon className="w-[18px] h-[18px] xl:w-5 xl:h-5 text-white stroke-[2] drop-shadow-[0_0_8px_rgba(56,189,248,0.65)]" />
                <span className="text-[10.5px] xl:text-[11px] font-medium leading-[1.2] text-white/95 text-center tracking-[-0.01em]">
                  {item.line1}
                  <br />
                  {item.line2}
                </span>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Right-aligned Login Container leaving the left EduERP artwork unobstructed */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-14 py-8 flex items-center justify-center lg:justify-end min-h-screen">
        {/* RIGHT FLOATING LOGIN CARD */}
        <main className="w-full flex justify-center lg:justify-end">
          <section
            aria-label="Acceso a EduERP"
            className="relative w-full max-w-[424px] rounded-[34px] bg-gradient-to-br from-[#FFFFFF] via-[#F7FAFF] to-[#EBF3FF] px-7 sm:px-9 pt-8 pb-8 shadow-[0_26px_70px_rgba(3,34,104,0.38),0_0_0_1.5px_rgba(255,255,255,0.92),0_0_34px_rgba(0,122,255,0.24)] overflow-hidden"
          >
            {/* Subtle pearlescent diagonal light sheen overlays matching the mockup */}
            <div
              className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#60B2FF]/15 blur-2xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute top-0 left-0 right-0 h-44 bg-gradient-to-br from-white/80 via-white/20 to-transparent"
              aria-hidden="true"
            />

            <div className="relative z-10">
              {/* Top Card Emblem */}
              <div className="flex justify-center">
                <EduErpEmblem variant="card" />
              </div>

              {/* Card Title & Accent Bar */}
              <div className="mt-2 text-center">
                <h2 className="font-heading text-[32px] sm:text-[37px] font-bold text-[#0B2250] leading-[1.12] tracking-[-0.025em]">
                  {cardHeading}
                </h2>
                <p className="mt-1.5 text-[15px] font-medium text-[#1D3664]">
                  {cardSubheading}
                </p>
                <div className="mx-auto mt-3.5 w-14 h-[3px] rounded-full bg-[#0A74FF]" />
              </div>

              {/* Info Banner */}
              {infoMessage && (
                <div
                  role="status"
                  className="mt-5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5 leading-relaxed"
                >
                  <MailCheck className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{infoMessage}</span>
                </div>
              )}

              {/* Error Banner */}
              {displayError && (
                <div
                  id="auth-error-banner"
                  role="alert"
                  className="mt-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2.5 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{displayError}</span>
                </div>
              )}

              {/* Case 1: Pending email verification */}
              {needsEmailVerification ? (
                <div className="mt-6 space-y-3.5">
                  <div className="p-3.5 rounded-2xl bg-[#EEF4FC] border border-[#D4E2F6] text-xs text-[#1B3564] leading-relaxed text-center">
                    Enviamos un enlace de confirmación a{" "}
                    <span className="font-semibold text-[#0B2250]">
                      {pendingVerificationEmail || authUser?.email || email}
                    </span>
                    . Confirme su cuenta para continuar.
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckVerification}
                    disabled={isBusy}
                    className="w-full h-[50px] px-5 rounded-full bg-gradient-to-r from-[#0057E7] via-[#0073FF] to-[#008EFF] hover:from-[#004CD0] hover:via-[#0066EB] hover:to-[#007EF0] text-white font-semibold text-[15px] shadow-[0_10px_24px_rgba(0,115,255,0.4)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {loading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-5 h-5 stroke-[2.5]" />
                    )}
                    <span>Ya verifiqué mi correo</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={isBusy}
                    className="w-full h-[44px] px-4 rounded-full border border-[#BFD5F4] bg-[#F3F8FF] hover:bg-[#E7F1FF] text-[#0C234D] text-sm font-semibold transition-all cursor-pointer disabled:opacity-60"
                  >
                    Reenviar enlace de verificación
                  </button>

                  <div className="pt-1 text-center">
                    <button
                      type="button"
                      onClick={handleSwitchAccount}
                      disabled={isBusy}
                      className="text-sm font-medium text-[#0066EB] hover:text-[#004BB5] hover:underline cursor-pointer"
                    >
                      Usar otra cuenta
                    </button>
                  </div>
                </div>
              ) : authUser && unauthorizedReason ? (
                /* Case 2: Authenticated user not authorized in ERP directory */
                <div className="mt-6 space-y-4">
                  <div className="p-3.5 rounded-2xl bg-[#EEF4FC] border border-[#D4E2F6] text-xs text-[#1B3564] text-center">
                    Sesión detectada:{" "}
                    <span className="font-semibold text-[#0B2250]">{authUser.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSwitchAccount}
                    disabled={isBusy}
                    className="w-full h-[50px] px-5 rounded-full bg-gradient-to-r from-[#0057E7] via-[#0073FF] to-[#008EFF] hover:from-[#004CD0] hover:via-[#0066EB] hover:to-[#007EF0] text-white font-semibold text-[15px] shadow-[0_10px_24px_rgba(0,115,255,0.4)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Cambiar de cuenta</span>
                  </button>
                </div>
              ) : (
                /* Case 3: Login / Register / Forgot Password Form */
                <form onSubmit={handleFormSubmit} className="mt-6 space-y-3.5" noValidate>
                  {/* Full name input (only in register mode) */}
                  {mode === "register" && (
                    <div className="flex items-center h-[50px] rounded-[14px] bg-[#EDF3FC] border border-[#D4E2F5] focus-within:border-[#0A74FF] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0A74FF]/12 shadow-[inset_0_1px_2px_rgba(12,37,89,0.04)] overflow-hidden transition-all">
                      <div className="w-[50px] h-full flex items-center justify-center border-r border-[#D6E3F5] bg-[#F5F9FF] text-[#112A5C] shrink-0">
                        <UserPlus className="w-[18px] h-[18px]" />
                      </div>
                      <input
                        id="input-fullname"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Nombre completo"
                        autoComplete="name"
                        maxLength={120}
                        required
                        disabled={isBusy}
                        className="flex-1 h-full px-3.5 bg-transparent text-[14.5px] text-[#0C234D] placeholder:text-[#7386A6] focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Username / Email split-addon input */}
                  <div className="flex items-center h-[50px] rounded-[14px] bg-[#EDF3FC] border border-[#D4E2F5] focus-within:border-[#0A74FF] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0A74FF]/12 shadow-[inset_0_1px_2px_rgba(12,37,89,0.04)] overflow-hidden transition-all">
                    <div className="w-[50px] h-full flex items-center justify-center border-r border-[#D6E3F5] bg-[#F5F9FF] text-[#112A5C] shrink-0">
                      {mode === "forgot" ? (
                        <Mail className="w-[18px] h-[18px]" />
                      ) : (
                        <User className="w-[18px] h-[18px] fill-[#112A5C]" />
                      )}
                    </div>
                    <input
                      id="input-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Usuario o Correo Electrónico"
                      autoComplete="email"
                      maxLength={160}
                      required
                      disabled={isBusy}
                      className="flex-1 h-full px-3.5 bg-transparent text-[14.5px] text-[#0C234D] placeholder:text-[#7386A6] focus:outline-none"
                    />
                  </div>

                  {/* Password split-addon input */}
                  {mode !== "forgot" && (
                    <div className="flex items-center h-[50px] rounded-[14px] bg-[#EDF3FC] border border-[#D4E2F5] focus-within:border-[#0A74FF] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0A74FF]/12 shadow-[inset_0_1px_2px_rgba(12,37,89,0.04)] overflow-hidden transition-all">
                      <div className="w-[50px] h-full flex items-center justify-center border-r border-[#D6E3F5] bg-[#F5F9FF] text-[#112A5C] shrink-0">
                        <Lock className="w-[18px] h-[18px] fill-[#112A5C]/15" />
                      </div>
                      <input
                        id="input-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Contraseña"
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                        minLength={6}
                        maxLength={128}
                        required
                        disabled={isBusy}
                        className="flex-1 h-full px-3.5 bg-transparent text-[14.5px] text-[#0C234D] placeholder:text-[#7386A6] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                        className="px-3.5 h-full flex items-center justify-center text-[#354E78] hover:text-[#0B2250] transition-colors cursor-pointer"
                      >
                        {showPassword ? (
                          <Eye className="w-[18px] h-[18px]" />
                        ) : (
                          <EyeOff className="w-[18px] h-[18px]" />
                        )}
                      </button>
                    </div>
                  )}

                  {/* Remember Session & Forgot Password Row */}
                  {mode === "login" && (
                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[13px]">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[#16305E] font-medium">
                        <input
                          type="checkbox"
                          checked={rememberSession}
                          onChange={(e) => setRememberSession(e.target.checked)}
                          disabled={isBusy}
                          className="sr-only peer"
                        />
                        <span className="w-[18px] h-[18px] rounded-[5px] border border-[#BFD2EE] bg-white peer-checked:bg-[#0A6BFF] peer-checked:border-[#0A6BFF] flex items-center justify-center transition-colors shadow-xs">
                          {rememberSession && (
                            <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                          )}
                        </span>
                        <span>Recordar sesión</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => switchMode("forgot")}
                        disabled={isBusy}
                        className="font-medium text-[#0066EB] hover:text-[#004BB5] hover:underline transition-colors cursor-pointer"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>
                  )}

                  {/* Primary Pill CTA Button */}
                  <button
                    id="btn-primary-login"
                    type="submit"
                    disabled={isBusy}
                    className="w-full h-[52px] mt-1.5 px-6 rounded-full bg-gradient-to-r from-[#0058E8] via-[#0074FF] to-[#0090FF] hover:from-[#004CD0] hover:via-[#0066EB] hover:to-[#007EF0] active:scale-[0.99] text-white font-semibold text-[16.5px] shadow-[0_12px_26px_rgba(0,116,255,0.42),inset_0_1px_0_rgba(255,255,255,0.32)] flex items-center justify-center gap-2.5 transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>
                          {mode === "login"
                            ? "Ingresando..."
                            : mode === "register"
                              ? "Creando cuenta..."
                              : "Enviando enlace..."}
                        </span>
                      </>
                    ) : (
                      <>
                        {mode === "forgot" ? (
                          <Mail className="w-5 h-5" />
                        ) : (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-white text-[#0066EB]">
                            <LogIn className="w-4 h-4 stroke-[2.6]" />
                          </span>
                        )}
                        <span>
                          {mode === "login"
                            ? "Ingresar"
                            : mode === "register"
                              ? "Registrar cuenta"
                              : "Enviar enlace"}
                        </span>
                      </>
                    )}
                  </button>

                  {mode === "forgot" && (
                    <div className="pt-1 text-center">
                      <button
                        type="button"
                        onClick={() => switchMode("login")}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#0066EB] hover:text-[#004BB5] hover:underline cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Volver a iniciar sesión</span>
                      </button>
                    </div>
                  )}

                  {/* Divider "o continúa con" */}
                  {mode !== "forgot" && (
                    <>
                      <div className="relative flex items-center py-2">
                        <div className="flex-grow border-t border-[#CFDFF2]" />
                        <span className="shrink-0 px-3.5 text-[13px] font-medium text-[#354E78]">
                          o continúa con
                        </span>
                        <div className="flex-grow border-t border-[#CFDFF2]" />
                      </div>

                      {/* Institutional Secondary Pill Button */}
                      <button
                        id="btn-google-signin"
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={isBusy}
                        className="w-full min-h-[56px] px-5 py-2.5 rounded-full border border-[#BDD4F3] bg-[#F3F8FF]/95 hover:bg-[#E7F1FF] hover:border-[#8AB6F2] active:scale-[0.99] flex items-center justify-center gap-3.5 transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-[0_3px_10px_rgba(12,37,89,0.05)]"
                      >
                        {googleLoading || isAuthLoading ? (
                          <>
                            <RefreshCw className="w-5 h-5 text-[#0B2D7A] animate-spin" />
                            <span className="text-[14px] font-semibold text-[#0B2250]">
                              Conectando cuenta institucional...
                            </span>
                          </>
                        ) : (
                          <>
                            <InstitutionTempleIcon />
                            <div className="text-left leading-tight">
                              <p className="text-[14.5px] font-bold text-[#0B2250]">
                                Centro de Estudios
                              </p>
                              <p className="text-[12px] font-medium text-[#3B5580]">
                                Educación de Calidad
                              </p>
                            </div>
                          </>
                        )}
                      </button>

                      {/* Clean Register / Sign-In Mode Toggle */}
                      <div className="pt-1.5 text-center text-[13px] text-[#4C648C]">
                        {mode === "login" ? (
                          <>
                            ¿Aún no tienes cuenta?{" "}
                            <button
                              id="btn-toggle-auth-mode"
                              type="button"
                              onClick={() => switchMode("register")}
                              disabled={isBusy}
                              className="font-semibold text-[#0066EB] hover:text-[#004BB5] hover:underline cursor-pointer"
                            >
                              Registrar usuario
                            </button>
                          </>
                        ) : (
                          <>
                            ¿Ya tienes una cuenta?{" "}
                            <button
                              id="btn-toggle-auth-mode"
                              type="button"
                              onClick={() => switchMode("login")}
                              disabled={isBusy}
                              className="font-semibold text-[#0066EB] hover:text-[#004BB5] hover:underline cursor-pointer"
                            >
                              Iniciar sesión
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </form>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
