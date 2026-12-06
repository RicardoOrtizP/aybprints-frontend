import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { RefreshResponse } from "../features/auth/types/auth-types";
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from "./token-store";

export const apiClient = axios.create({
  baseURL: "http://localhost:3000/api", // import.meta.env.VITE_API_URL, //"https://aybprints.onrender.com/api", //"http://localhost:3000/api" /*import.meta.env.VITE_API_URL*/,
  withCredentials: true, // CLAVE: manda y recibe la cookie del refresh token
});

// Request, agrega authorization Baeres <accessToken>>
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response refresh automatico en 401
type FailedRequest = {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
};

let isRefreshing = false;
let failedQueue: FailedRequest[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((p) => {
    if (error) p.reject(error);
    else if (token) p.resolve(token);
  });
  failedQueue = [];
};

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryConfig | undefined;
    if (!originalRequest) return Promise.reject(error);

    const isAuthEndpoint =
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/refresh");

    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      isAuthEndpoint
    ) {
      return Promise.reject(error);
    }

    // Si ya hay un refresh en curso, encola esta peticion
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: (token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(apiClient(originalRequest));
          },
          reject,
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // la cookie del refresh se manda solo por withCredentials: true
      const { data } = await apiClient.post<RefreshResponse>("/auth/refresh");
      setAccessToken(data.accessToken);
      processQueue(null, data.accessToken);
      originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      clearAccessToken();
      // sesion expirada de verdad: al login
      if (!originalRequest.url?.includes("/auth/me")) {
        window.location.href = "/login";
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);
