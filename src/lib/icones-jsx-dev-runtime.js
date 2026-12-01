// Versão de desenvolvimento do runtime de ícones (repassa todos os argumentos do jsxDEV ao React).
import { jsxDEV as _jsxDEV, Fragment } from "react/jsx-dev-runtime";
import { wrap } from "./icones-jsx-runtime.js";

export const jsxDEV = wrap(_jsxDEV);
export { Fragment };
