import axiosClient from "../utils/axiosClient";

export const registerApi = (data: any) => {
  return axiosClient.post("/auth/register", data);
};

export const loginApi = (data: any) => {
  return axiosClient.post("/auth/login", data);
};

export const forgotPasswordApi = (email: string) => {
  return axiosClient.post("/auth/forgot-password", null, {
    params: { email },
  });
};

export const resetPasswordApi = (token: string, password: string) => {
  return axiosClient.post("/auth/reset-password", null, {
    params: { token, password },
  });
};