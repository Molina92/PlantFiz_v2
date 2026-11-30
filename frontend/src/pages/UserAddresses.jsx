import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { EditAddressForm } from "../components/EditAddressForm";
import { ENDPOINT } from "../config/constants";
import { AddAddressForm } from "../components/AddAddressForm";
import axios from "axios";

export const UserAddresses = () => {
  const [addAddress, setAddAddress] = useState(false);
  const [editAddress, setEditAddress] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const { session } = useAuth();

  useEffect(() => {
    getAddresses();
  }, [editAddress, addAddress]);

  const getAddresses = async () => {
    try {
      const { data } = await axios.get(ENDPOINT.getAddresses, {
        headers: {
          Authorization: `Bearer ${session.token}`,
        },
      });

      setAddresses(data.directions);
    } catch (error) {
      console.error("Error al obtener direcciones:", error);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await axios.delete(`${ENDPOINT.deleteAddress}/${id}`, {
        headers: {
          Authorization: `Bearer ${session.token}`,
        },
      });

      getAddresses();
    } catch (error) {
      console.error("Error al eliminar la direccion:", error);
    }
  };

  return (
    <section aria-labelledby="account-addresses">
      <p className="store-kicker">Lugares guardados</p>
      <h2 id="account-addresses">Mis direcciones</h2>
      {editAddress ? (
        <EditAddressForm
          setEditAddress={setEditAddress}
          address={selectedAddress}
        />
      ) : addAddress ? (
        <AddAddressForm setAddAddress={setAddAddress} />
      ) : (
        <>
          {addresses.length > 0 ? (
            <ul className="store-account-grid list-unstyled">
              {addresses.map((address) => (
                <li key={address.id} className="store-account-card">
                  <h3>{address.direccion}</h3>
                  <dl className="store-account-fields">
                    <div><dt>Ciudad</dt><dd>{address.ciudad}</dd></div>
                    <div><dt>Región</dt><dd>{address.region}</dd></div>
                    <div><dt>Código postal</dt><dd>{address.codigo_postal || "No registrado"}</dd></div>
                    {address.referencias && <div><dt>Referencias</dt><dd>{address.referencias}</dd></div>}
                  </dl>
                  <div className="store-account-actions">
                    <button
                      type="button"
                      className="store-button store-button-outline"
                      aria-label={`Editar dirección: ${address.direccion}`}
                      onClick={() => {
                        setSelectedAddress(address);
                        setEditAddress(true);
                      }}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="store-button store-button-outline store-account-delete"
                      aria-label={`Eliminar dirección: ${address.direccion}`}
                      onClick={() => handleDeleteAddress(address.id)}
                    >
                      Eliminar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="store-account-card">
              <p className="mb-0">No tienes direcciones registradas.</p>
            </div>
          )}
          <div className="store-account-actions">
            <button type="button" className="store-button" onClick={() => setAddAddress(true)}>
              Añadir dirección
            </button>
          </div>
        </>
      )}
    </section>
  );
};
