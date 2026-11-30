import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "./useAuth";
import { adminError, adminHeaders } from "./useAdminPage";

export const useAdminRecord = (endpoint, field) => {
  const { session } = useAuth();
  const token = session?.token;
  const [version, setVersion] = useState(0);
  const [data, setData] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    axios.get(endpoint, { headers: adminHeaders(token), signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setData({ endpoint, record: data[field] });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setData({ endpoint, error: adminError(error,
          error.response?.status === 404 ? "No se encontró el registro." : "No pudimos cargar estos datos.") });
      });
    return () => controller.abort();
  }, [endpoint, field, token, version]);

  return {
    result: data?.endpoint === endpoint ? data : null,
    reload: () => { setData(null); setVersion((current) => current + 1); },
  };
};
