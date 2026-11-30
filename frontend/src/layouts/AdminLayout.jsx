import { Outlet } from "react-router-dom";
import { AdminNav } from "../components/AdminNav";
import { useAuth } from "../hooks/useAuth";
import "./AdminLayout.css";

export const AdminLayout = () => {
  const { session } = useAuth();
  return (
    <div className="admin-layout">
      <a className="admin-skip" href="#admin-content">Saltar al contenido</a>
      <AdminNav />
      <main className="admin-content" id="admin-content" tabIndex={-1}>
        <header className="admin-header">
          <p className="admin-kicker">PlantFiz</p>
          <h1>Panel de administración</h1>
          <p className="mb-0">Bienvenido, {session?.user?.nombre} {session?.user?.apellido}</p>
        </header>
        <Outlet />
      </main>
    </div>
  );
};
