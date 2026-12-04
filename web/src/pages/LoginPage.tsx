import { type FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, type User } from "../api";
import { useAuth } from "../auth";
import { AuthShell } from "../components/AuthShell";
import { Button, ErrorText, Field, Input } from "../components/ui";

export function LoginPage() {
  const { user, setUser, refresh } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api<{ user: User }>("/auth/login", { json: { email, password } });
      setUser(res.user);
      await refresh();
      navigate("/");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Giriş yap">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="E-posta">
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </Field>
        <Field label="Şifre">
          <Input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </Field>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy}>
          Giriş yap
        </Button>
        <p className="text-center text-sm text-gray-600">
          Hesabın yok mu?{" "}
          <Link to="/signup" className="font-medium underline">
            Kayıt ol
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
