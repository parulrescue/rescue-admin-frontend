import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail } from "lucide-react";
import { login } from "../api/auth";
import { useAuthStore } from "../store/authStore";
import Logo from "../components/Logo";
import { Alert, AuthLayout, Button, Field, Input, PasswordInput } from "../components/ui";
import { getErrorMessage } from "../lib/format";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setAdmin = useAuthStore((s) => s.setAdmin);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await login({ email, password });
      const { admin_user, token, permissions } = res.data.data;
      setAdmin(admin_user, token, permissions || []);
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err, "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      logo={Logo}
      brandName="Rescue Admin"
      headline="Manage rescues, your team and finances — all in one place."
      highlights={[
        "Track every rescue from report to safe arrival",
        "Control who can see and change what with sub-admin permissions",
        "Keep a clear ledger of donations and expenses",
      ]}
      title="Welcome back"
      subtitle="Sign in to the admin dashboard"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label="Email address">
          <Input type="email" leftIcon={Mail} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="admin@example.com" />
        </Field>
        <Field label="Password">
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Enter your password" />
        </Field>
        <Button type="submit" size="lg" fullWidth loading={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthLayout>
  );
}
