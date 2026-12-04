import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { USERNAME_CHANGE_DAYS } from "../../../shared/constants";
import { api } from "../api";
import { useAuth } from "../auth";
import { Button, Card, ErrorText, Field } from "../components/ui";
import { USERNAME_STATUS_TEXT, useUsernameStatus } from "../useUsernameStatus";

export function SettingsPage() {
  const { user, nextUsernameChangeAt, refresh, logout } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState(user?.username ?? "");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const status = useUsernameStatus(username, user?.username);
  const locked = !!nextUsernameChangeAt;

  async function changeUsername() {
    setError("");
    setDone(false);
    try {
      await api("/account/username", { method: "PUT", json: { username } });
      await refresh();
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <h1 className="text-2xl font-bold">Ayarlar</h1>
      <Card title="Adresin">
        <Field
          label="Kullanıcı adı"
          hint={
            locked
              ? `Bir sonraki değişiklik: ${new Date(nextUsernameChangeAt).toLocaleDateString("tr-TR")}`
              : status
                ? USERNAME_STATUS_TEXT[status]
                : `${USERNAME_CHANGE_DAYS} günde bir değiştirebilirsin. Eski ismin ${USERNAME_CHANGE_DAYS} gün sana ayrılır ve yeni adresine yönlenir.`
          }
        >
          <div className="flex items-center rounded-lg border border-gray-300 bg-white pl-3 text-sm">
            <span className="text-gray-500">{location.host}/@</span>
            <input
              className="min-w-0 flex-1 rounded-r-lg py-2 pr-3 outline-none disabled:bg-gray-50"
              value={username}
              disabled={locked}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
            />
          </div>
        </Field>
        <ErrorText>{error}</ErrorText>
        {done && <div className="text-sm text-green-700">Adresin güncellendi.</div>}
        <div>
          <Button onClick={changeUsername} disabled={locked || status !== "available"}>
            İsmi değiştir
          </Button>
        </div>
      </Card>
      <Card title="Hesap">
        <div className="text-sm text-gray-600">{user?.email}</div>
        <div>
          <Button
            variant="secondary"
            onClick={async () => {
              await logout();
              navigate("/login");
            }}
          >
            Çıkış yap
          </Button>
        </div>
      </Card>
    </div>
  );
}
