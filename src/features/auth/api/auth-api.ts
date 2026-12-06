import { apiClient } from "../../../lib/apli-client";
import type {
  ForgotPasswordResponse,
  LoginInput,
  LoginResponse,
  RegisterInput,
  RegisterResponse,
  ResetPasswordResponse,
  User,
  VerifyEmailResponse,
} from "../types/auth-types";

export const login = async (input: LoginInput): Promise<LoginResponse> => {
  const { data } = await apiClient.post<LoginResponse>("/auth/login", input);
  return data;
};

export const register = async (
  input: RegisterInput,
): Promise<RegisterResponse> => {
  const { data } = await apiClient.post<RegisterResponse>("/auth/register", {
    name: input.name,
    email: input.email,
    password: input.password,
  });
  return data;
};

export const getMe = async (): Promise<User> => {
  const { data } = await apiClient.get<User>("/auth/me");
  return data;
};

// verifyEmail = verificarCorreo: confirma la cuenta con el token del
// enlace que llegó por correo (POST /auth/verify-email).
export const verifyEmail = async (
  token: string,
): Promise<VerifyEmailResponse> => {
  const { data } = await apiClient.post<VerifyEmailResponse>(
    "/auth/verify-email",
    { token },
  );
  return data;
};

// resendVerification = reenviarVerificacion: pide otro enlace de
// verificación para el correo (POST /auth/resend-verification).
export const resendVerification = async (
  email: string,
): Promise<VerifyEmailResponse> => {
  const { data } = await apiClient.post<VerifyEmailResponse>(
    "/auth/resend-verification",
    { email },
  );
  return data;
};

// requestPasswordReset = pedirRecuperacion: pide el enlace para crear
// una contraseña nueva (POST /auth/forgot-password). El backend
// responde siempre igual, exista o no el correo.
export const requestPasswordReset = async (
  email: string,
): Promise<ForgotPasswordResponse> => {
  const { data } = await apiClient.post<ForgotPasswordResponse>(
    "/auth/forgot-password",
    { email },
  );
  return data;
};

// resetPassword = restablecerContrasena: crea la contraseña nueva con
// el token del enlace (POST /auth/reset-password).
export const resetPassword = async (
  token: string,
  password: string,
): Promise<ResetPasswordResponse> => {
  const { data } = await apiClient.post<ResetPasswordResponse>(
    "/auth/reset-password",
    { token, password },
  );
  return data;
};

// logout = cerrarSesion: revoca el refresh en el backend (POST /auth/logout).
export const logout = async (): Promise<void> => {
  await apiClient.post("/auth/logout");
};
