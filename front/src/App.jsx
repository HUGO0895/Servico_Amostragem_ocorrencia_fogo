import { useEffect, useState } from "react";
import Lista from "./Lista.jsx";
import Mapa from "./Mapa.jsx";
import { fmt } from "./util.js";

const URL_LIMITE =
  "https://servicodados.ibge.gov.br/api/v3/malhas/municipios/1302405" +
  "?formato=application/vnd.geo+json&qualidade=intermediaria";
const URL_EVENTOS = "/api/eventos";

async function buscarJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} em ${url}`);
  return r.json();
}

function Total({ valor, rotulo }) {
  return (
    <div className="border-linha px-4 py-2.5 [&:not(:first-child)]:border-l">
      <b className="block text-xl font-semibold">{valor}</b>
      <span className="text-xs text-suave">{rotulo}</span>
    </div>
  );
}

export default function App() {
  const [limite, setLimite] = useState(null);
  const [eventos, setEventos] = useState(null);
  const [erro, setErro] = useState(null);
  const [selecionado, setSelecionado] = useState(null); 
  const [hover, setHover] = useState(null);             
  const [foco, setFoco] = useState(null);               

  useEffect(() => {
    buscarJson(URL_LIMITE).then(setLimite).catch((e) => setErro("Limite de Lábrea: " + e.message));
    buscarJson(URL_EVENTOS).then(setEventos).catch((e) => setErro("Incêndios: " + e.message + " (veja o terminal do Flask)"));
  }, []);

  const props = eventos ? eventos.features.map((f) => f.properties) : [];
  const soma = (k) => props.reduce((s, p) => s + (p[k] || 0), 0);
  const temFocos = props.some((p) => p.n_focos != null);

 
  const escolherNaLista = (id) => {
    setSelecionado(id);
    setFoco({ id, n: Date.now() });
  };
 
  const escolherNoMapa = (id) => setSelecionado(id);
  const verTudo = () => {
    setSelecionado(null);
    setFoco({ id: null, n: Date.now() });
  };

  return (
    <div className="flex h-full flex-col-reverse md:flex-row">
      <aside className="flex h-[42%] w-full shrink-0 flex-col border-t border-linha bg-painel md:h-full md:w-[340px] md:border-r md:border-t-0">
        <header className="border-b border-linha px-4 pb-3 pt-4">
          <h1 className="text-lg font-semibold">Incêndios em Lábrea</h1>
          <p className="text-sm text-suave">Município do AMAZONAS(AM)</p>
        </header>

        <div className="grid grid-cols-3 border-b border-linha">
          <Total valor={eventos ? fmt(props.length) : "–"} rotulo="Incêndios" />
          <Total
            valor={eventos ? fmt(soma(temFocos ? "n_focos" : "frp_total")) : "–"}
            rotulo={temFocos ? "Focos" : "MW (FRP)"}
          />
          <Total valor={eventos ? fmt(soma("area_km2"), 1) : "–"} rotulo="Km²" />
        </div>

        <Lista
          eventos={props}
          selecionado={selecionado}
          onEscolher={escolherNaLista}
          onHover={setHover}
          onVerTudo={verTudo}
        />
      </aside>

      <main className="relative min-h-0 flex-1">
        {erro && (
          <div className="absolute left-1/2 top-3 z-[1000] max-w-[90%] -translate-x-1/2 rounded-md bg-[#7a1f1f] px-3.5 py-2 text-sm text-white">
            {erro}
          </div>
        )}
        <Mapa
          limite={limite}
          eventos={eventos}
          selecionado={selecionado}
          hover={hover}
          foco={foco}
          onEscolher={escolherNoMapa}
        />
      </main>
    </div>
  );
}