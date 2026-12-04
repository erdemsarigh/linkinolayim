import { useEffect, useState } from "react";
import { api, type UsernameStatus } from "./api";

export function useUsernameStatus(username: string, current?: string) {
  const [status, setStatus] = useState<UsernameStatus | "checking" | null>(null);
  useEffect(() => {
    const value = username.trim().toLowerCase();
    if (!value || value === current) {
      setStatus(null);
      return;
    }
    setStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await api<{ status: UsernameStatus }>(
          `/username/check?u=${encodeURIComponent(value)}`,
        );
        setStatus(res.status);
      } catch {
        setStatus(null);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [username, current]);
  return status;
}

export const USERNAME_STATUS_TEXT: Record<UsernameStatus | "checking", string> = {
  checking: "Kontrol ediliyor…",
  available: "✓ Bu isim boşta",
  taken: "Bu isim alınmış",
  reserved: "Bu isim kullanılamaz",
  invalid: "3-30 karakter: küçük harf, rakam, nokta ve alt çizgi",
};
