import { getErrorMessage } from "../lib/format.js";

export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  return <p className="form-error" role="alert">{getErrorMessage(error)}</p>;
}
