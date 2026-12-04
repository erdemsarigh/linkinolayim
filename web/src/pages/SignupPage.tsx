import { type FormEvent, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { api, type User } from "../api";
import { useAuth } from "../auth";
import { AuthShell } from "../components/AuthShell";
import { Button, ErrorText, Field, Input } from "../components/ui";
import { USERNAME_STATUS_TEXT, useUsernameStatus } from "../useUsernameStatus";

export function SignupPage() {
  const { user, setUser, refresh } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [username, setUsername] = useState((params.get("u") ?? "").toLowerCase());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const status = useUsernameStatus(username);
  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api<{ user: User }>("/auth/signup", {
        json: { email, password, username },
      });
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
    <AuthShell title="Ücretsiz sayfanı al">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label="Adresin"
          hint={
            status && (
              <span
                className={
                  status === "available"
                    ? "text-green-700"
                    : status === "checking"
                      ? ""
                      : "text-red-600"
                }
              >
                {USERNAME_STATUS_TEXT[status]}
              </span>
            )
          }
        >
          <div className="flex items-center rounded-lg border border-gray-300 bg-white pl-3 text-sm focus-within:border-gray-900">
            <span className="text-gray-500">linkinolayim.com/@</span>
            <input
              className="min-w-0 flex-1 rounded-r-lg py-2 pr-3 outline-none"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              autoCapitalize="none"
            />
          </div>
        </Field>
        <Field label="E-posta">
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </Field>
        <Field label="Şifre" hint="En az 8 karakter">
          <Input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </Field>
        <ErrorText>{error}</ErrorText>
        <Button
          type="submit"
          disabled={busy || (status !== null && status !== "available" && status !== "checking")}
        >
          Hesap oluştur
        </Button>
        <p className="text-center text-sm text-gray-600">
          Zaten hesabın var mı?{" "}
          <Link to="/login" className="font-medium underline">
            Giriş yap
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
