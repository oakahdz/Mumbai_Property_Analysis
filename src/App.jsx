import { useState, useRef, useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import villasData from "./data/properties_ready_for_heatmap.json";
import flatsData from "./data/properties_flat_geocoded.json";
import commercialData from "./data/commercial_properties_geocoded.json";

import "leaflet/dist/leaflet.css";
import './App.css';

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function MapContent({ properties, getMarkerIcon }) {
  const map = useMap();
  const clustersRef = useRef(null);

  useEffect(() => {
    if (!map) return;

    // Remove old cluster group
    if (clustersRef.current) {
      map.removeLayer(clustersRef.current);
    }

    // Create new cluster group
    const markerClusterGroup = L.markerClusterGroup();

    properties.forEach(p => {
      const marker = L.marker([p.latitude, p.longitude], {
        icon: getMarkerIcon(p.property_type)
      });

      const popupContent = `
        <div style="width: 250px; font-size: 13px;">
          <h3 style="margin: 0 0 8px 0; font-size: 15px;">${p.project_name}</h3>
          <p style="margin: 4px 0;"><b>Type:</b> ${p.property_type}</p>
          ${p.bhk ? `<p style="margin: 4px 0;"><b>BHK:</b> ${p.bhk}</p>` : ''}
          <p style="margin: 4px 0;"><b>Price:</b> ₹${p.price.toLocaleString()}</p>
          <p style="margin: 4px 0;"><b>Area:</b> ${p.area_sqft} sqft</p>
          <p style="margin: 4px 0;"><b>Price/sqft:</b> ₹${Math.round(p.price_per_sqft)}</p>
          <p style="margin: 8px 0 0 0; color: #666;"><b>Location:</b> ${p.location}</p>
        </div>
      `;

      marker.bindPopup(popupContent);
      markerClusterGroup.addLayer(marker);
    });

    map.addLayer(markerClusterGroup);
    clustersRef.current = markerClusterGroup;

    return () => {
      if (clustersRef.current) {
        map.removeLayer(clustersRef.current);
      }
    };
  }, [map, properties, getMarkerIcon]);

  return null;
}

export default function App() {
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const villas = villasData.data?.properties || [];
  const flats = flatsData.data?.properties || [];
  const commercial = commercialData.data?.properties || [];

  let properties = [];
  if (filterType === 'villas') {
    properties = villas;
  } else if (filterType === 'flats') {
    properties = flats;
  } else if (filterType === 'commercial') {
    properties = commercial;
  } else {
    properties = [...villas, ...flats, ...commercial];
  }

  // Filter by search query
  properties = properties.filter(p => {
    const matchesSearch = 
      p.project_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  // Mumbai bounds (approx)
  const mumbaiBounds = [
    [18.8, 72.7],
    [19.5, 73.0]
  ];

  const getMarkerIcon = (propertyType) => {
    if (propertyType === 'Villa') {
      return new L.Icon({
        iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });
    } else if (propertyType === 'Flat') {
      return new L.Icon({
        iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });
    } else {
      return new L.Icon({
        iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <div style={{
        padding: '15px 20px',
        backgroundColor: '#f5f5f5',
        borderBottom: '2px solid #ddd',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        zIndex: 1000
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
          <label style={{ 
            fontSize: '14px', 
            fontWeight: '600', 
            color: '#333',
            marginRight: '10px'
          }}>
            Property Type:
          </label>
          <select 
            value={filterType} 
            onChange={(e) => setFilterType(e.target.value)}
            style={{
              padding: '10px 15px',
              borderRadius: '6px',
              border: '2px solid #aa3bff',
              backgroundColor: '#fff',
              color: '#333',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            <option value="all">All Properties ({villas.length + flats.length + commercial.length})</option>
            <option value="villas">Villas ({villas.length})</option>
            <option value="flats">Flats ({flats.length})</option>
            <option value="commercial">Commercial ({commercial.length})</option>
          </select>

          <input
            type="text"
            placeholder="Search by name or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: '10px 15px',
              borderRadius: '6px',
              border: '2px solid #ddd',
              backgroundColor: '#fff',
              color: '#333',
              fontSize: '14px',
              minWidth: '200px',
              transition: 'all 0.3s ease'
            }}
            onFocus={(e) => e.target.style.borderColor = '#aa3bff'}
            onBlur={(e) => e.target.style.borderColor = '#ddd'}
          />

          <span style={{
            fontSize: '13px',
            color: '#666',
            marginLeft: 'auto',
            padding: '8px 12px',
            backgroundColor: '#e8e8e8',
            borderRadius: '4px'
          }}>
            Showing {properties.length} properties
          </span>
        </div>
      </div>

      <MapContainer
        center={[19.076, 72.8777]}
        zoom={11}
        maxZoom={16}
        minZoom={10}
        maxBounds={mumbaiBounds}
        maxBoundsViscosity={1.0}
        style={{ flex: 1, width: '100%' }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapContent properties={properties} getMarkerIcon={getMarkerIcon} />
      </MapContainer>
    </div>
  );
}
