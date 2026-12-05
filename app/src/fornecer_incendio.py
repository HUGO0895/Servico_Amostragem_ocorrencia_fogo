import geopandas as geo
import pandas as pd
from pathlib import Path
from config import CRS_MAPA, CRS_METROS, DISTANCIA_MAXIMA_METROS


def fornecerIncendio():
    caminho = Path(__file__).resolve().parents[1] / "dados" / "focos_fabrea_amazonas_202610.csv"

    df = pd.read_csv(caminho, sep=";", encoding="utf-8-sig")
   
    df = df.rename(columns={"evento_id": "incendio_id"})
    df["data_hora_gmt"] = pd.to_datetime(df["data_hora_gmt"])

    g = geo.GeoDataFrame(
        df,
        geometry=geo.points_from_xy(df["lon"], df["lat"]),
        crs=CRS_MAPA,
    ).to_crs(CRS_METROS)

    resumo = df.groupby("incendio_id").agg(
        inicio=("data_hora_gmt", "min"),
        fim=("data_hora_gmt", "max"),
        n_focos=("frp", "size"),
        precipitacao_media=("precipitacao", "mean"),
        frp_medio=("frp", "mean"),
        frp_total=("frp", "sum"),
        n_dias_sem_chuva_media=("numero_dias_sem_chuva","mean"),
        risco_fogo_medio=("risco_fogo","mean")

    )
    resumo["duracao"] = (resumo["fim"] - resumo["inicio"]).dt.total_seconds() / 3600  # em horas
    resumo["inicio"] = resumo["inicio"].astype(str)
    resumo["fim"] = resumo["fim"].astype(str)

    incendios = (
        g[["incendio_id", "geometry"]]
        .assign(geometry=g.buffer(DISTANCIA_MAXIMA_METROS / 2))
        .dissolve(by="incendio_id")
    )
    incendios["area_km2"] = incendios.area / 1e6

    incendios = (
        incendios.join(resumo)
        .reset_index()
        .to_crs(CRS_MAPA)
    )
    return incendios.to_json()