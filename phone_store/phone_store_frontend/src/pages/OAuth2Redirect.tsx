import '../styles/OAuth2Redirect.css';
﻿import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthLayoutWrapper from "../components/AuthLayoutWrapper";
import { useAuth } from "../context/AuthContext";

const OAuth2Redirect = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  useEffect(() => {
    const email = searchParams.get("email");
    const role = searchParams.get("role");
    const fullName = searchParams.get("fullName");
    const userId = searchParams.get("userId");

    if (email && role) {

      login({
        email,
        role,
        fullName: fullName || "",
        id: Number(userId) || 0,
      });

      const adminRoles = ["ADMIN", "SALES_STAFF", "WAREHOUSE_MANAGER", "SUPPORT_STAFF"];
      if (adminRoles.includes(role)) {
        navigate("/admin/dashboard", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } else {
      navigate("/login");
    }
  }, [searchParams, navigate, login]);

  return (
    <AuthLayoutWrapper>
      <div className="auth-form-modern oauth2redirect-auto-218">
        <h2>Đang đăng nhập...</h2>
      </div>
    </AuthLayoutWrapper>
  );
};

export default OAuth2Redirect;