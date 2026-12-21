'use client';

import { useEffect, useMemo } from 'react';
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import type { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface FactoryPoint {
  name: string;
  address: string;
  lat?: number | null;
  lng?: number | null;
  kind: 'seller' | 'buyer';
}

interface FactoryMapProps {
  seller: FactoryPoint;
  buyer: FactoryPoint;
  distanceKm: number;
}

function FitFactories({ points }: { points: LatLngExpression[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length) map.fitBounds(points as [number, number][], { padding: [36, 36], maxZoom: 11 });
  }, [map, points]);
  return null;
}

export default function FactoryMap({ seller, buyer, distanceKm }: FactoryMapProps) {
  const locations = useMemo(() => [seller, buyer].filter(
    (point): point is FactoryPoint & { lat: number; lng: number } =>
      typeof point.lat === 'number' && typeof point.lng === 'number'
  ), [seller, buyer]);

  if (locations.length === 0) {
    return <div className="factory-map-empty">Add factory coordinates to show this route on the map.</div>;
  }

  const route = locations.map((point) => [point.lat, point.lng] as LatLngExpression);
  const center: LatLngExpression = route[0];

  return (
    <div className="factory-map-wrap">
      <MapContainer center={center} zoom={9} scrollWheelZoom={false} className="factory-map">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitFactories points={route} />
        {locations.length === 2 && <Polyline positions={route} pathOptions={{ color: '#397f75', weight: 3, dashArray: '7 8' }} />}
        {locations.map((point) => (
          <CircleMarker
            key={`${point.kind}-${point.name}`}
            center={[point.lat, point.lng]}
            radius={9}
            pathOptions={{ color: '#f8f6f1', weight: 2, fillColor: point.kind === 'seller' ? '#c2683a' : '#258f83', fillOpacity: 1 }}
          >
            <Popup>
              <strong>{point.kind === 'seller' ? 'Seller factory' : 'Buyer facility'}</strong><br />
              {point.name}<br />
              Representative MIDC demo location: {point.address}
              {locations.length === 2 && <><br />Approx. {distanceKm} km straight-line</>}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      <div className="factory-map-legend">
        <span><i className="seller-dot" /> Seller</span>
        <span><i className="buyer-dot" /> Buyer</span>
        <span>Representative demo pins · {distanceKm} km straight-line</span>
      </div>
    </div>
  );
}
