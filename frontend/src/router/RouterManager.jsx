import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthGuard } from "../guard/AuthGuard";
import { MainLayout } from "../layouts/MainLayout";
import { AdminLayout } from "../layouts/AdminLayout";
import { useAuth } from "../hooks/useAuth";
import { Home } from "../pages/Home";
import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";
import { AdminCatalogPage } from "../pages/AdminCatalogPage";
import NotFound from "../pages/NotFound";
import Catalogo from "../pages/Catalogo";
import AdminEditarInfoProducto from "../pages/AdminEditarInfoProducto";
import AdminAgregarProducto  from "../pages/AdminAgregarProducto";



import Cart from "../pages/Cart";
import DetalleProducto from "../pages/DetalleProducto";
import { PerfilUsuario } from "../pages/PerfilUsuario";
import { UserDashboard } from "../pages/UserDashboard";
import { UserData } from "../pages/UserData";
import { UserAddresses } from "../pages/UserAddresses";
import { UserOrders } from "../pages/UserOrders";
import { Checkout } from "../pages/Checkout";
import { AdminDashboard } from "../pages/AdminDashboard";
import { AdminUserDetail, AdminUsers } from "../pages/AdminUsers";
import { AdminOrderDetail, AdminOrders } from "../pages/AdminOrders";

export const RouterManager = () => {
  const { session } = useAuth();

  return (
    <Router>
      <Routes>
        {/* Rutas Públicas con MainLayout */}
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="/catalogo" element={<Catalogo />} />
          {/* Aquí va el catalogo de producto del usuario(cliente) */}
          <Route path="/DetalleProducto/:id" element={<DetalleProducto />} />
          {/* Aquí va el detalle de producto del usuario(cliente) */}
          <Route path="/cart" element={<Cart />} />
          <Route
            path="checkout"
            element={
              <AuthGuard isAllow={session?.user?.rol === "user"} redirectTo={session?.user?.rol === "admin" ? "/admin" : "/login?continuar=checkout"}>
                <Checkout />
              </AuthGuard>
            }
          />
          {/* Rutas de autenticación con MainLayout */}
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />

          {/* Seccion de usuario como ruta hija */}
          <Route
            path="/perfil/*"
            element={
              <AuthGuard
                isAllow={session?.user?.rol === "user"}
                redirectTo="/login"
              >
                <PerfilUsuario />
              </AuthGuard>
            }
          >
            {/* Rutas hijas de perfil */}
            
            <Route index element={<UserDashboard />} />
            <Route path="data" element={<UserData />} />
            <Route path="addresses" element={<UserAddresses />} />
            <Route path="orders" element={<UserOrders />} />
            <Route path="favorites" element={<p>Los favoritos aún no están disponibles en tu cuenta.</p>} />
          </Route>
        </Route>

        {/* Rutas de Admin (Protegidas) con AdminLayout */}
        <Route
          path="/admin/*"
          element={
            <AuthGuard
              isAllow={session?.user?.rol === "admin"}
              redirectTo="/login"
            >
              <AdminLayout />
            </AuthGuard>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="products" element={<AdminCatalogPage />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="users/:id" element={<AdminUserDetail />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrderDetail />} />

          <Route path="AdminEditarInfoProducto/:id"element={<AdminEditarInfoProducto />} />
          <Route path="AdminAgregarProducto" element={<AdminAgregarProducto />} /> 
        </Route>

        {/* Ruta 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
};
