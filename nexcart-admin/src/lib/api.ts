import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

type TokenGetter = () => Promise<string | null>;

let tokenGetter: TokenGetter | null = null;

export function registerClerkTokenGetter(getter: TokenGetter | null) {
  tokenGetter = getter;
}

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    if (tokenGetter) {
      const token = await tokenGetter();
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => {
    if (
      response.data &&
      typeof response.data === "object" &&
      "status" in response.data &&
      "data" in response.data
    ) {
      response.data = response.data.data;
    }
    return response;
  },
  (error: AxiosError) => {
    if (
      error.response?.status === 401 &&
      typeof window !== "undefined" &&
      !window.location.pathname.startsWith("/login")
    ) {
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export const apiGet = <T>(url: string, params?: Record<string, unknown>) =>
  api.get<T>(url, { params });

export const apiPost = <T>(url: string, data?: unknown) =>
  api.post<T>(url, data);

export const apiPut = <T>(url: string, data?: unknown) => api.put<T>(url, data);

export const apiPatch = <T>(url: string, data?: unknown) =>
  api.patch<T>(url, data);

export const apiDelete = <T>(url: string) => api.delete<T>(url);

export default api;
