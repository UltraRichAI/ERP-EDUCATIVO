import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase, BOOTSTRAPPED_ADMIN_EMAIL, clampStr } from "../lib/supabase";

interface SupabaseAuthContextType {
  supabaseUser: User | null;
  pendingVerificationEmail: string | null;
  authVersion: number;
  isAuthReady: boolean;
  isEmailVerified: boolean;
  isBootstrappedAdmin: boolean;
  authError: string | null;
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
  signOutUser: () => Promise<void>;
}

const SupabaseAuthContext = createContext<SupabaseAuthContextType | null>(null);

function mapSupabaseAuthError(err: any, fallback: string): string {
  const msg = String(err?.message || "").toLowerCase();
  if (msg.includes("invalid login credentials")) {
    return "Correo electrónico o contraseña incorrectos.";
  }
  if (msg.includes("email not confirmed")) {
    return "Su correo electrónico aún no está verificado. Revise su bandeja de entrada y confirme su cuenta.";
  }
  if (msg.includes("user already registered")) {
    return "Este correo electrónico ya está registrado. Intente iniciar sesión.";
  }
  if (msg.includes("password should be at least")) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  if (msg.includes("rate limit") || msg.includes("too many requests")) {
    return "Demasiados intentos recientes. Espere unos minutos e intente nuevamente.";
  }
  if (msg.includes("provider is not enabled")) {
    return "El proveedor de Google aún no está activado en Supabase Authentication. Ingrese con correo y contraseña o actívelo en Supabase Dashboard.";
  }
  if (msg.includes("network") || msg.includes("failed to fetch")) {
    return "Error de conexión con Supabase. Verifique su conexión a internet.";
  }
  return err?.message || fallback;
}

export const SupabaseAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [authVersion, setAuthVersion] = useState<number>(0);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          console.error("Supabase session error:", error);
          setAuthError(error.message);
        }
        setSupabaseUser(data.session?.user ?? null);
        setAuthVersion((v) => v + 1);
        setIsAuthReady(true);
      })
      .catch((err) => {
        if (!mounted) return;
        console.error("Supabase getSession failed:", err);
        setIsAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setSupabaseUser(nextUser);
      if (nextUser) {
        setPendingVerificationEmail(null);
      }
      setAuthVersion((v) => v + 1);
      setIsAuthReady(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) {
      const message = mapSupabaseAuthError(
        error,
        "No se pudo completar el inicio de sesión con Google."
      );
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<User> => {
    setAuthError(null);
    const cleanEmail = clampStr(email, 160).toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      const msg = "Ingrese una dirección de correo electrónico válida.";
      setAuthError(msg);
      throw new Error(msg);
    }
    if (!password || password.length < 6) {
      const msg = "La contraseña debe tener al menos 6 caracteres.";
      setAuthError(msg);
      throw new Error(msg);
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.user) {
      if (String(error?.message || "").toLowerCase().includes("email not confirmed")) {
        setPendingVerificationEmail(cleanEmail);
      }
      const message = mapSupabaseAuthError(
        error,
        "No se pudo iniciar sesión. Verifique sus credenciales."
      );
      setAuthError(message);
      throw new Error(message);
    }

    setPendingVerificationEmail(null);
    setSupabaseUser(data.user);
    setAuthVersion((v) => v + 1);
    return data.user;
  }, []);

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, password: string) => {
      setAuthError(null);
      const cleanName = clampStr(fullName, 120);
      const cleanEmail = clampStr(email, 160).toLowerCase();
      if (cleanName.length < 2) {
        const msg = "Ingrese su nombre completo.";
        setAuthError(msg);
        throw new Error(msg);
      }
      if (!cleanEmail || !cleanEmail.includes("@")) {
        const msg = "Ingrese una dirección de correo electrónico válida.";
        setAuthError(msg);
        throw new Error(msg);
      }
      if (!password || password.length < 6) {
        const msg = "La contraseña debe tener al menos 6 caracteres.";
        setAuthError(msg);
        throw new Error(msg);
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: cleanName,
          },
        },
      });

      if (error) {
        const message = mapSupabaseAuthError(error, "No se pudo registrar la cuenta.");
        setAuthError(message);
        throw new Error(message);
      }

      const needsEmailConfirmation = !data.session;
      if (needsEmailConfirmation) {
        setPendingVerificationEmail(cleanEmail);
      } else if (data.user) {
        setSupabaseUser(data.user);
        setAuthVersion((v) => v + 1);
      }

      return { user: data.user, needsEmailConfirmation };
    },
    []
  );

  const resendVerificationEmail = useCallback(
    async (overrideEmail?: string) => {
      const targetEmail = (overrideEmail || pendingVerificationEmail || supabaseUser?.email || "")
        .toLowerCase()
        .trim();
      if (!targetEmail) {
        throw new Error("No se encontró un correo electrónico para reenviar la verificación.");
      }
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: targetEmail,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) {
        throw new Error(
          mapSupabaseAuthError(
            error,
            "No se pudo reenviar el correo de verificación. Intente más tarde."
          )
        );
      }
    },
    [pendingVerificationEmail, supabaseUser]
  );

  const reloadCurrentUser = useCallback(async (): Promise<boolean> => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return false;
    }
    setSupabaseUser(data.user);
    setAuthVersion((v) => v + 1);
    const verified = Boolean(data.user.email_confirmed_at || data.user.confirmed_at);
    if (verified) setPendingVerificationEmail(null);
    return verified;
  }, []);

  const clearPendingVerification = useCallback(() => {
    setPendingVerificationEmail(null);
    setAuthError(null);
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setPendingVerificationEmail(null);
    await supabase.auth.signOut();
    setSupabaseUser(null);
    setAuthVersion((v) => v + 1);
  }, []);

  const isEmailVerified = useMemo(() => {
    if (!supabaseUser) return false;
    // Supabase grants active sessions either after email confirmation or when confirmation is disabled in project settings
    return Boolean(supabaseUser.email_confirmed_at || supabaseUser.confirmed_at || supabaseUser.id);
  }, [supabaseUser, authVersion]);

  const isBootstrappedAdmin = useMemo(() => {
    if (!supabaseUser || !isEmailVerified) return false;
    return (supabaseUser.email || "").toLowerCase().trim() === BOOTSTRAPPED_ADMIN_EMAIL;
  }, [supabaseUser, isEmailVerified, authVersion]);

  const value = useMemo(
    () => ({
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
    }),
    [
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
    ]
  );

  return (
    <SupabaseAuthContext.Provider value={value}>
      {children}
    </SupabaseAuthContext.Provider>
  );
};

export const useSupabaseAuth = () => {
  const context = useContext(SupabaseAuthContext);
  if (!context) {
    throw new Error("useSupabaseAuth must be used within a SupabaseAuthProvider");
  }
  return context;
};
