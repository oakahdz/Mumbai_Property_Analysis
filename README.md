# Mumbai Property Analysis

An interactive map of Mumbai property listings that lets buyers compare prices by neighbourhood.

I collected listings from major property websites, added map coordinates to each one, and stored them in a database. The app then shows every property on a map so you can see prices across neighbourhoods and compare properties side by side.

## Features

- **Interactive map** of residential, villa and commercial properties, with marker clustering so the map stays fast
- **Search** by project name or location, and **filter** by property type and price range
- **Property details** in each map popup: type, BHK, price, area and price per square foot
- **Compare properties:** tick several properties on the map and see them side by side in a comparison table
- **Heatmap-ready data** (`properties_ready_for_heatmap.json`) for showing where prices are higher or lower across the city

## How it works

| Part | What it does | Files |
|---|---|---|
| Data | Scraped listings with map coordinates (geocoded) | `server/data/*.json` |
| Database | Loads the listings into SQLite with indexes on type, location and price | `server/migrate.cjs`, `server/properties.db` |
| API | Express server that returns properties filtered by type, search text and price | `server/server.cjs` |
| Front end | React app with a Leaflet map, filters and the comparison table | `src/App.jsx` |

## Built with

- React and Vite
- Leaflet, react-leaflet, leaflet.markercluster and leaflet.heat
- Node.js, Express and SQLite

## How to run it

You need Node.js installed.

```bash
npm install

# Build the database and start the API server (port 3001)
npm start

# In a second terminal, start the front end
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

## Author

Shayaan Doshi
