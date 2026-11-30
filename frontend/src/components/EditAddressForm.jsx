import { Form } from "react-bootstrap";
import { useAuth } from "../hooks/useAuth";
import { ENDPOINT } from "../config/constants";
import { useState } from "react";
import axios from "axios";

export const EditAddressForm = ({ setEditAddress, address }) => {

  const { session } = useAuth();
  const [formData, setFormData] = useState({
    direccion: address.direccion,
    ciudad: address.ciudad,
    region: address.region,
    codigo_postal: address.codigo_postal,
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
      const response = await axios.put(`${ENDPOINT.updateAddress}/${address.id}`, formData, {
        headers: {
          Authorization: `Bearer ${session?.token}`,
          "Content-Type": "application/json",
        },
      });

      setEditAddress(false);
      
      
    } catch (error) {
      console.error("Error al actualizar la dirección:", error);
    }
  };

  return (
    <div className="store-account-card store-account-form">
      <h3>Editar dirección</h3>
      <Form onSubmit={handleSubmit}>
        <Form.Group className="mb-3" controlId="edit-address-street">
          <Form.Label>Dirección</Form.Label>
          <Form.Control
            type="text"
            name="direccion"
            value={formData.direccion}
            onChange={handleChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="edit-address-city">
          <Form.Label>Ciudad</Form.Label>
          <Form.Control
            type="text"
            name="ciudad"
            value={formData.ciudad}
            onChange={handleChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="edit-address-region">
          <Form.Label>Región</Form.Label>
          <Form.Control
            type="text"
            name="region"
            value={formData.region}
            onChange={handleChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="edit-address-postcode">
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
          <button className="store-button store-button-outline" type="button" onClick={() => setEditAddress(false)}>
            Cancelar
          </button>
        </div>
      </Form>
    </div>
  );
};
