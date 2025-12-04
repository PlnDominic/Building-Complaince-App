'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import GeoJSON from 'ol/format/GeoJSON';
import { Style, Fill, Stroke, Circle as CircleStyle } from 'ol/style';
import { transform, fromLonLat } from 'ol/proj';
import { defaults as defaultControls } from 'ol/control';
import { boundingExtent } from 'ol/extent';
import 'ol/ol.css';

import ShapefileUpload from './ShapefileUpload';
import MapToolbar from './map/MapToolbar';

interface MapWithShapefileUploadProps {
  height?: string;
  initialCenter?: [number, number];
  initialZoom?: number;
}

export default function MapWithShapefileUpload({
  height = '600px',
  initialCenter = [-1.5, 6.2], // Bibiani, Ghana coordinates
  initialZoom = 13,
}: MapWithShapefileUploadProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<Map | null>(null);
  const uploadedLayerRef = useRef<VectorLayer<VectorSource> | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [featureCount, setFeatureCount] = useState<number>(0);
  const [showUploadPanel, setShowUploadPanel] = useState(true);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = new Map({
      target: mapRef.current,
      layers: [
        new TileLayer({
          source: new OSM(),
        }),
      ],
      view: new View({
        center: fromLonLat(initialCenter),
        zoom: initialZoom,
      }),
      controls: defaultControls({
        attribution: true,
        zoom: true,
      }),
    });

    mapInstanceRef.current = map;

    return () => {
      map.setTarget(undefined);
      mapInstanceRef.current = null;
    };
  }, [initialCenter, initialZoom]);

  // Handle GeoJSON loaded from shapefile
  const handleGeoJSONLoaded = useCallback((geojson: any, fileName: string) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    try {
      // Remove existing uploaded layer if any
      if (uploadedLayerRef.current) {
        map.removeLayer(uploadedLayerRef.current);
      }

      // Create vector source from GeoJSON
      const vectorSource = new VectorSource({
        features: new GeoJSON().readFeatures(geojson, {
          featureProjection: 'EPSG:3857', // Web Mercator
        }),
      });

      // Create style for the features
      const vectorLayer = new VectorLayer({
        source: vectorSource,
        style: new Style({
          // monochrome style for uploaded shapefiles
          fill: new Fill({ color: 'rgba(0,0,0,0.06)' }),
          stroke: new Stroke({ color: '#000', width: 2 }),
          image: new CircleStyle({
            radius: 6,
            fill: new Fill({ color: 'rgba(0,0,0,0.2)' }),
            stroke: new Stroke({ color: '#000', width: 2 }),
          }),
        }),
      });

      // Add layer to map
      map.addLayer(vectorLayer);
      uploadedLayerRef.current = vectorLayer;

      // Zoom to extent of uploaded features
      const extent = vectorSource.getExtent();
      if (extent && extent.every(val => isFinite(val))) {
        map.getView().fit(extent, {
          padding: [50, 50, 50, 50],
          duration: 1000,
        });
      }

      // Update state
      setUploadedFileName(fileName);
      setFeatureCount(vectorSource.getFeatures().length);
      setShowUploadPanel(false);

      console.log('GeoJSON loaded successfully:', {
        fileName,
        featureCount: vectorSource.getFeatures().length,
        extent,
      });
    } catch (error) {
      console.error('Error adding GeoJSON to map:', error);
    }
  }, []);

  // Clear uploaded layer
  const handleClearLayer = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map || !uploadedLayerRef.current) return;

    map.removeLayer(uploadedLayerRef.current);
    uploadedLayerRef.current = null;
    setUploadedFileName('');
    setFeatureCount(0);
    setShowUploadPanel(true);
  }, []);

  return (
    <div className="relative w-full" style={{ height }}>
      {/* Map Container */}
      <div ref={mapRef} className="w-full h-full" />

      {/* Map Toolbar */}
      <MapToolbar map={mapInstanceRef.current} />

      {/* Upload Panel - Collapsible */}
      <div className="absolute top-2 right-2 z-[1000] max-w-md">
        {showUploadPanel ? (
          <div className="bg-white rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-800">Upload Shapefile</h3>
              <button
                    onClick={() => setShowUploadPanel(false)}
                    className="text-black hover:text-gray-600 transition-colors"
                    title="Close"
                  >
                    <svg className="w-5 h-5 text-current" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
            </div>
            <ShapefileUpload onGeoJSONLoaded={handleGeoJSONLoaded} />
          </div>
        ) : (
          <button
            onClick={() => setShowUploadPanel(true)}
            className="bg-white rounded-lg shadow-lg px-4 py-2 flex items-center space-x-2 hover:bg-gray-50 transition-colors"
            title="Show upload panel"
          >
            <svg className="w-5 h-5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
              />
            </svg>
            <span className="text-sm font-medium text-gray-700">Upload Shapefile</span>
          </button>
        )}
      </div>

      {/* Layer Info Panel */}
      {uploadedFileName && (
        <div className="absolute bottom-4 right-2 z-[1000] bg-white rounded-lg shadow-lg p-4 max-w-xs">
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-gray-800 mb-1">Uploaded Layer</h4>
              <p className="text-xs text-gray-600 break-all">{uploadedFileName}</p>
            </div>
            <button
              onClick={handleClearLayer}
              className="ml-2 text-red-400 hover:text-red-600 transition-colors"
              title="Remove layer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
          <div className="flex items-center space-x-2 text-xs text-gray-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
              />
            </svg>
            <span>{featureCount} feature{featureCount !== 1 ? 's' : ''}</span>
          </div>
        </div>
      )}
    </div>
  );
}
