import { Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { AccountNav } from "../components/AccountNav";
import "./PerfilUsuario.css";

export const PerfilUsuario = () => {
  const { session } = useAuth();
  const nombre = session?.user?.nombre;

  return (
    <div className="store-account">
      <header className="store-hero">
        <div className="store-hero-copy">
          <p className="store-kicker">Mi cuenta</p>
          <h1>{nombre ? <>Hola, <em>{nombre}.</em></> : "Bienvenido a PlantFiz"}</h1>
          <p className="store-intro">Consulta tus datos y administra tus direcciones .</p>
        </div>
      </header>
      <AccountNav />
      <Outlet />
    </div>
  );
};
