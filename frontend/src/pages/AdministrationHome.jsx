import { Database, UsersRound } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
export default function AdministrationHome() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-primary">Administrasi</h1>
      <nav
        aria-label="Administrasi"
        className="flex gap-4 border-b border-border sm:gap-6"
      >
        {[
          ["accounts", "Kelola Akun", UsersRound],
          ["master", "Data Master", Database],
        ].map(([path, title, Icon]) => (
          <NavLink
            key={path}
            to={"/administration/" + path}
            className={({ isActive }) =>
              `inline-flex min-h-11 items-center gap-2 border-b-2 px-1 font-medium ${isActive ? "border-accent text-primary" : "border-transparent text-text-secondary hover:text-primary"}`
            }
          >
            <Icon size={17} aria-hidden="true" />
            {title}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
