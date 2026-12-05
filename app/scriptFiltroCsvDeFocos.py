import pandas as pd
import geopandas as gp
import app.src.config as config

df = pd.read_csv("./dados/focos_mensal_br_202610.csv")
df=df[df["municipio"]=="LÁBREA"]
v = df.dropna(subset=["frp", "precipitacao", "numero_dias_sem_chuva", "risco_fogo"])
v = v[v["frp"] > 0].copy()
v["data_hora_gmt"] = pd.to_datetime(v["data_hora_gmt"])     
v = v.reset_index(drop=True)                              

g = gp.GeoDataFrame(
    v,
    geometry=gp.points_from_xy(v["lon"], v["lat"]),
    crs=config.CRS_MAPA
).to_crs(config.CRS_METROS)

D = config.DISTANCIA_MAXIMA_METROS
H = pd.Timedelta(hours=config.DISTANCIA_MAXIMA_HORAS)      

poligonos = g[["data_hora_gmt", "geometry"]].copy()
poligonos["geometry"] = g.buffer(D / 2)

pares = gp.sjoin(poligonos, poligonos, predicate="intersects")
pares = pares[(pares["data_hora_gmt_left"] - pares["data_hora_gmt_right"]).abs() <= H]


rotulo = pd.Series(g.index, index=g.index)

while True:
    novo = pares["index_right"].map(rotulo).groupby(level=0).min()
    novo = novo.map(novo)                                 
    if novo.equals(rotulo):
        break
    rotulo = novo

v["incendio_id"] = pd.factorize(rotulo)[0] + 1
v = v.sort_values(["incendio_id", "data_hora_gmt"])
v.to_csv("./dados/focos_fabrea_amazonas_202610.csv", index=False, sep=";", encoding="utf-8-sig")
