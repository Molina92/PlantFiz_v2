import { useEffect, useState } from "react";
import { Form } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { ENDPOINT } from "../config/constants";
import { useAuth } from "../hooks/useAuth";
import { adminError, adminHeaders } from "../hooks/useAdminPage";
import PlantImage from "./PlantImage";

const fields = [
  { name: "nombre_planta", label: "Nombre del producto", max: 100, required: true },
  { name: "precio", label: "Precio en CLP", number: true, required: true },
  { name: "cantidad", label: "Stock", number: true },
  { name: "origen", label: "Origen", max: 100 },
  { name: "descripcion_hojas", label: "Descripción de las hojas", max: 4000, multiline: true },
  { name: "ideal_para", label: "Ideal para", max: 4000, multiline: true },
  { name: "agua", label: "Riego", max: 250 },
  { name: "luz", label: "Luz", max: 250 },
];
const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const fileLimit = 5 * 1024 * 1024;
const valuesFrom = (product) => Object.fromEntries(fields.map(({ name }) => [name, String(product?.[name] ?? "")]));

// eslint-disable-next-line react/prop-types -- The optional id is a route parameter.
export const AdminProductForm = ({ id }) => {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [load, setLoad] = useState(null);
  const [draft, setDraft] = useState(() => valuesFrom(null));
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const editing = id !== undefined;

  useEffect(() => {
    if (!editing) return;
    const controller = new AbortController();
    axios.get(ENDPOINT.getPlantaPorId(id), { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setDraft(valuesFrom(data.planta));
        setLoad({ product: data.planta });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const missing = error.response?.status === 404;
        setLoad({ missing, error: missing ? "El producto no existe o ya fue eliminado." : "No pudimos cargar el producto." });
      });
    return () => controller.abort();
  }, [id, editing, attempt]);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const chooseImage = (event) => {
    const input = event.currentTarget;
    const image = input.files[0];
    setFeedback("");
    if (image && (!imageTypes.includes(image.type) || image.size > fileLimit)) {
      setFeedback("Elige una imagen JPEG, PNG o WebP de hasta 5 MB.");
      input.value = "";
      setFile(null);
      return;
    }
    setFile(image ?? null);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const initial = valuesFrom(load?.product);
    const payload = new FormData();
    for (const { name, number } of fields) {
      const value = draft[name].trim();
      if (editing && value === initial[name].trim()) continue;
      if (number && !value) {
        setFeedback("Completa el precio y el stock con números enteros no negativos.");
        return;
      }
      payload.append(name, value);
    }
    if (file) payload.append("imagen", file);
    if (editing && payload.entries().next().done) {
      setFeedback("No hay cambios para guardar.");
      return;
    }
    setSaving(true);
    setFeedback("");
    try {
      const headers = adminHeaders(session?.token);
      if (editing) await axios.patch(ENDPOINT.editarPlanta(id), payload, { headers });
      else await axios.post(ENDPOINT.agregarPlanta, payload, { headers });
      navigate("/admin/products", { replace: true, state: { productMessage: editing ? "Producto actualizado." : "Producto creado." } });
    } catch (error) {
      setFeedback(adminError(error, "No pudimos guardar el producto."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="admin-product-title">
      <h2 id="admin-product-title">{editing ? "Editar producto" : "Agregar producto"}</h2>
      {editing && !load ? <p role="status">Cargando producto…</p> : load?.error ? (
        <>
          <p role="alert">{load.error}</p>
          <div className="admin-actions">
            {!load.missing && <button type="button" className="btn btn-outline-secondary" onClick={() => {
              setLoad(null);
              setAttempt((current) => current + 1);
            }}>Reintentar</button>}
            <Link className="btn btn-outline-secondary" to="/admin/products">Volver a productos</Link>
          </div>
        </>
      ) : (
        <Form onSubmit={submit}>
          <fieldset disabled={saving} className="admin-product-fields">
            {fields.map(({ name, label, max, number, required, multiline }) => (
              <Form.Group key={name} controlId={`producto-${name}`}>
                <Form.Label>{label}</Form.Label>
                <Form.Control
                  as={multiline ? "textarea" : "input"} rows={multiline ? 3 : undefined}
                  type={number ? "number" : "text"} min={number ? 0 : undefined} max={number ? 2147483647 : undefined}
                  step={number ? 1 : undefined} maxLength={max}
                  required={required || (name === "cantidad" && !editing)} value={draft[name]}
                  onChange={(event) => setDraft({ ...draft, [name]: event.target.value })}
                />
              </Form.Group>
            ))}
            <Form.Group controlId="producto-imagen" className="admin-product-image">
              <Form.Label>{editing ? "Reemplazar imagen (opcional)" : "Imagen del producto"}</Form.Label>
              <Form.Control type="file" accept={imageTypes.join(",")} required={!editing} onChange={chooseImage} aria-describedby="producto-imagen-ayuda" />
              <Form.Text id="producto-imagen-ayuda">JPEG, PNG o WebP, hasta 5 MB.</Form.Text>
              {(file || load?.product?.imagen_url) && (
                <PlantImage src={file && preview ? preview : load?.product?.imagen_url} alt={file ? "Vista previa de la nueva imagen" : "Imagen actual del producto"} />
              )}
            </Form.Group>
          </fieldset>
          {feedback && <p className="alert alert-warning mt-3 mb-0" role="alert">{feedback}</p>}
          <div className="admin-actions mt-3">
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Guardando…" : "Guardar producto"}</button>
            <Link className="btn btn-outline-secondary" to="/admin/products">Cancelar</Link>
          </div>
        </Form>
      )}
    </section>
  );
};
