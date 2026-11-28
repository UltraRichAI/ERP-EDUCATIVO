import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MailCheck,
  RefreshCw,
  User,
  UserPlus,
} from "lucide-react";

const AcademicCrestIcon: React.FC = () => (
  <svg
    viewBox="0 0 64 64"
    className="w-11 h-11 text-white"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Mortarboard cap */}
    <path
      d="M32 10L8 20.5L32 31L56 20.5L32 10Z"
      fill="currentColor"
    />
    {/* Cap brim shadow / band */}
    <path
      d="M18 25.5V30.5C18 33.2 24.2 35.5 32 35.5C39.8 35.5 46 33.2 46 30.5V25.5L32 31.6L18 25.5Z"
      fill="currentColor"
      fillOpacity="0.92"
    />
    {/* Tassel cord and tip */}
    <path
      d="M50.5 23V35.5"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <circle cx="50.5" cy="36.8" r="2.2" fill="currentColor" />
    {/* Bold institutional U crest */}
    <path
      d="M21 36.5V44.2C21 50.6 25.9 55 32 55C38.1 55 43 50.6 43 44.2V36.5H36.6V44.1C36.6 47.1 34.6 49.1 32 49.1C29.4 49.1 27.4 47.1 27.4 44.1V36.5H21Z"
      fill="currentColor"
    />
  </svg>
);

const CampusDuskBackdrop: React.FC = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
    {/* Deep twilight sky base */}
    <div className="absolute inset-0 bg-gradient-to-b from-[#061838] via-[#0e2d61] to-[#08101c]" />

    {/* Atmospheric architectural dusk buildings (blurred for realistic depth of field) */}
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full blur-[7px] scale-[1.06] opacity-95"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="duskSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#071b40" />
          <stop offset="48%" stopColor="#143b72" />
          <stop offset="78%" stopColor="#1f4674" />
          <stop offset="100%" stopColor="#0a1220" />
        </linearGradient>
        <linearGradient id="buildingLeft" x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor="#050b16" />
          <stop offset="65%" stopColor="#0d1b30" />
          <stop offset="100%" stopColor="#162844" />
        </linearGradient>
        <linearGradient id="buildingRight" x1="1" y1="0" x2="0" y2="0.2">
          <stop offset="0%" stopColor="#040a14" />
          <stop offset="65%" stopColor="#0c192d" />
          <stop offset="100%" stopColor="#152640" />
        </linearGradient>
        <linearGradient id="warmGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd782" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#d98932" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="softGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5c97a" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#b9752c" stopOpacity="0.28" />
        </linearGradient>
        <radialGradient id="courtyardAmbient" cx="50%" cy="85%" r="55%">
          <stop offset="0%" stopColor="#283d5e" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#101c2e" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#050a12" stopOpacity="1" />
        </radialGradient>
        <radialGradient id="leftLobbyGlow" cx="18%" cy="76%" r="24%">
          <stop offset="0%" stopColor="#f5b654" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#f5b654" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rightLobbyGlow" cx="84%" cy="78%" r="22%">
          <stop offset="0%" stopColor="#e8a445" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#e8a445" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sky */}
      <rect width="1440" height="900" fill="url(#duskSky)" />

      {/* Courtyard paved ground */}
      <polygon points="0,715 1440,715 1440,900 0,900" fill="url(#courtyardAmbient)" />

      {/* Distant central academic wing */}
      <rect x="460" y="340" width="520" height="390" fill="#0d1d34" opacity="0.72" />
      <g opacity="0.34" fill="#e8be74">
        <rect x="515" y="420" width="54" height="36" rx="2" />
        <rect x="610" y="420" width="54" height="36" rx="2" />
        <rect x="775" y="420" width="54" height="36" rx="2" />
        <rect x="515" y="510" width="54" height="40" rx="2" />
        <rect x="695" y="510" width="60" height="40" rx="2" />
        <rect x="860" y="510" width="54" height="40" rx="2" />
        <rect x="565" y="610" width="90" height="62" rx="2" />
        <rect x="780" y="610" width="95" height="62" rx="2" />
      </g>

      {/* Left campus building perspective */}
      <polygon points="0,20 510,275 510,740 0,800" fill="url(#buildingLeft)" />
      {/* Left building structural columns & warm classroom windows */}
      <g>
        {/* Floor 4 */}
        <polygon points="45,140 165,192 165,270 45,232" fill="url(#softGlow)" />
        <polygon points="190,203 295,248 295,314 190,280" fill="url(#warmGlow)" opacity="0.72" />
        <polygon points="318,258 408,296 408,354 318,325" fill="#1b3457" opacity="0.75" />
        <polygon points="426,304 492,332 492,382 426,360" fill="url(#softGlow)" opacity="0.65" />

        {/* Floor 3 */}
        <polygon points="45,270 165,308 165,392 45,368" fill="url(#warmGlow)" opacity="0.6" />
        <polygon points="190,316 295,350 295,422 190,398" fill="#182e4d" opacity="0.82" />
        <polygon points="318,358 408,386 408,450 318,430" fill="url(#warmGlow)" opacity="0.82" />
        <polygon points="426,392 492,414 492,468 426,452" fill="#1b3150" opacity="0.8" />

        {/* Floor 2 */}
        <polygon points="45,408 165,432 165,522 45,512" fill="#172c48" opacity="0.75" />
        <polygon points="190,438 295,460 295,536 190,524" fill="url(#warmGlow)" opacity="0.85" />
        <polygon points="318,465 408,484 408,552 318,542" fill="url(#softGlow)" opacity="0.75" />
        <polygon points="426,488 492,502 492,562 426,554" fill="url(#warmGlow)" opacity="0.55" />

        {/* Ground Floor Lobby (bright warm architectural glow) */}
        <polygon points="35,556 172,566 172,732 35,748" fill="url(#warmGlow)" opacity="0.92" />
        <polygon points="194,568 302,576 302,718 194,730" fill="url(#warmGlow)" opacity="0.88" />
        <polygon points="322,578 412,584 412,706 322,716" fill="url(#softGlow)" opacity="0.85" />
        <polygon points="428,586 494,590 494,698 428,704" fill="#1c324f" opacity="0.85" />
      </g>

      {/* Right campus building perspective */}
      <polygon points="1440,10 935,275 935,740 1440,810" fill="url(#buildingRight)" />
      {/* Right building windows */}
      <g>
        {/* Floor 4 */}
        <polygon points="1395,130 1270,188 1270,268 1395,226" fill="#172d4c" opacity="0.78" />
        <polygon points="1245,200 1138,248 1138,316 1245,278" fill="url(#softGlow)" opacity="0.75" />
        <polygon points="1116,258 1025,298 1025,356 1116,326" fill="url(#warmGlow)" opacity="0.58" />
        <polygon points="1008,306 950,332 950,382 1008,362" fill="#19304f" opacity="0.8" />

        {/* Floor 3 */}
        <polygon points="1395,264 1270,306 1270,392 1395,366" fill="url(#warmGlow)" opacity="0.68" />
        <polygon points="1245,314 1138,350 1138,424 1245,400" fill="url(#warmGlow)" opacity="0.78" />
        <polygon points="1116,358 1025,388 1025,452 1116,432" fill="#162b46" opacity="0.85" />
        <polygon points="1008,394 950,414 950,468 1008,454" fill="url(#softGlow)" opacity="0.62" />

        {/* Floor 2 */}
        <polygon points="1395,406 1270,432 1270,524 1395,514" fill="url(#softGlow)" opacity="0.64" />
        <polygon points="1245,438 1138,460 1138,538 1245,526" fill="#142740" opacity="0.85" />
        <polygon points="1116,466 1025,484 1025,552 1116,542" fill="url(#warmGlow)" opacity="0.74" />
        <polygon points="1008,488 950,502 950,562 1008,554" fill="#182e4b" opacity="0.82" />

        {/* Ground Floor Lobby */}
        <polygon points="1405,558 1265,568 1265,736 1405,754" fill="url(#warmGlow)" opacity="0.78" />
        <polygon points="1242,570 1135,578 1135,720 1242,732" fill="url(#softGlow)" opacity="0.82" />
        <polygon points="1114,580 1025,586 1025,708 1114,718" fill="url(#warmGlow)" opacity="0.68" />
      </g>

      {/* Warm light spill onto courtyard */}
      <rect width="1440" height="900" fill="url(#leftLobbyGlow)" />
      <rect width="1440" height="900" fill="url(#rightLobbyGlow)" />

      {/* Subtle courtyard foliage silhouettes */}
      <ellipse cx="115" cy="795" rx="180" ry="62" fill="#050b13" opacity="0.85" />
      <ellipse cx="1310" cy="790" rx="195" ry="68" fill="#050b13" opacity="0.88" />
    </svg>

    {/* Measured contrast scrim so frosted glass and white text stay crisp */}
    <div className="absolute inset-0 bg-gradient-to-b from-[#041026]/30 via-[#061224]/25 to-[#040912]/72" />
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

  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const displayError = localError || (!needsEmailVerification ? unauthorizedReason : null) || authError;

  const handleToggleMode = () => {
    setMode((prev) => (prev === "login" ? "register" : "login"));
    setLocalError(null);
    setInfoMessage(null);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setLocalError(null);
    setInfoMessage(null);

    try {
      if (mode === "login") {
        await signInWithEmail(email, password);
        showToast("success", "Sesión iniciada", "Cargando entorno académico...");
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
      const msg = err?.message || "No se pudo iniciar sesión con Google.";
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
      setInfoMessage("Se reenvió el correo de verificación. Revise su bandeja de entrada o carpeta de spam.");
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

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center px-4 py-8 sm:px-6 text-white overflow-hidden">
      <CampusDuskBackdrop />

      <main className="relative z-10 w-full max-w-[392px] flex flex-col items-center">
        {/* Frosted Glass Authentication Card */}
        <section
          aria-label="Inicio de sesión del sistema académico"
          className="w-full rounded-[28px] bg-white/[0.11] backdrop-blur-2xl border border-white/25 px-7 sm:px-9 pt-8 pb-7 shadow-[0_24px_80px_rgba(2,8,23,0.65)]"
        >
          {/* Circular Institutional Emblem */}
          <div className="w-[78px] h-[78px] rounded-full bg-[#0b2b68] mx-auto flex items-center justify-center shadow-[0_10px_28px_rgba(4,18,52,0.6)] ring-1 ring-white/15">
            <AcademicCrestIcon />
          </div>

          {/* Headline */}
          <h1 className="mt-5 text-center font-heading text-[24px] sm:text-[26px] font-semibold leading-[1.24] tracking-[-0.015em] text-white text-balance">
            {needsEmailVerification ? (
              <>
                Verifique su Correo
                <br />
                Electrónico
              </>
            ) : mode === "login" ? (
              <>
                Bienvenido al Sistema
                <br />
                de Registro Académico
              </>
            ) : (
              <>
                Registrar Usuario en
                <br />
                Registro Académico
              </>
            )}
          </h1>

          {/* Info Banner */}
          {infoMessage && (
            <div
              role="status"
              className="mt-5 p-3 rounded-xl bg-emerald-500/20 border border-emerald-300/35 text-emerald-50 text-xs flex items-start gap-2.5 leading-relaxed"
            >
              <MailCheck className="w-4 h-4 shrink-0 text-emerald-300 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* Error Banner */}
          {displayError && (
            <div
              id="auth-error-banner"
              role="alert"
              className="mt-5 p-3 rounded-xl bg-rose-500/20 border border-rose-300/35 text-rose-100 text-xs flex items-start gap-2.5 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-300 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          {/* Case 1: Pending email verification after signup */}
          {needsEmailVerification ? (
            <div className="mt-6 space-y-3.5">
              <div className="p-3.5 rounded-xl bg-white/[0.12] border border-white/15 text-xs text-white/90 leading-relaxed text-center">
                Enviamos un enlace de confirmación a{" "}
                <span className="font-semibold text-white">
                  {pendingVerificationEmail || authUser?.email || email}
                </span>
                . Confirme su cuenta para continuar.
              </div>

              <button
                type="button"
                onClick={handleCheckVerification}
                disabled={isBusy}
                className="w-full h-[48px] px-4 rounded-xl bg-[#0a3073] hover:bg-[#0f3e92] active:bg-[#082459] text-white font-semibold text-[15px] shadow-[0_10px_24px_rgba(5,20,56,0.5)] flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-60"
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
                className="w-full h-[42px] px-4 rounded-xl bg-white/[0.12] hover:bg-white/[0.20] border border-white/20 text-white/95 text-sm font-medium transition-all duration-150 cursor-pointer disabled:opacity-60"
              >
                Reenviar enlace de verificación
              </button>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  disabled={isBusy}
                  className="text-sm font-medium text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  Usar otra cuenta
                </button>
              </div>
            </div>
          ) : authUser && unauthorizedReason ? (
            /* Case 2: Verified account but not registered in institutional directory */
            <div className="mt-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-white/[0.12] border border-white/15 text-xs text-white/85 text-center">
                Sesión detectada:{" "}
                <span className="font-semibold text-white">{authUser.email}</span>
              </div>
              <button
                type="button"
                onClick={handleSwitchAccount}
                disabled={isBusy}
                className="w-full h-[48px] px-4 rounded-xl bg-[#0a3073] hover:bg-[#0f3e92] text-white font-semibold text-[15px] shadow-[0_10px_24px_rgba(5,20,56,0.5)] flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-60"
              >
                <LogOut className="w-4 h-4" />
                <span>Cambiar de cuenta</span>
              </button>
            </div>
          ) : (
            /* Case 3: Standard Login / Register Form */
            <form onSubmit={handleEmailSubmit} className="mt-6 space-y-3.5" noValidate>
              {mode === "register" && (
                <div className="relative flex items-center h-[48px] px-3.5 rounded-xl bg-white/[0.19] hover:bg-white/[0.23] focus-within:bg-white/[0.26] border border-white/15 focus-within:border-white/55 transition-all duration-150">
                  <UserPlus className="w-[18px] h-[18px] text-white/90 shrink-0 mr-3" />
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
                    className="w-full bg-transparent text-[14.5px] text-white placeholder:text-white/75 focus:outline-none"
                  />
                </div>
              )}

              {/* Username / Email Input */}
              <div className="relative flex items-center h-[48px] px-3.5 rounded-xl bg-white/[0.19] hover:bg-white/[0.23] focus-within:bg-white/[0.26] border border-white/15 focus-within:border-white/55 transition-all duration-150">
                <User className="w-[18px] h-[18px] text-white shrink-0 mr-3 fill-white/95" />
                <input
                  id="input-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Ingrese su nombre de usuario"
                  autoComplete="email"
                  maxLength={160}
                  required
                  disabled={isBusy}
                  className="w-full bg-transparent text-[14.5px] text-white placeholder:text-white/75 focus:outline-none"
                />
              </div>

              {/* Password Input */}
              <div className="relative flex items-center h-[48px] px-3.5 rounded-xl bg-white/[0.19] hover:bg-white/[0.23] focus-within:bg-white/[0.26] border border-white/15 focus-within:border-white/55 transition-all duration-150">
                <Lock className="w-[18px] h-[18px] text-white/90 shrink-0 mr-3" />
                <input
                  id="input-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={6}
                  maxLength={128}
                  required
                  disabled={isBusy}
                  className="w-full bg-transparent text-[14.5px] text-white placeholder:text-white/80 tracking-wider focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="ml-2 p-1 text-white/70 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white/70 rounded-md"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Primary Deep Navy CTA */}
              <button
                id="btn-primary-login"
                type="submit"
                disabled={isBusy}
                className="w-full h-[50px] mt-1 px-5 rounded-xl bg-[#0a3073] hover:bg-[#0f3e92] active:bg-[#082459] text-white font-semibold text-[15.5px] shadow-[0_10px_24px_rgba(5,20,56,0.5)] flex items-center justify-center gap-2.5 transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80 whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{mode === "login" ? "Ingresando..." : "Registrando..."}</span>
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5 stroke-[2.6]" />
                    <span>{mode === "login" ? "Iniciar sesión" : "Crear cuenta"}</span>
                  </>
                )}
              </button>

              {/* Register / Back to Login Toggle */}
              <div className="pt-1.5 text-center">
                <button
                  id="btn-toggle-auth-mode"
                  type="button"
                  onClick={handleToggleMode}
                  disabled={isBusy}
                  className="text-[14.5px] font-medium text-white/90 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white/70 rounded-md px-2 py-1"
                >
                  {mode === "login" ? "Registrar usuario" : "Volver a iniciar sesión"}
                </button>
              </div>

              {/* Subtle Google Sign-In Option */}
              <div className="pt-3 mt-2 border-t border-white/15">
                <button
                  id="btn-google-signin"
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isBusy}
                  className="w-full h-[42px] px-4 rounded-xl bg-white/[0.11] hover:bg-white/[0.19] active:bg-white/[0.24] border border-white/20 text-white/95 text-[13.5px] font-medium flex items-center justify-center gap-2.5 transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {googleLoading || isAuthLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Conectando con Google...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.09A12 12 0 0 0 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.61H1.29a12 12 0 0 0 0 10.78l4-3.09z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.09c.94-2.84 3.59-4.95 6.71-4.95z"
                        />
                      </svg>
                      <span>Continuar con Google</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Quiet Institutional Footer */}
        <footer className="mt-6 text-center text-[12.5px] text-white/70 tracking-wide">
          Sistema Integral de Registro Académico — 2026
        </footer>
      </main>
    </div>
  );
};
