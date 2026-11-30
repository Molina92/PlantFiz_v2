import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "./useAuth";

export const adminHeaders = (token) => ({ Authorization: `Bearer ${token}` });

export const adminError = (error, fallback) => {
  if (error.response?.status === 401) return "Tu sesión venció. Vuelve a iniciar sesión.";
  if (error.response?.status === 403) return "Tu cuenta ya no tiene acceso administrativo.";
  return error.response?.data?.message || fallback;
};

export const useAdminPage = (endpoint, field, page, filterKey, filter) => {
  const { session } = useAuth();
  const token = session?.token;
  const [version, setVersion] = useState(0);
  const [data, setData] = useState(null);
  const key = JSON.stringify([endpoint, page, filter, version]);
  useEffect(() => {
    const controller = new AbortController();
    const params = { pagina: page };
    if (filterKey && filter) params[filterKey] = filter;
    axios.get(endpoint, { params, headers: adminHeaders(token), signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setData({ key, rows: data[field], next: data.haySiguiente });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setData({ key, error: adminError(error, "No pudimos cargar el listado.") });
      });
    return () => controller.abort();
  }, [key, endpoint, field, page, filterKey, filter, token]);

  return {
    result: data?.key === key ? data : null,
    reload: () => setVersion((current) => current + 1),
  };
};
