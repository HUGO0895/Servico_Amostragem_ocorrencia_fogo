import { useEffect, useRef, useState } from "react";
import { fmt, fmtData, fmtDuracao } from "./util.js";

const controle = "rounded border border-linha bg-hover px-2 py-1 text-texto";

export default function Lista({ eventos, selecionado, onEscolher, onHover, onVerTudo }) {
  const [ordem, setOrdem] = useState("inicio");
  const refs = useRef({});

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
          <option value="n_focos">Nº de focos</option>
          <option value="area_km2">Área</option>
          <option value="duracao_h">Duração</option>
        </select>
        <button type="button" className={`${controle} ml-auto cursor-pointer`} onClick={onVerTudo}>
          Ver tudo
        </button>
      </div>

      <ul className="m-0 flex-1 list-none overflow-y-auto p-0">
        {ordenados.map((p) => {
          const ativo = p.evento_id === selecionado;
          return (
            <li
              key={p.evento_id}
              ref={(el) => (refs.current[p.evento_id] = el)}
              tabIndex={0}
              className={`cursor-pointer border-b border-l-4 border-linha px-4 py-2.5 hover:bg-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-vermelho ${
                ativo ? "border-l-vermelho bg-[#3a2a2d]" : "border-l-transparent"
              }`}
              onClick={() => onEscolher(p.evento_id)}
              onKeyDown={(e) => e.key === "Enter" && onEscolher(p.evento_id)}
              onMouseEnter={() => onHover(p.evento_id)}
              onMouseLeave={() => onHover(null)}
            >
              <div className="flex justify-between gap-2">
                <span>Incêndio {p.evento_id}</span>
                <small className="text-xs text-suave">{fmtData(p.inicio)}</small>
              </div>
              <small className="text-xs text-suave">
                {fmt(p.n_focos)} focos · {fmt(p.frp_total)} MW · {fmt(p.area_km2, 1)} km²
              </small>

              {ativo && (
                <table className="mt-2 border-collapse text-sm">
                  <tbody>
                    <Linha k="Início" v={fmtData(p.inicio)} />
                    <Linha k="Fim" v={fmtData(p.fim)} />
                    <Linha k="Duração" v={fmtDuracao(p.duracao_h)} />
                    <Linha k="Focos" v={fmt(p.n_focos)} />
                    <Linha k="FRP total" v={`${fmt(p.frp_total, 1)} MW`} />
                    <Linha k="FRP máx." v={`${fmt(p.frp_max, 1)} MW`} />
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
