// Runtime JSX que troca emojis por ícones de linha (Lucide) em qualquer texto renderizado.
// Configurado no vite.config.js (jsxImportSource "@icones" → este arquivo).
import { jsx as _jsx, jsxs as _jsxs, Fragment } from "react/jsx-runtime";
import { createElement, Fragment as F } from "react";
import {
  Wrench, Fuel, Droplet, ClipboardCheck, Wallet, Bike, Pin, Receipt, Zap, ReceiptText, CircleDot, Filter, Camera,
  Package, Calendar, Link, Route, Disc, BarChart3, Banknote, Wind, Droplets, X, Check, Pencil, RefreshCw, MapPin,
  TrendingUp, Target, PlusCircle, Cloud, Stethoscope, Sparkles, Calculator, Compass, Shield, Hammer, Siren, Moon,
  CalendarDays, Bell, Key, Signal, Smartphone, TrendingDown, CalendarRange, Flag, Backpack, PartyPopper, Utensils,
  CircleParking, Award, Settings, BookOpen, Rocket, AlertTriangle, CheckCircle2, Mail, Lock, User, Hash, EyeOff, Eye,
  Globe, ChevronDown, ChevronUp, ArrowRight, ArrowLeft, ArrowUp, ArrowDown, Gauge,
} from "lucide-react";

const MAP = {
  "🔧": Wrench, "⛽": Fuel, "🛢": Droplet, "📋": ClipboardCheck, "💰": Wallet, "🏍": Bike, "📌": Pin, "💸": Receipt,
  "⚡": Zap, "🧾": ReceiptText, "⚫": CircleDot, "🔩": Filter, "📷": Camera, "📦": Package, "📅": Calendar, "⛓": Link,
  "🛣": Route, "🛑": Disc, "📊": BarChart3, "💵": Banknote, "💨": Wind, "💧": Droplets, "✕": X, "✓": Check, "✎": Pencil,
  "🔄": RefreshCw, "📍": MapPin, "📈": TrendingUp, "🎯": Target, "➕": PlusCircle, "☁": Cloud, "🩺": Stethoscope,
  "🧽": Sparkles, "🧮": Calculator, "🧭": Gauge, "🛵": Bike, "🛡": Shield, "🛠": Hammer, "🚨": Siren, "😴": Moon,
  "🗓": CalendarDays, "🔔": Bell, "🔑": Key, "📶": Signal, "📱": Smartphone, "📉": TrendingDown, "📆": CalendarRange,
  "🏁": Flag, "🎒": Backpack, "🎉": PartyPopper, "🍔": Utensils, "🅿": CircleParking, "⭐": Award, "⚙": Settings,
  "📘": BookOpen, "🚀": Rocket, "⚠": AlertTriangle, "✅": CheckCircle2, "✉": Mail, "🔒": Lock, "👤": User, "🔢": Hash,
  "🙈": EyeOff, "👁": Eye, "🌐": Globe, "▾": ChevronDown, "▼": ChevronDown, "▲": ChevronUp, "→": ArrowRight, "←": ArrowLeft,
  "👋": null,
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE = new RegExp("(" + Object.keys(MAP).sort((a, b) => b.length - a.length).map(esc).join("|") + ")\\uFE0F?\\s?", "gu");
const SKIP = new Set(["text", "tspan", "title", "pre", "textarea", "option", "style", "script", "code"]);
let k = 0;

function iconize(str) {
  RE.lastIndex = 0;
  if (!RE.test(str)) return str;
  RE.lastIndex = 0;
  const out = [];
  let last = 0, m;
  while ((m = RE.exec(str))) {
    if (m.index > last) out.push(str.slice(last, m.index));
    const Icon = MAP[m[1]];
    const trailing = /\s$/.test(m[0]);
    if (Icon) out.push(createElement(Icon, { key: "i" + (k++), className: "ico" + (trailing && m.index === 0 ? " ico-lead" : ""), size: "1.1em", strokeWidth: 2.2, "aria-hidden": true }));
    if (trailing && Icon && m.index !== 0) out.push(" ");
    last = m.index + m[0].length;
  }
  if (last < str.length) out.push(str.slice(last));
  return createElement(F, { key: "t" + (k++) }, ...out);
}
function fix(children) {
  if (typeof children === "string") return iconize(children);
  if (Array.isArray(children)) {
    let changed = false;
    const res = children.map(c => { if (typeof c === "string") { const r = iconize(c); if (r !== c) changed = true; return r; } return c; });
    return changed ? res : children;
  }
  return children;
}
export function wrap(fn) {
  return (type, props, key, ...rest) => {
    if (typeof type === "string" && !SKIP.has(type) && props && props.children != null) {
      const c = fix(props.children);
      if (c !== props.children) props = { ...props, children: c };
    }
    return fn(type, props, key, ...rest);
  };
}
export const jsx = wrap(_jsx);
export const jsxs = wrap(_jsxs);
export { Fragment };
