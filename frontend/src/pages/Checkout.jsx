import { useContext, useEffect, useRef, useState } from "react";
import { Form } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { ENDPOINT } from "../config/constants";
import { CartContext } from "../context/CartContext";
import { useAuth } from "../hooks/useAuth";
import { forgetCheckoutAttempt, getCheckoutAttempt } from "../utils/checkoutAttempt";
import { formatPrice } from "../utils/formatPrice";
import "./Purchase.css";

const customAddress = "nueva";
const fields = [
  { name: "calle", label: "Calle", limit: 170, required: true, autoComplete: "shipping address-line1" },
  { name: "numero", label: "Número", limit: 20, required: true },
  { name: "ciudad", label: "Ciudad o comuna", limit: 100, required: true, autoComplete: "shipping address-level2" },
  { name: "region", label: "Región", limit: 100, required: true, autoComplete: "shipping address-level1" },
  { name: "codigoPostal", label: "Código postal (opcional)", limit: 20, autoComplete: "shipping postal-code" },
  { name: "referencias", label: "Referencias (opcional)", limit: 300 },
];

export const Checkout = () => {
  const { session } = useAuth();
  const { cart, total, applyOrderPrices, clearPurchasedItems } = useContext(CartContext);
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const [addressBook, setAddressBook] = useState({ status: "loading", entries: [] });
  const [selected, setSelected] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const requestInFlight = useRef(false);
  const purchaseAttempt = useRef(null);
  const token = session?.token;
  const hasItems = cart.length > 0;
  const selectedAddress = addressBook.entries.find((entry) => String(entry.id) === selected);

  useEffect(() => {
    if (!hasItems) return;
    const controller = new AbortController();
    axios.get(ENDPOINT.getAddresses, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setAddressBook({ status: "ready", entries: data.directions });
        setSelected((current) => current === customAddress || data.directions.some((entry) => String(entry.id) === current)
          ? current : String(data.directions[0]?.id ?? customAddress));
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setAddressBook({ status: error.response?.status === 401 ? "expired" : "error", entries: [] });
        setSelected(customAddress);
      });
    return () => controller.abort();
  }, [attempt, hasItems, token]);

  const reloadAddresses = () => {
    setAddressBook({ status: "loading", entries: [] });
    setAttempt((current) => current + 1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (requestInFlight.current || !hasItems || !selected) return;
    const form = new FormData(event.currentTarget);
    const destination = selected === customAddress
      ? {
        direccionNueva: Object.fromEntries(fields.map(({ name }) => [name, form.get(name).trim()])),
        guardarDireccion: form.has("guardarDireccion"),
      }
      : { direccionId: Number(selected) };
    if (destination.direccionNueva && fields.some(({ name, required }) => required && !destination.direccionNueva[name])) {
      setFeedback({ message: "Completa calle, número, ciudad o comuna y región." });
      return;
    }
    const items = cart.map(({ id, count, precio }) => ({
      productoId: id, cantidad: count, precioEsperado: Number(precio),
    })).sort((a, b) => a.productoId - b.productoId);
    const payload = { items, ...destination };

    requestInFlight.current = true;
    setSubmitting(true);
    setFeedback(null);
    try {
      const confirmation = await getCheckoutAttempt(session.user.correo, payload, purchaseAttempt.current);
      purchaseAttempt.current = confirmation;
      const { data } = await axios.post(ENDPOINT.createOrder, { ...payload, claveCompra: confirmation.key }, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000,
      });
      clearPurchasedItems(data.pedido.items);
      forgetCheckoutAttempt(confirmation.key);
      navigate("/perfil/orders", { replace: true, state: { confirmedOrder: data.pedido.id } });
    } catch (error) {
      const response = error.response;
      const result = response?.data;
      if (response?.status === 401) {
        setFeedback({ message: "Tu sesión venció. Vuelve a iniciar sesión para continuar.", expired: true });
      } else if (result?.codigo === "PRECIO_ACTUALIZADO") {
        applyOrderPrices(result.items);
        setFeedback({ message: "Actualizamos el resumen con los precios vigentes. Revisa el nuevo total y vuelve a confirmar." });
      } else if (result?.codigo === "STOCK_INSUFICIENTE") {
        const names = new Map(cart.map((item) => [item.id, item.nombre_planta]));
        setFeedback({ message: result.message, stock: result.faltantes.map(({ productoId, disponible }) =>
          `${names.get(productoId)}: ${disponible} disponible${disponible === 1 ? "" : "s"}`) });
      } else if (result?.codigo === "DIRECCION_NO_DISPONIBLE") {
        reloadAddresses();
        setFeedback({ message: "Esa dirección ya no está disponible. Selecciona otra o añade una nueva." });
      } else {
        setFeedback({ message: result?.message || "No pudimos confirmar el pedido. Reintenta con los mismos datos para evitar duplicarlo." });
      }
    } finally {
      requestInFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="store-page">
      <Link className="store-back-link" to="/cart">← Volver al carrito</Link>
      <header className="store-page-heading">
        <p className="store-kicker">Último paso</p>
        <h1>Finalizar compra</h1>
        <p className="store-intro">Esta compra es simulada. No se hará ningún cobro ni se solicitarán datos de pago.</p>
      </header>
      {!hasItems ? (
        <div className="store-state">
          <p>Tu carrito está vacío.</p>
          <Link to="/catalogo" className="store-button">Explorar el catálogo</Link>
        </div>
      ) : (
        <Form className="store-cart-grid store-checkout" onSubmit={handleSubmit}>
          <fieldset className="store-checkout-address" disabled={submitting}>
            <legend>Dirección de despacho</legend>
            {addressBook.status === "loading" && <p role="status">Cargando direcciones…</p>}
            {addressBook.status === "error" && (
              <p role="status">No pudimos cargar tus direcciones. Puedes ingresar una nueva o{" "}
                <button type="button" className="store-purchase-inline" onClick={reloadAddresses}>reintentar</button>.
              </p>
            )}
            {addressBook.status === "expired" && <p role="alert">Tu sesión venció. <Link to="/login?continuar=checkout">Volver a iniciar sesión</Link></p>}
            {addressBook.entries.length > 0 && (
              <Form.Group controlId="checkout-address" className="mb-3">
                <Form.Label>Elige una dirección</Form.Label>
                <Form.Select value={selected} onChange={(event) => setSelected(event.target.value)}>
                  {addressBook.entries.map((entry) => (
                    <option key={entry.id} value={entry.id}>{entry.direccion}, {entry.ciudad}, {entry.region}</option>
                  ))}
                  <option value={customAddress}>Ingresar otra dirección</option>
                </Form.Select>
                {selectedAddress?.codigo_postal && <p className="store-order-note mt-2">Código postal: {selectedAddress.codigo_postal}</p>}
                {selectedAddress?.referencias && <p className="store-order-note mt-2">Referencias: {selectedAddress.referencias}</p>}
              </Form.Group>
            )}
            {selected === customAddress && addressBook.status !== "expired" && (
              <>
                <div className="store-checkout-fields">
                  {fields.map(({ name, label, limit, required, autoComplete }) => (
                    <Form.Group key={name} controlId={`shipping-${name}`}>
                      <Form.Label>{label}</Form.Label>
                      <Form.Control name={name} required={required} maxLength={limit} autoComplete={autoComplete} />
                    </Form.Group>
                  ))}
                </div>
                <Form.Check className="mt-3" type="checkbox" id="checkout-save-address" name="guardarDireccion"
                  label="Guardar esta dirección en mi cuenta" />
              </>
            )}
          </fieldset>
          <section className="store-order" aria-labelledby="checkout-summary">
            <h2 id="checkout-summary">Resumen del pedido</h2>
            <ul className="store-purchase-items">
              {cart.map((item) => (
                <li key={item.id}><span>{item.nombre_planta} <small>× {item.count}</small></span>
                  <strong>{formatPrice(item.precio * item.count)}</strong></li>
              ))}
            </ul>
            <p className="store-order-total" aria-live="polite"><span>Total</span> <strong>{formatPrice(total)}</strong></p>
            {feedback && (
              <div className="store-purchase-feedback" role="alert">
                {feedback.message}
                {feedback.stock && <><ul>{feedback.stock.map((line) => <li key={line}>{line}</li>)}</ul><Link to="/cart">Ajustar carrito</Link></>}
                {feedback.expired && <> <Link to="/login?continuar=checkout">Iniciar sesión</Link></>}
              </div>
            )}
            <button type="submit" className="store-button" disabled={submitting || addressBook.status === "loading" || addressBook.status === "expired" || !selected}>
              {submitting ? "Confirmando…" : "Confirmar compra"}
            </button>
          </section>
        </Form>
      )}
    </div>
  );
};
