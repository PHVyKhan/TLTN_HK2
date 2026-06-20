import axios from "axios";
import { CanceledError } from "axios";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080/api",
  timeout: 60000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error instanceof CanceledError || error.code === "ERR_CANCELED") {
      return Promise.reject(error);
    }

    if (error.response) {
      const status = error.response.status;
      const requestUrl = error.config?.url || "";

      if (
        status === 401 &&
        !requestUrl.includes("/auth/me") &&
        !requestUrl.includes("/auth/login") &&
        !requestUrl.includes("/auth/logout") &&
        !window.location.pathname.includes("/login") &&
        window.location.pathname !== "/"
      ) {
        console.warn("401 → Session hết hạn hoặc Cookie không hợp lệ");
        window.dispatchEvent(new Event("auth-logout"));
        window.location.href = "/login?session=expired";
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;