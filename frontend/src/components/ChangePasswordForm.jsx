import { useState } from "react";
import { Form } from "react-bootstrap";
import { useAuth } from "../hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { ENDPOINT } from "../config/constants";
import axios from "axios";

export const ChangePasswordForm = ({ setEditPassword }) => {
  const { session } = useAuth();
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    contrasenaActual:"",
    contrasenaNueva:"",
    confirmacionContrasenaNueva:""
    // currentPassword: "",
    // newPassword: "",
    // confirmPassword: "",
  });

  const handleOnChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.newPassword !== formData.confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    try {
      // Aquí debes agregar la petición para actualizar la contraseña
      await axios.put(ENDPOINT.changePassword, formData,
        {
          headers: {
            Authorization: `Bearer ${session?.token}`,
            "Content-Type": "application/json",
          },
        }
      );

      setEditPassword(false);
      navigate("/perfil/data");
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || "Error al actualizar la contraseña";
      setError(errorMessage);
    }
  };

  const handleSubmitCancel = () => {
    setEditPassword(false);
    navigate("/perfil/data");
  };

  return (
    <div className="store-account-card store-account-form">
      <h3>Cambiar contraseña</h3>
      <Form onSubmit={handleSubmit}>
        <Form.Group controlId="formContrasenaActual" className="mb-3">
          <Form.Label>Contraseña actual</Form.Label>
          <Form.Control
            type="password"
            name="contrasenaActual"
            value={formData.contrasenaActual}
            onChange={handleOnChange}
            required
          />
        </Form.Group>

        <Form.Group controlId="formNuevaContrasena" className="mb-3">
          <Form.Label>Nueva contraseña</Form.Label>
          <Form.Control
            type="password"
            name="contrasenaNueva"
            value={formData.contrasenaNueva}
            onChange={handleOnChange}
            required
          />
        </Form.Group>

        <Form.Group controlId="formConfirmarNuevaContrasena" className="mb-3">
          <Form.Label>Confirmar nueva contraseña</Form.Label>
          <Form.Control
            type="password"
            name="confirmacionContrasenaNueva"
            value={formData.confirmacionContrasenaNueva}
            onChange={handleOnChange}
            required
          />
        </Form.Group>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}

        <div className="store-account-actions">
          <button className="store-button" type="submit">Guardar</button>
          <button className="store-button store-button-outline" type="button" onClick={handleSubmitCancel}>
            Volver
          </button>
        </div>
      </Form>
    </div>
  );
};
