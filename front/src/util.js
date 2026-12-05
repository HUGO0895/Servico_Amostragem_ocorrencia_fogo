export const fmt = (n, d = 0) =>
  Number(n).toLocaleString("pt-BR", { maximumFractionDigits: d });

export const fmtData = (s) => (s || "–").replace("T", " ").slice(0, 16);

export function fmtDuracao(h) {
  if (!h || h <= 0) return "detectado uma vez";
  if (h < 1) return fmt(h * 60) + " min";
  if (h < 48) return fmt(h, 1) + " h";
  const d = Math.floor(h / 24);
  const r = Math.round(h % 24);
  return `${d} d${r ? " " + r + " h" : ""} (${fmt(h)} h)`;
}
