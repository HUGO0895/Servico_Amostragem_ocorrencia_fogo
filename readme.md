# Serviço de Amostragem de Ocorrência de Fogo

MVP de um serviço de consulta de ocorrências de fogo no Brasil. Em vez de tratar cada
**foco de calor** como um ponto isolado (e contar pontos), o projeto propõe uma nova
representação: o **incêndio**, um polígono que agrupa focos próximos no espaço e no
tempo e traz atributos próprios (início, fim, duração, número de focos, FRP, médias de
precipitação, dias sem chuva e risco de fogo, e área).

- **Recorte do MVP:** município de **Lábrea (AM)**, mês de **outubro de 2026**.
- **Fonte dos dados:** [INPE – Portal de Queimadas](https://data.inpe.br/queimadas/) (focos de calor, CSV mensal).
- **Limites municipais:** API de malhas do [IBGE](https://servicodados.ibge.gov.br/api/docs/malhas) (Lábrea e municípios vizinhos).

---

## 1. A proposta de representação

### Problema
Contar focos de calor é uma medida enganosa: um único fogo grande, visto por vários pixels
e várias passagens de satélite, vira dezenas de "ocorrências", e dois fogos pequenos
distantes valem o mesmo que dois pixels do mesmo fogo.

### Solução: incêndio
Um **incêndio** é o conjunto de focos ligados em cadeia por proximidade no espaço **e** no tempo.

**Critérios de agrupamento**

1. **Espaço:** cada foco recebe um círculo de raio `DISTANCIA_MAXIMA_METROS / 2`
   (aproxima o pixel do satélite). Dois focos são vizinhos se os círculos se tocam, ou seja,
   se estão a até `DISTANCIA_MAXIMA_METROS` um do outro.
2. **Tempo:** dois focos só são vizinhos se a diferença entre os horários de detecção é de
   no máximo `DISTANCIA_MAXIMA_HORAS`.
3. **Cadeia:** se A é vizinho de B e B é vizinho de C, os três pertencem ao mesmo incêndio,
   mesmo que A e C não sejam vizinhos entre si (componentes conexos).
4. **Geometria do incêndio:** a união (`dissolve`) dos círculos dos focos do incêndio.
5. **Filtro de qualidade:** são descartados focos sem `frp`, `precipitacao`,
   `numero_dias_sem_chuva` ou `risco_fogo`, e focos com `frp <= 0`.

Os valores dos limites ficam em `app/src/config.py`.

**Atributos de cada incêndio**

| Atributo | Descrição |
|---|---|
| `incendio_id` | Identificador do incêndio |
| `inicio` / `fim` | Primeira e última detecção |
| `duracao` | Fim menos início, em horas |
| `n_focos` | Quantidade de focos agrupados |
| `frp_total` / `frp_medio` | Soma e média da potência radiativa do fogo (MW) |
| `precipitacao_media` | Média da precipitação dos focos |
| `n_dias_sem_chuva_media` | Média do número de dias sem chuva dos focos |
| `risco_fogo_medio` | Média do risco de fogo dos focos |
| `area_km2` | Área do polígono (área de influência) |

---

## 2. Tecnologias

- **Back-end:** Python, Flask, GeoPandas, Pandas
- **Front-end:** React, Vite, Leaflet (react-leaflet), Tailwind CSS
- **Dados:** INPE (focos), IBGE (limites municipais)

---

## 3. Como rodar

### Requisitos
- Python 3.10+
- Node.js 18+

### Back-end

**1. Criar e ativar o ambiente virtual e instalar as dependências**

Linux / macOS:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Windows (PowerShell):

```powershell
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Windows (Prompt de Comando):

```bat
python -m venv venv
venv\Scripts\activate.bat
pip install -r requirements.txt
```

> No PowerShell, se aparecer um erro de política de execução, rode uma vez:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

**2. Subir o Flask** (a partir da raiz do projeto)

Linux / macOS:

```bash
python3 app/src/app.py
```

Windows:

```bat
python app\src\app.py
```

A API fica em `http://127.0.0.1:5000/api/eventos`.

### Front-end

Em outro terminal (os comandos são iguais no Linux, macOS e Windows):

```bash
cd front
npm install
npm run dev
```

Abra o endereço mostrado pelo Vite (normalmente `http://localhost:5173`). O Vite repassa
as chamadas `/api/*` para o Flask (veja `vite.config.js`).

---

## 4. O mapa

- Mapa de ruas ou satélite exibido **somente dentro de Lábrea**; fora dela fica em branco,
  com a divisa e o nome dos municípios vizinhos. A navegação é travada nessa visão.
- Incêndios desenhados em vermelho; o incêndio selecionado ganha contorno branco.
- Aba lateral com totais, ordenação (início, FRP, nº de focos, área, duração) e detalhes de
  cada incêndio, sem precisar clicar no mapa. Clicar na lista aproxima o mapa do incêndio, e
  clicar no mapa seleciona o incêndio na lista.

---

## 5. Modelagem do banco de dados

### Modelo conceitual

![Modelo conceitual](modelagem/Conceitual_1.png)

### Modelo lógico

![Modelo lógico](modelagem/Logico_ic.png)