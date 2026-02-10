import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { getCookie, deleteCookie } from "cookies-next";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// Request interceptor - Attach Authorization token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Get token from cookies (works in both client and server with cookies-next)
    const token = getCookie("admin_token");

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  },
);

// Response interceptor - Handle 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Clear the auth cookie
      deleteCookie("admin_token");

      // Only redirect if we're on the client side
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  },
);

// API helper functions
export const apiGet = <T>(url: string, params?: Record<string, unknown>) =>
  api.get<T>(url, { params });

export const apiPost = <T>(url: string, data?: unknown) =>
  api.post<T>(url, data);

export const apiPut = <T>(url: string, data?: unknown) => api.put<T>(url, data);

export const apiPatch = <T>(url: string, data?: unknown) =>
  api.patch<T>(url, data);

export const apiDelete = <T>(url: string) => api.delete<T>(url);

export default api;
