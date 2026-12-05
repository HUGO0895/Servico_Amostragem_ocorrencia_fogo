import geopandas as geo
import pandas as pd
from pathlib import Path
from config import CRS_MAPA, CRS_METROS, DISTANCIA_MAXIMA_METROS


def fornecerEvento():
    caminho = Path(__file__).resolve().parents[1] / "dados" / "focos_fabrea_amazonas_202610.csv"

    df = pd.read_csv(caminho, sep=";", encoding="utf-8-sig")
    df["data_hora_gmt"] = pd.to_datetime(df["data_hora_gmt"])

    g = geo.GeoDataFrame(
        df,
        geometry=geo.points_from_xy(df["lon"], df["lat"]),
        crs=CRS_MAPA,
    ).to_crs(CRS_METROS)

    resumo = df.groupby("evento_id").agg(
        inicio=("data_hora_gmt", "min"),
        fim=("data_hora_gmt", "max"),
        n_focos=("frp", "size"),
        frp_total=("frp", "sum"),
        frp_max=("frp", "max"),
    )
    resumo["duracao_h"] = (resumo["fim"] - resumo["inicio"]).dt.total_seconds() / 3600
    resumo["inicio"] = resumo["inicio"].astype(str)
    resumo["fim"] = resumo["fim"].astype(str)

    eventos = (
        g[["evento_id", "geometry"]]
        .assign(geometry=g.buffer(DISTANCIA_MAXIMA_METROS / 2))
        .dissolve(by="evento_id")
    )
    eventos["area_km2"] = eventos.area / 1e6

    eventos = eventos.join(resumo).reset_index().to_crs(CRS_MAPA)
    return eventos.to_json()