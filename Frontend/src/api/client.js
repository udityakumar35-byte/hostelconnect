import axios from "axios";

const RAW_API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? "/api" : "http://localhost:8081/api");

export const API_BASE = RAW_API_BASE.trim().replace(/\/+$/, "");
export const SERVER_BASE = API_BASE.replace(/\/api\/?$/, "");

const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("hc_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const isTimeout =
      error?.code === "ECONNABORTED" ||
      String(error?.message || "").toLowerCase().includes("timeout");
    const data = error?.response?.data;
    const message = isTimeout
      ? "Server is taking too long to respond (waking up or offline). Please wait a few seconds and try again."
      : (typeof data === "object" && data?.message) ||
        (typeof data === "string" && data) ||
        error?.message ||
        "Request failed";
    const err = new Error(message);
    err.status = error?.response?.status;
    return Promise.reject(err);
  }
);

export const resolveMediaUrl = (url) => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${SERVER_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
};

export default apiClient;
