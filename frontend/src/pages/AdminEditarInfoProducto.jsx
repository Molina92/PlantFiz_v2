import { useParams } from "react-router-dom";
import { AdminProductForm } from "../components/AdminProductForm";

export default function AdminEditarInfoProducto() {
  const { id } = useParams();
  return <AdminProductForm key={id} id={id} />;
}
