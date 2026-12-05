import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  MapContainer, TileLayer, LayersControl, ScaleControl,
  GeoJSON, Marker, Pane, Tooltip, useMap, useMapEvents,
} from "react-leaflet";

const ESTILO = { color: "#e00000", weight: 1.5, fillColor: "#e00000", fillOpacity: 0.6 };
const ESTILO_HOVER = { ...ESTILO, weight: 3, fillOpacity: 0.85 };
const ESTILO_SEL = { color: "#ffffff", weight: 4, fillColor: "#e00000", fillOpacity: 0.9 };



const IBGE = "https://servicodados.ibge.gov.br/api";
const UFS = [13, 12, 11];          // AM, AC e RO
const COD_LABREA = "1302405";

const ok = (r) => {
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
};

async function carregarVizinhos() {
  const partes = await Promise.all(
    UFS.map(async (uf) => {
      const [malha, nomes] = await Promise.all([
        fetch(`${IBGE}/v3/malhas/estados/${uf}?intrarregiao=municipio&qualidade=minima&formato=application/vnd.geo+json`).then(ok),
        fetch(`${IBGE}/v1/localidades/estados/${uf}/municipios`).then(ok),
      ]);
      const porCodigo = Object.fromEntries(nomes.map((m) => [String(m.id), m.nome]));
      return malha.features.map((f) => ({
        ...f,
        properties: { ...f.properties, nome: porCodigo[String(f.properties.codarea)] },
      }));
    })
  );
  return {
    type: "FeatureCollection",
    features: partes.flat().filter((f) => String(f.properties.codarea) !== COD_LABREA),
  };
}


function dentro(lng, lat, anel) {
  let d = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i];
    const [xj, yj] = anel[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}

const aneisDe = (f) =>
  (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p[0]);


function calcularRotulos(dados, visao) {
  const rotulos = [];
  dados.features.forEach((f) => {
    const b = L.geoJSON(f).getBounds();
    if (!b.intersects(visao)) return;
    const s = Math.max(b.getSouth(), visao.getSouth());
    const n = Math.min(b.getNorth(), visao.getNorth());
    const w = Math.max(b.getWest(), visao.getWest());
    const e = Math.min(b.getEast(), visao.getEast());
    const cLat = (s + n) / 2;
    const cLng = (w + e) / 2;
    const aneis = aneisDe(f);
    let melhor = null;
    let dMelhor = Infinity;
    const N = 14;
    for (let i = 0; i <= N; i++) {
      for (let k = 0; k <= N; k++) {
        const lat = s + (n - s) * (0.1 + (0.8 * i) / N);
        const lng = w + (e - w) * (0.1 + (0.8 * k) / N);
        if (!aneis.some((a) => dentro(lng, lat, a))) continue;
        const d = (lat - cLat) ** 2 + (lng - cLng) ** 2;
        if (d < dMelhor) { dMelhor = d; melhor = [lat, lng]; }
      }
    }
    if (melhor) rotulos.push({ id: f.properties.codarea, nome: f.properties.nome, pos: melhor });
  });
  return rotulos;
}

const ESTILO_ROTULO =
  "position:absolute;transform:translate(-50%,-50%);white-space:nowrap;pointer-events:none;" +
  "font:600 12px system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#6b7580";

function Vizinhos({ dados, visao }) {
  const rotulos = useMemo(
    () => (dados && visao ? calcularRotulos(dados, visao) : []),
    [dados, visao]
  );
  return (
    <>
      {dados && (
        <Pane name="vizinhos" style={{ zIndex: 150, pointerEvents: "none" }}>
          <GeoJSON data={dados} style={{ color: "#b8bec5", weight: 1, fillColor: "#ffffff", fillOpacity: 1 }} />
        </Pane>
      )}
      {rotulos.map((r) => (
        <Marker
          key={r.id}
          position={r.pos}
          interactive={false}
          icon={L.divIcon({
            className: "rotulo-vizinho",
            html: `<span style="${ESTILO_ROTULO}">${r.nome}</span>`,
            iconSize: [0, 0],
          })}
        />
      ))}
    </>
  );
}


function aneisExternos(geo) {
  const feats = geo.type === "FeatureCollection" ? geo.features : [geo];
  const aneis = [];
  feats.forEach((f) => {
    const g = f.geometry || f;
    const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    polys.forEach((p) => aneis.push(p[0].map(([lng, lat]) => [lat, lng])));
  });
  return aneis;
}


function Recorte({ limite }) {
  const mapa = useMap();
  const aplicar = () => {
    const d = aneisExternos(limite)
      .map((a) => "M" + a.map((c) => {
        const q = mapa.latLngToLayerPoint(c);
        return q.x.toFixed(1) + " " + q.y.toFixed(1);
      }).join("L") + "Z")
      .join("");
    const css = `path(evenodd, "${d}")`;
    mapa.getPane("tilePane").style.clipPath = css;
    mapa.getPane("overlayPane").style.clipPath = css;
  };
  useMapEvents({ zoom: aplicar, viewreset: aplicar, zoomend: aplicar, moveend: aplicar, resize: aplicar });
  useEffect(() => { aplicar(); }, [limite]);
  return null;
}


function Camera({ limite, eventos, foco, onVisao }) {
  const mapa = useMap();

  useEffect(() => {
    const ajustar = () => {
      mapa.setMaxBounds(null);
      mapa.setMinZoom(0);
      mapa.fitBounds(L.geoJSON(limite).getBounds(), { animate: false });
      mapa.setMinZoom(mapa.getZoom());       
      mapa.setMaxBounds(mapa.getBounds());    
      onVisao(mapa.getBounds());
    };
    ajustar();
    mapa.on("resize", ajustar);
    return () => mapa.off("resize", ajustar);
  }, [limite]);

  useEffect(() => {
    if (!foco) return;
    if (foco.id == null) {
      mapa.fitBounds(L.geoJSON(limite).getBounds());
      return;
    }
    const f = eventos?.features.find((x) => x.properties.incendio_id === foco.id);
    if (f) mapa.fitBounds(L.geoJSON(f).getBounds(), { maxZoom: 12, padding: [60, 60] });
  }, [foco]);

  return null;
}

export default function Mapa({ limite, eventos, selecionado, hover, foco, onEscolher }) {
  const refs = useRef({});
  const [visao, setVisao] = useState(null);
  const [vizinhos, setVizinhos] = useState(null);

  useEffect(() => {
    carregarVizinhos().then(setVizinhos).catch((e) => console.warn("Municípios vizinhos:", e.message));
  }, []);

  const estiloDe = (id) =>
    id === selecionado ? ESTILO_SEL : id === hover ? ESTILO_HOVER : ESTILO;

 
  useEffect(() => {
    if (selecionado != null) refs.current[selecionado]?.bringToFront();
  }, [selecionado, eventos]);

  return (
    <MapContainer
      center={[-7.2589, -64.7978]}
      zoom={7}
      zoomSnap={0.25}
      zoomAnimation={false}
      maxBoundsViscosity={1.0}
      className="absolute inset-0"
      style={{ background: "#ffffff" }}
    >
      <LayersControl position="topright">
        <LayersControl.BaseLayer checked name="Ruas">
          <TileLayer maxZoom={19} attribution="© OpenStreetMap"
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        </LayersControl.BaseLayer>
        <LayersControl.BaseLayer name="Satélite">
          <TileLayer maxZoom={18} attribution="Imagery © Esri"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
        </LayersControl.BaseLayer>
      </LayersControl>
      <ScaleControl imperial={false} />

      {limite && <Recorte limite={limite} />}
      {limite && <Camera limite={limite} eventos={eventos} foco={foco} onVisao={setVisao} />}
      <Vizinhos dados={vizinhos} visao={visao} />

      {eventos && eventos.features.map((f) => {
        const id = f.properties.incendio_id;
        return (
          <GeoJSON
            key={id}
            ref={(layer) => { refs.current[id] = layer; }}
            data={f}
            style={() => estiloDe(id)}
            eventHandlers={{ click: () => onEscolher(id) }}
          >
            <Tooltip sticky>Incêndio {id}</Tooltip>
          </GeoJSON>
        );
      })}

      
      {limite && (
        <Pane name="contorno" style={{ zIndex: 450, pointerEvents: "none" }}>
          <GeoJSON data={limite} style={{ color: "#ffffff", weight: 5, fill: false }} />
          <GeoJSON data={limite} style={{ color: "#1f252b", weight: 2, fill: false }} />
        </Pane>
      )}
    </MapContainer>
  );
}