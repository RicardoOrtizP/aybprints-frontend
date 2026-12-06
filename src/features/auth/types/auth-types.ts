export interface User {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  emailVerifiedAt?: string;
  isActive?: boolean;
  createdAt?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
}

// export interface RegisterResponse {
//   user: User;
//   accessToken: string;
// }
export interface RegisterResponse {
  message: string;
  email: string;
}

export interface RefreshResponse {
  accessToken: string;
}

export interface VerifyEmailResponse {
  message: string;
}

export interface ForgotPasswordResponse {
  message: string;
}
export interface ResetPasswordResponse {
  message: string;
}
