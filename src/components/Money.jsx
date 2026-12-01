/* Valor em reais com animação de contagem. */
import { useCountUp } from "../lib/efeitos";
import { formatCurrency } from "../lib/formato";

export function Money({ value, style, className = "" }) {
  const v = useCountUp(value || 0);
  return <span className={`num ${className}`} style={style}>{formatCurrency(v)}</span>;
}
