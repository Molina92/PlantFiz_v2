import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { UserEditForm } from "../components/UserEditForm";
import { ChangePasswordForm } from "../components/ChangePasswordForm";

export const UserData = () => {
  const [editData, setEditData] = useState(false);
  const [editPassword, setEditPassword] = useState(false);
  const { session } = useAuth();

  return (
    <section aria-labelledby="account-data">
      <p className="store-kicker">Información personal</p>
      <h2 id="account-data">Mis datos</h2>

      {editData ? (
        <UserEditForm setEditData={setEditData}/>
      ) : editPassword ? (
        <ChangePasswordForm setEditPassword={setEditPassword}/>
      ) : (
        <div className="store-account-card">
          <dl className="store-account-fields">
            <div><dt>RUT</dt><dd>{session?.user?.rut || "No registrado"}</dd></div>
            <div><dt>Nombre</dt><dd>{session?.user?.nombre || "No registrado"}</dd></div>
            <div><dt>Apellido</dt><dd>{session?.user?.apellido || "No registrado"}</dd></div>
            <div><dt>Teléfono</dt><dd>{session?.user?.telefono || "No registrado"}</dd></div>
          </dl>
          <div className="store-account-actions">
            <button type="button" className="store-button" onClick={() => setEditData(true)}>
              Editar datos
            </button>
            <button type="button" className="store-button store-button-outline" onClick={() => setEditPassword(true)}>
              Cambiar contraseña
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
