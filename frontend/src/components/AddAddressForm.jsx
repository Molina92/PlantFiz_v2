import { useState } from "react";
import { Form } from "react-bootstrap";
import { ENDPOINT } from "../config/constants";
import { useAuth } from "../hooks/useAuth";
import axios from "axios";

export const AddAddressForm = ({ setAddAddress }) => {
  const { session } = useAuth();

  const [formData, setFormData] = useState({
    direccion: "",
    ciudad: "",
    region: "",
    codigo_postal: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(ENDPOINT.createAddress, formData, {
        headers: {
          Authorization: `Bearer ${session?.token}`,
          "Content-Type": "application/json",
        },
      });

      setAddAddress(false);
    } catch (error) {
      console.error("Error al actualizar la dirección:", error);
    }
  };

  return (
    <div className="store-account-card store-account-form">
      <h3>Añadir dirección</h3>
      <Form onSubmit={handleSubmit}>
        <Form.Group className="mb-3" controlId="add-address-street">
          <Form.Label>Dirección</Form.Label>
          <Form.Control
            type="text"
            name="direccion"
            value={formData.direccion}
            onChange={handleChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="add-address-city">
          <Form.Label>Ciudad</Form.Label>
          <Form.Control
            type="text"
            name="ciudad"
            value={formData.ciudad}
            onChange={handleChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="add-address-region">
          <Form.Label>Región</Form.Label>
          <Form.Control
            type="text"
            name="region"
            value={formData.region}
            onChange={handleChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="add-address-postcode">
          <Form.Label>Código postal</Form.Label>
          <Form.Control
            type="text"
            name="codigo_postal"
            value={formData.codigo_postal}
            onChange={handleChange}
          />
        </Form.Group>

        <div className="store-account-actions">
          <button className="store-button" type="submit">Guardar cambios</button>
          <button className="store-button store-button-outline" type="button" onClick={() => setAddAddress(false)}>
            Cancelar
          </button>
        </div>
      </Form>
    </div>
  );
};
