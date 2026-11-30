import { IoArrowForwardOutline, IoBagHandleOutline, IoLocationOutline, IoPersonOutline } from "react-icons/io5";
import { Link } from "react-router-dom";

export const UserDashboard = () => {
  return (
    <section aria-labelledby="account-summary">
      <p className="store-kicker">Tu espacio</p>
      <h2 id="account-summary">Resumen de tu cuenta</h2>
      <div className="store-account-grid">
        <article className="store-account-card">
          <IoPersonOutline className="store-account-icon" aria-hidden="true" />
          <h3>Mis datos</h3>
          <p>Consulta o actualiza tus datos personales y cambia tu contraseña.</p>
          <Link className="store-button store-button-outline" to="/perfil/data">
            Ver mis datos <IoArrowForwardOutline aria-hidden="true" />
          </Link>
        </article>
        <article className="store-account-card">
          <IoLocationOutline className="store-account-icon" aria-hidden="true" />
          <h3>Mis direcciones</h3>
          <p>Añade, edita o elimina las direcciones guardadas en tu cuenta.</p>
          <Link className="store-button store-button-outline" to="/perfil/addresses">
            Ver mis direcciones <IoArrowForwardOutline aria-hidden="true" />
          </Link>
        </article>
        <article className="store-account-card">
          <IoBagHandleOutline className="store-account-icon" aria-hidden="true" />
          <h3>Mis compras</h3>
          <p>Consulta tus pedidos, sus productos y la dirección de despacho registrada.</p>
          <Link className="store-button store-button-outline" to="/perfil/orders">
            Ver mis compras <IoArrowForwardOutline aria-hidden="true" />
          </Link>
        </article>
      </div>
    </section>
  );
};
