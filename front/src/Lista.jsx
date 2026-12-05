import { useEffect, useRef, useState } from "react";
import { fmt, fmtData, fmtDuracao } from "./util.js";

const controle = "rounded border border-linha bg-hover px-2 py-1 text-texto";

export default function Lista({ eventos, selecionado, onEscolher, onHover, onVerTudo }) {
  const [ordem, setOrdem] = useState("inicio");
  const refs = useRef({});
  const temFocos = eventos.some((p) => p.n_focos != null);

  const ordenados = [...eventos].sort((a, b) =>
    ordem === "inicio"
      ? String(a.inicio).localeCompare(String(b.inicio))
      : b[ordem] - a[ordem]
  );


  useEffect(() => {
    refs.current[selecionado]?.scrollIntoView({ block: "nearest" });
  }, [selecionado]);

  return (
    <>
      <div className="flex items-center gap-2 border-b border-linha px-4 py-2.5 text-sm">
        <label htmlFor="ordem">Ordenar</label>
        <select id="ordem" className={controle} value={ordem} onChange={(e) => setOrdem(e.target.value)}>
          <option value="inicio">Início</option>
          <option value="frp_total">FRP total</option>
          {temFocos && <option value="n_focos">Nº de focos</option>}
          <option value="area_km2">Área</option>
          <option value="duracao">Duração</option>
          <option value="frp_medio">FRP médio</option>
          <option value="precipitacao_media">Precipitação média</option>
          <option value="n_dias_sem_chuva_media">Dias sem chuva (média)</option>
          <option value="risco_fogo_medio">Risco de fogo (médio)</option>
        </select>
        <button type="button" className={`${controle} ml-auto cursor-pointer`} onClick={onVerTudo}>
          Ver tudo
        </button>
      </div>

      <ul className="m-0 flex-1 list-none overflow-y-auto p-0">
        {ordenados.map((p) => {
          const ativo = p.incendio_id === selecionado;
          return (
            <li
              key={p.incendio_id}
              ref={(el) => (refs.current[p.incendio_id] = el)}
              tabIndex={0}
              className={`cursor-pointer border-b border-l-4 border-linha px-4 py-2.5 hover:bg-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-vermelho ${
                ativo ? "border-l-vermelho bg-[#3a2a2d]" : "border-l-transparent"
              }`}
              onClick={() => onEscolher(p.incendio_id)}
              onKeyDown={(e) => e.key === "Enter" && onEscolher(p.incendio_id)}
              onMouseEnter={() => onHover(p.incendio_id)}
              onMouseLeave={() => onHover(null)}
            >
              <div className="flex justify-between gap-2">
                <span>Incêndio {p.incendio_id}</span>
                <small className="text-xs text-suave">{fmtData(p.inicio)}</small>
              </div>
              <small className="text-xs text-suave">
                {p.n_focos != null && `${fmt(p.n_focos)} focos · `}
                {fmt(p.frp_total)} MW · {fmt(p.area_km2, 1)} km²
              </small>

              {ativo && (
                <table className="mt-2 border-collapse text-sm">
                  <tbody>
                    <Linha k="Início" v={fmtData(p.inicio)} />
                    <Linha k="Fim" v={fmtData(p.fim)} />
                    <Linha k="Duração" v={fmtDuracao(p.duracao)} />
                    {p.n_focos != null && <Linha k="Focos" v={fmt(p.n_focos)} />}
                    <Linha k="FRP total" v={`${fmt(p.frp_total, 1)} MW`} />
                    <Linha k="FRP médio" v={`${fmt(p.frp_medio, 1)} MW`} />
                    <Linha k="Precipitação média" v={`${fmt(p.precipitacao_media, 2)} mm`} />
                    <Linha k="Dias sem chuva (média)" v={fmt(p.n_dias_sem_chuva_media, 1)} />
                    <Linha k="Risco de fogo (médio)" v={`${fmt(p.risco_fogo_medio * 100, 0)}%`} />
                    <Linha k="Área" v={`${fmt(p.area_km2, 2)} km²`} />
                  </tbody>
                </table>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Linha({ k, v }) {
  return (
    <tr>
      <td className="py-px pr-3 text-suave">{k}</td>
      <td className="py-px">{v}</td>
    </tr>
  );
}