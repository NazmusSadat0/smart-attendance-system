import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { supabase } from "../../lib/supabase";
import "../../styles/dark-theme.css";
import "../../styles/admin.css";

export default function AdminLogin() {
  const { state, setState, setAuth } = useApp();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!supabase) {
      setError("Supabase is not configured. Check your .env file.");
      return;
    }

    setLoading(true);
    try {
      const { data, error: dbError } = await supabase
        .from("admins")
        .select("*")
        .eq("department", state.selectedDept)
        .eq("password", password)
        .limit(1)
        .maybeSingle();

      if (dbError) {
        setError(dbError.message);
        return;
      }

      if (!data) {
        setError(`Invalid admin password for ${state.selectedDept}.`);
        return;
      }

      setAuth({ role: "admin", user: data });
      setState((prev) => ({
        ...prev,
        adminProfile: {
          ...prev.adminProfile,
          name: data.name || prev.adminProfile.name,
          empId: data.emp_id || prev.adminProfile.empId,
          email: data.email || prev.adminProfile.email,
        },
      }));

      navigate("/admin/setup");
    } catch (err) {
      console.error("Admin login error:", err);
      setError("Failed to connect to Supabase.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "#09120e",
        color: "#e6f2ed",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "430px",
          background: "#101e18",
          border: "1px solid #1e3a2f",
          borderRadius: "16px",
          padding: "32px",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.55)",
        }}
      >
        <div
          style={{
            display: "inline-block",
            background: "rgba(34, 197, 94, 0.14)",
            color: "#4ade80",
            border: "1px solid rgba(74, 222, 128, 0.3)",
            fontSize: "12px",
            fontWeight: 700,
            padding: "5px 14px",
            borderRadius: "999px",
            marginBottom: "14px",
          }}
        >
          Department Admin · {state.selectedDept}
        </div>

        <h1 style={{ fontSize: "24px", marginBottom: "8px", color: "#f0fdf4" }}>
          Admin Login
        </h1>
        <p style={{ color: "#8fb3a3", fontSize: "14px", marginBottom: "24px" }}>
          Enter the administrator password for <strong>{state.selectedDept}</strong>.
        </p>

        <form onSubmit={handleLogin}>
          <div className="form-group" style={{ marginBottom: "16px" }}>
            <label htmlFor="adminPassword" style={{ display: "block", marginBottom: "6px", color: "#cbe3d8" }}>
              Admin Password
            </label>
            <input
              id="adminPassword"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter department admin password"
              required
              style={{
                width: "100%",
                padding: "11px 14px",
                borderRadius: "10px",
                border: "1px solid #244739",
                background: "#0b1612",
                color: "#f0fdf4",
                fontSize: "14px",
              }}
            />
          </div>

          {error && (
            <p
              style={{
                color: "#fca5a5",
                background: "rgba(239, 68, 68, 0.15)",
                border: "1px solid rgba(239, 68, 68, 0.4)",
                padding: "10px 12px",
                borderRadius: "8px",
                fontSize: "13px",
                marginBottom: "14px",
              }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "12px 16px",
              borderRadius: "10px",
              border: "none",
              background: "#16a34a",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "14px",
              cursor: "pointer",
            }}
          >
            {loading ? "Verifying..." : "Login as Admin"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => navigate("/")}
          style={{
            marginTop: "18px",
            background: "none",
            border: "none",
            color: "#8fb3a3",
            fontSize: "13px",
            cursor: "pointer",
            textDecoration: "underline",
          }}
        >
          ← Back to Main Portal
        </button>
      </div>
    </div>
  );
}