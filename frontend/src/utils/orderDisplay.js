const dateFormat = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeStyle: "short" });

export const formatOrderDate = (date) => dateFormat.format(new Date(date));
export const formatOrderAddress = ({ direccion, ciudad, region, codigoPostal }) =>
  [direccion, ciudad, region, codigoPostal].filter(Boolean).join(", ");
