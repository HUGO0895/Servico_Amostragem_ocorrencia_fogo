# Queimadas em Lábrea (React + Leaflet + Tailwind)

## Rodar
1. Deixe o Flask rodando na porta 5000 (rota `/api/eventos`):
   `python3 app/src/app.py`
2. Neste diretório (precisa de Node):
   ```
   npm install
   npm run dev
   ```
3. Abra o endereço que o Vite mostrar (normalmente http://localhost:5173).

O Vite repassa `/api/*` para o Flask (ver `vite.config.js`).

## Estrutura
- `src/App.jsx`   estado e busca de dados (limite do IBGE + `/api/eventos`)
- `src/Lista.jsx` aba lateral: ordenar, selecionar, detalhes
- `src/Mapa.jsx`  mapa Leaflet, recorte no formato de Lábrea, áreas vermelhas
- `src/util.js`   formatação de números, datas e duração
- `tailwind.config.js` cores do tema (painel, linha, suave, texto, vermelho)
