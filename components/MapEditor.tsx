'use client';

import { useEffect, useRef, useState } from 'react';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import Draw from 'ol/interaction/Draw';
import { Style, Fill, Stroke } from 'ol/style';
import GeoJSON from 'ol/format/GeoJSON';
import 'ol/ol.css';

interface MapEditorProps {
  projectId: string;
  onSave?: () => void;
}

export default function MapEditor({ projectId, onSave }: MapEditorProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<Map | null>(null);
  const [mode, setMode] = useState<'parcel' | 'building' | null>(null);
  const [buildingData, setBuildingData] = useState({
    height_m: 0,
    floors: 0,
    floor_area_m2: 0,
    parking_spaces: 0,
  });

  useEffect(() => {
    if (!mapRef.current) return;

    const parcelSource = new VectorSource();
    const buildingSource = new VectorSource();

    const parcelLayer = new VectorLayer({
      source: parcelSource,
      style: new Style({
        stroke: new Stroke({ color: '#3b82f6', width: 3 }),
        fill: new Fill({ color: 'rgba(59, 130, 246, 0.1)' }),
      }),
    });

    const buildingLayer = new VectorLayer({
      source: buildingSource,
      style: new Style({
        stroke: new Stroke({ color: '#ef4444', width: 2 }),
        fill: new Fill({ color: 'rgba(239, 68, 68, 0.3)' }),
      }),
    });

    const map = new Map({
      target: mapRef.current,
      layers: [new TileLayer({ source: new OSM() }), parcelLayer, buildingLayer],
      view: new View({ center: [-119000, 770000], zoom: 16 }),
    });

    mapInstanceRef.current = map;

    return () => map.setTarget(undefined);
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const layers = map.getLayers().getArray();
    const parcelLayer = layers[1] as VectorLayer<VectorSource>;
    const buildingLayer = layers[2] as VectorLayer<VectorSource>;

    const interactions = map.getInteractions().getArray();
    interactions.forEach((i) => {
      if (i instanceof Draw) map.removeInteraction(i);
    });

    if (mode === 'parcel') {
      const draw = new Draw({
        source: parcelLayer.getSource()!,
        type: 'Polygon',
      });

      draw.on('drawend', async (event: any) => {
        const feature = event.feature;
        const format = new GeoJSON();
        const geojson = format.writeFeatureObject(feature, {
          dataProjection: 'EPSG:4326',
          featureProjection: 'EPSG:3857',
        });

        await fetch('/api/parcels', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project_id: projectId,
            geom: geojson.geometry,
            zone_type: 'residential',
          }),
        });

        setMode(null);
        onSave?.();
      });

      map.addInteraction(draw);
    } else if (mode === 'building') {
      const draw = new Draw({
        source: buildingLayer.getSource()!,
        type: 'Polygon',
      });

      draw.on('drawend', async (event: any) => {
        const feature = event.feature;
        const format = new GeoJSON();
        const geojson = format.writeFeatureObject(feature, {
          dataProjection: 'EPSG:4326',
          featureProjection: 'EPSG:3857',
        });

        await fetch('/api/buildings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project_id: projectId,
            footprint: geojson.geometry,
            ...buildingData,
          }),
        });

        setMode(null);
        onSave?.();
      });

      map.addInteraction(draw);
    }
  }, [mode, projectId, buildingData, onSave]);

  return (
    <div className="space-y-4">
      <div className="flex space-x-4">
        <button
          onClick={() => setMode('parcel')}
          className={`btn ${mode === 'parcel' ? 'btn-primary' : 'btn-secondary'}`}
        >
          {mode === 'parcel' ? 'Drawing Parcel...' : 'Draw Parcel'}
        </button>
        <button
          onClick={() => setMode('building')}
          className={`btn ${mode === 'building' ? 'btn-primary' : 'btn-secondary'}`}
        >
          {mode === 'building' ? 'Drawing Building...' : 'Draw Building'}
        </button>
        {mode && (
          <button onClick={() => setMode(null)} className="btn btn-secondary">
            Cancel
          </button>
        )}
      </div>

      {mode === 'building' && (
        <div className="card p-4 grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Height (m)</label>
            <input
              type="number"
              value={buildingData.height_m}
              onChange={(e) => setBuildingData({ ...buildingData, height_m: Number(e.target.value) })}
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Floors</label>
            <input
              type="number"
              value={buildingData.floors}
              onChange={(e) => setBuildingData({ ...buildingData, floors: Number(e.target.value) })}
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Floor Area (m²)</label>
            <input
              type="number"
              value={buildingData.floor_area_m2}
              onChange={(e) => setBuildingData({ ...buildingData, floor_area_m2: Number(e.target.value) })}
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Parking Spaces</label>
            <input
              type="number"
              value={buildingData.parking_spaces}
              onChange={(e) => setBuildingData({ ...buildingData, parking_spaces: Number(e.target.value) })}
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
        </div>
      )}

      <div ref={mapRef} style={{ width: '100%', height: '600px' }} className="rounded-lg border" />
    </div>
  );
}
