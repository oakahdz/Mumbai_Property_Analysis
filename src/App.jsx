import { useState, useRef, useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { useMemo } from "react";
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

function MapContent({ properties, getMarkerIcon, selectedProperties, onSelectProperty }) {
  const map = useMap();
  const clustersRef = useRef(null);

  useEffect(() => {
    if (!map) return;

    if (clustersRef.current) {
      map.removeLayer(clustersRef.current);
    }

    const markerClusterGroup = L.markerClusterGroup();

    properties.forEach(p => {
      const key = `${p.property_type}-${p.id}`;
      const isSelected = selectedProperties.has(key);
      
      const marker = L.marker([p.latitude, p.longitude], {
        icon: getMarkerIcon(p.property_type, isSelected)
      });

      const popupContent = `
        <div style="width: 280px; font-size: 13px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <h3 style="margin: 0; font-size: 15px;">${p.project_name}</h3>
            <input type="checkbox" id="select-${key}" ${isSelected ? 'checked' : ''} style="width: 18px; height: 18px; cursor: pointer;" />
          </div>
          <p style="margin: 4px 0;"><b>Type:</b> ${p.property_type}</p>
          ${p.bhk ? `<p style="margin: 4px 0;"><b>BHK:</b> ${p.bhk}</p>` : ''}
          <p style="margin: 4px 0;"><b>Price:</b> ₹${p.price.toLocaleString()}</p>
          <p style="margin: 4px 0;"><b>Area:</b> ${p.area_sqft} sqft</p>
          <p style="margin: 4px 0;"><b>Price/sqft:</b> ₹${Math.round(p.price_per_sqft)}</p>
          <p style="margin: 8px 0 0 0; color: #666;"><b>Location:</b> ${p.location}</p>
        </div>
      `;

      marker.bindPopup(popupContent);
      marker.on('popupopen', () => {
        setTimeout(() => {
          const checkbox = document.getElementById(`select-${key}`);
          if (checkbox) {
            checkbox.addEventListener('change', () => {
              onSelectProperty(p);
            });
          }
        }, 0);
      });

      markerClusterGroup.addLayer(marker);
    });

    map.addLayer(markerClusterGroup);
    clustersRef.current = markerClusterGroup;

    return () => {
      if (clustersRef.current) {
        map.removeLayer(clustersRef.current);
      }
    };
  }, [map, properties, getMarkerIcon, selectedProperties, onSelectProperty]);

  return null;
}

function ComparisonModal({ selectedProperties, onClose, allPropertiesMap, onRemoveProperty }) {
  if (selectedProperties.size === 0) return null;

  const properties = Array.from(selectedProperties).map(key => allPropertiesMap[key]).filter(Boolean);

  if (properties.length === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000
    }}>
      <div style={{
        backgroundColor: '#fff',
        borderRadius: '12px',
        padding: '20px',
        maxWidth: '95vw',
        maxHeight: '85vh',
        overflowY: 'auto',
        boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', color: '#333' }}>
            Property Comparison ({properties.length} selected)
          </h2>
          <button 
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#666'
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ overflowX: 'auto', flex: 1 }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '13px'
          }}>
            <thead>
              <tr style={{ backgroundColor: '#f5f5f5', borderBottom: '2px solid #ddd' }}>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#333' }}>Property</th>
                {properties.map((p, idx) => (
                  <th key={idx} style={{ padding: '12px', textAlign: 'center', fontWeight: '600', color: '#333', minWidth: '150px' }}>
                    <div style={{ maxWidth: '150px', wordWrap: 'break-word' }}>{p.project_name}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px', fontWeight: '600', backgroundColor: '#f9f9f9' }}>Type</td>
                {properties.map((p, idx) => (
                  <td key={idx} style={{ padding: '12px', textAlign: 'center' }}>{p.property_type}</td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px', fontWeight: '600', backgroundColor: '#f9f9f9' }}>Location</td>
                {properties.map((p, idx) => (
                  <td key={idx} style={{ padding: '12px', textAlign: 'center', fontSize: '12px' }}>{p.location}</td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px', fontWeight: '600', backgroundColor: '#f9f9f9' }}>Price</td>
                {properties.map((p, idx) => (
                  <td key={idx} style={{ padding: '12px', textAlign: 'center', color: '#d63031', fontWeight: '600' }}>
                    ₹{p.price.toLocaleString()}
                  </td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px', fontWeight: '600', backgroundColor: '#f9f9f9' }}>Price (Cr)</td>
                {properties.map((p, idx) => (
                  <td key={idx} style={{ padding: '12px', textAlign: 'center' }}>₹{p.price_cr}</td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px', fontWeight: '600', backgroundColor: '#f9f9f9' }}>Area (sqft)</td>
                {properties.map((p, idx) => (
                  <td key={idx} style={{ padding: '12px', textAlign: 'center' }}>{p.area_sqft}</td>
                ))}
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px', fontWeight: '600', backgroundColor: '#f9f9f9' }}>Price/sqft</td>
                {properties.map((p, idx) => (
                  <td key={idx} style={{ padding: '12px', textAlign: 'center' }}>₹{Math.round(p.price_per_sqft)}</td>
                ))}
              </tr>
              {properties.some(p => p.bhk) && (
                <tr style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '12px', fontWeight: '600', backgroundColor: '#f9f9f9' }}>BHK</td>
                  {properties.map((p, idx) => (
                    <td key={idx} style={{ padding: '12px', textAlign: 'center' }}>{p.bhk || '-'}</td>
                  ))}
                </tr>
              )}
              <tr style={{ borderBottom: '1px solid #eee', backgroundColor: '#fafafa' }}>
                <td style={{ padding: '12px', fontWeight: '600', backgroundColor: '#f9f9f9' }}>Action</td>
                {properties.map((p, idx) => (
                  <td key={idx} style={{ padding: '12px', textAlign: 'center' }}>
                    <button
                      onClick={() => onRemoveProperty(p)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '4px',
                        border: '1px solid #ff6b6b',
                        backgroundColor: '#ffe0e0',
                        color: '#d63031',
                        fontSize: '12px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.backgroundColor = '#ff6b6b';
                        e.target.style.color = '#fff';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.backgroundColor = '#ffe0e0';
                        e.target.style.color = '#d63031';
                      }}
                    >
                      ✕ Remove
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'flex-end', borderTop: '1px solid #eee', paddingTop: '20px' }}>
          <button 
            onClick={onClose}
            style={{
              padding: '10px 20px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: '#aa3bff',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#8822dd'}
            onMouseLeave={(e) => e.target.style.backgroundColor = '#aa3bff'}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProperties, setSelectedProperties] = useState(new Set());
  const [showComparison, setShowComparison] = useState(false);
  const [allProperties, setAllProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch properties from API
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        const response = await fetch('http://localhost:3001/api/properties?limit=1000');
        if (!response.ok) throw new Error('Failed to fetch properties');
        const data = await response.json();
        setAllProperties(data.data || []);
      } catch (err) {
        console.error('Error fetching properties:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, []);

  // Create a map of all properties for lookup
  const allPropertiesMap = useMemo(() => {
  const map = {};

  allProperties.forEach((p) => {
    map[`${p.property_type}-${p.id}`] = p;
  });

  return map;
}, [allProperties]);

  let properties = [];
  if (filterType === 'villas') {
    properties = allProperties.filter(p => p.property_type === 'Villa');
  } else if (filterType === 'flats') {
    properties = allProperties.filter(p => p.property_type === 'Flat');
  } else if (filterType === 'commercial') {
    properties = allProperties.filter(p => p.property_type === 'Office Space');
  } else {
    properties = allProperties;
  }

  // Filter by search query
  properties = properties.filter(p => {
    const matchesSearch = 
      p.project_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const handleSelectProperty = (property) => {
    const key = `${property.property_type}-${property.id}`;
    const newSelected = new Set(selectedProperties);
    if (newSelected.has(key)) {
      newSelected.delete(key);
    } else {
      newSelected.add(key);
    }
    setSelectedProperties(newSelected);
  };

  const handleRemoveProperty = (property) => {
    const key = `${property.property_type}-${property.id}`;
    const newSelected = new Set(selectedProperties);
    newSelected.delete(key);
    setSelectedProperties(newSelected);
  };

  // Mumbai bounds (approx)
  const mumbaiBounds = [
    [18.8, 72.7],
    [20.5, 74.0]
  ];

  const getMarkerIcon = (propertyType, isSelected = false) => {
    let baseUrl;
    if (propertyType === 'Villa') {
      baseUrl = "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png";
    } else if (propertyType === 'Flat') {
      baseUrl = "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png";
    } else {
      baseUrl = "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png";
    }

    return new L.Icon({
      iconUrl: baseUrl,
      shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
      iconSize: isSelected ? [35, 56] : [25, 41],
      iconAnchor: isSelected ? [17, 56] : [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
      className: isSelected ? 'selected-marker' : ''
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {loading && (
        <div style={{
          padding: '20px',
          backgroundColor: '#f0f0f0',
          textAlign: 'center',
          color: '#666',
          fontWeight: '600'
        }}>
          Loading properties from database...
        </div>
      )}
      
      {error && (
        <div style={{
          padding: '20px',
          backgroundColor: '#ffe0e0',
          color: '#d63031',
          textAlign: 'center',
          fontWeight: '600',
          borderBottom: '2px solid #d63031'
        }}>
          Error: {error} - Make sure the server is running on port 3001
        </div>
      )}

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
            disabled={loading}
            style={{
              padding: '10px 15px',
              borderRadius: '6px',
              border: '2px solid #aa3bff',
              backgroundColor: '#fff',
              color: '#333',
              fontSize: '14px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.6 : 1,
              transition: 'all 0.3s ease'
            }}
          >
            <option value="all">All Properties ({allProperties.length})</option>
            <option value="villas">Villas ({allProperties.filter(p => p.property_type === 'Villa').length})</option>
            <option value="flats">Flats ({allProperties.filter(p => p.property_type === 'Flat').length})</option>
            <option value="commercial">Commercial ({allProperties.filter(p => p.property_type === 'Office Space').length})</option>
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

          {selectedProperties.size > 0 && (
            <button
              onClick={() => setShowComparison(true)}
              style={{
                padding: '10px 20px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#aa3bff',
                color: '#fff',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => e.target.style.backgroundColor = '#8822dd'}
              onMouseLeave={(e) => e.target.style.backgroundColor = '#aa3bff'}
            >
              📊 Compare ({selectedProperties.size})
            </button>
          )}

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

        <MapContent 
          properties={properties} 
          getMarkerIcon={getMarkerIcon}
          selectedProperties={selectedProperties}
          onSelectProperty={handleSelectProperty}
        />
      </MapContainer>

      {showComparison && (
        <ComparisonModal 
          selectedProperties={selectedProperties}
          onClose={() => setShowComparison(false)}
          allPropertiesMap={allPropertiesMap}
          onRemoveProperty={handleRemoveProperty}
        />
      )}
    </div>
  );
}
