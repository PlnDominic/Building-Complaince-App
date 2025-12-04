'use client';

import { useState, useEffect } from 'react';
import TileLayer from 'ol/layer/Tile';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import type Map from 'ol/Map';

export type BaseLayerType = 'openstreet' | 'google_hybrid' | 'google_satellite' | string;

interface AerialImage {
  id: string;
  name: string;
  file_path: string;
  bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
}

interface MapLayerControlProps {
  map: Map | null;
  onBaseLayerChange?: (layerType: BaseLayerType, aerialImage?: AerialImage) => void;
  activeLayer?: BaseLayerType;
  aerialImages?: AerialImage[];
  onRefreshAerialImages?: () => void;
}

const layerConfigs = {
  openstreet: {
    name: 'OpenStreet',
    source: new OSM(),
  },
  google_hybrid: {
    name: 'Google Hybrid',
    source: new XYZ({
      url: 'https://mt{0-3}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
      attributions: '© Google Maps',
      maxZoom: 20,
      tileSize: 256,
    }),
  },
  google_satellite: {
    name: 'Google Satellite',
    source: new XYZ({
      url: 'https://mt{0-3}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
      attributions: '© Google Maps',
      maxZoom: 20,
      tileSize: 256,
    }),
  },
};

export default function MapLayerControl({ 
  map, 
  onBaseLayerChange, 
  activeLayer = 'openstreet',
  aerialImages = [],
  onRefreshAerialImages 
}: MapLayerControlProps) {
  const [isOpen, setIsOpen] = useState(false);

  const changeBaseLayer = (layerType: BaseLayerType, aerialImage?: AerialImage) => {
    if (!map) return;
    
    if (onBaseLayerChange) {
      onBaseLayerChange(layerType, aerialImage);
    } else {
      const layers = map.getLayers();
      const baseLayerIndex = 0;
      const config = layerConfigs[layerType as keyof typeof layerConfigs];
      if (config) {
        const newLayer = new TileLayer({
          source: config.source,
        });
        layers.setAt(baseLayerIndex, newLayer);
      }
    }
    
    setIsOpen(false);
  };

  return (
    <div className="relative z-[101]">
      <div className="bg-white rounded-lg shadow-md border border-gray-200">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center justify-center w-8 h-8 hover:bg-gray-50 rounded transition-colors text-black"
          title="Map Layers"
        >
          <svg className="w-4 h-4 text-current" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
        </button>
      </div>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 max-h-80 overflow-y-auto">
          <div className="p-1 space-y-0.5">
            {/* Default base layers */}
            <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">
              Default Layers
            </div>
            {(Object.keys(layerConfigs) as (keyof typeof layerConfigs)[]).map((layerType) => (
              <button
                key={layerType}
                onClick={() => changeBaseLayer(layerType)}
                className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors ${
                  activeLayer === layerType
                    ? 'bg-black/5 text-black font-medium'
                    : 'hover:bg-gray-50'
                }`}
              >
                {layerConfigs[layerType].name}
              </button>
            ))}
            
            {/* Aerial images */}
            {aerialImages.length > 0 && (
              <>
                <div className="border-t border-gray-200 my-1" />
                <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase flex items-center justify-between">
                  <span>Aerial Images</span>
                  {onRefreshAerialImages && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRefreshAerialImages();
                      }}
                      className="text-blue-600 hover:text-blue-700"
                      title="Refresh"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    </button>
                  )}
                </div>
                {aerialImages.map((img) => (
                  <button
                    key={img.id}
                    onClick={() => changeBaseLayer(`aerial-${img.id}`, img)}
                    className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors ${
                      activeLayer === `aerial-${img.id}`
                        ? 'bg-black/5 text-black font-medium'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    {img.name}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
