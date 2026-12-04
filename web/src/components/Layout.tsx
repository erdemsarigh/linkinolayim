import clsx from "clsx";
import { BarChart3, ExternalLink, LayoutTemplate, Package, Receipt, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../auth";

const NAV = [
  { to: "/", label: "Sayfam", icon: LayoutTemplate, end: true },
  { to: "/products", label: "Ürünler", icon: Package },
  { to: "/stats", label: "İstatistikler", icon: BarChart3 },
  { to: "/orders", label: "Siparişler", icon: Receipt },
  { to: "/settings", label: "Ayarlar", icon: Settings },
];

export function Layout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col gap-1 border-gray-200 bg-white p-4 md:w-60 md:border-r">
        <a href="/" className="mb-4 px-2 text-lg font-extrabold">
          linkinolayim
        </a>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  "flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm",
                  isActive ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-100",
                )
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>
        {user && (
          <a
            href={`/@${user.username}`}
            target="_blank"
            rel="noreferrer"
            className="mt-auto hidden items-center gap-2 truncate rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 md:flex"
          >
            <ExternalLink size={14} />@{user.username}
          </a>
        )}
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
