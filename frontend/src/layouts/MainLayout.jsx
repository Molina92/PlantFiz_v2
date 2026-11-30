import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import CustomNav from "../components/Nav";
import Footer from "../components/Footer";
import "./Storefront.css";

export const MainLayout = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="store-layout store-layout-public">
      <a className="store-skip" href="#contenido-principal">Saltar al contenido</a>
      <CustomNav />
      <main
        id="contenido-principal"
        className="store-shell store-main"
        tabIndex={-1}
      >
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};
