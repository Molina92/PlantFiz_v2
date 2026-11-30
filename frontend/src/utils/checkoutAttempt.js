const storageKey = "plantfiz.checkout-attempt";

export const getCheckoutAttempt = async (account, payload, previous) => {
  // La dirección y los datos de la cuenta no se escriben en el almacenamiento del navegador.
  const bytes = new TextEncoder().encode(JSON.stringify([account, payload]));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const signature = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");

  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    // Si el almacenamiento no está disponible, el intento se conserva en memoria.
  }
  if (previous?.signature === signature) return previous;
  if (saved?.signature === signature && typeof saved.key === "string") return saved;

  const attempt = { signature, key: crypto.randomUUID() };
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(attempt));
  } catch {
    // El bloqueo en memoria sigue evitando confirmaciones simultáneas.
  }
  return attempt;
};

export const forgetCheckoutAttempt = (key) => {
  try {
    if (JSON.parse(sessionStorage.getItem(storageKey))?.key === key) sessionStorage.removeItem(storageKey);
  } catch {
    // El intento puede no haberse guardado.
  }
};
