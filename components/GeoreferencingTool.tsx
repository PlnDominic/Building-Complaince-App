'use client';

import { useState, useEffect, useRef } from 'react';
import Map from 'ol/Map';
import View from 'ol/View';
import ImageLayer from 'ol/layer/Image';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import ImageStatic from 'ol/source/ImageStatic';
import OSM from 'ol/source/OSM';
import { fromLonLat, toLonLat, transformExtent } from 'ol/proj';
import { Feature } from 'ol';
import { Point } from 'ol/geom';
import { Style, Circle as CircleStyle, Fill, Stroke, Text } from 'ol/style';
import { Modify } from 'ol/interaction';
import { defaults as defaultControls } from 'ol/control';
import 'ol/ol.css';

interface GeoreferencingToolProps {
  imageUrl: string;
  imageName: string;
  initialBounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  onSave: (bounds: { north: number; south: number; east: number; west: number }) => void;
  onCancel: () => void;
}

export default function GeoreferencingTool({
  imageUrl,
  imageName,
  initialBounds,
  onSave,
  onCancel,
}: GeoreferencingToolProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<Map | null>(null);
  const imageLayerRef = useRef<ImageLayer<ImageStatic> | null>(null);
  const cornerMarkersRef = useRef<VectorSource | null>(null);
  const [opacity, setOpacity] = useState(0.7);
  const [currentBounds, setCurrentBounds] = useState(initialBounds);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!mapRef.current) return;

    // Create base map layer
    const baseLayer = new TileLayer({
      source: new OSM(),
    });

    // Create image layer with initial bounds
    const extent = transformExtent(
      [initialBounds.west, initialBounds.south, initialBounds.east, initialBounds.north],
      'EPSG:4326',
      'EPSG:3857'
    );

    const imageLayer = new ImageLayer({
      source: new ImageStatic({
        url: imageUrl,
        imageExtent: extent,
      }),
      opacity: opacity,
    });
    imageLayerRef.current = imageLayer;

    // Create corner markers
    const cornerSource = new VectorSource();
    cornerMarkersRef.current = cornerSource;

    // Create features for the four corners
    const corners = [
      { name: 'NW', lon: initialBounds.west, lat: initialBounds.north },
      { name: 'NE', lon: initialBounds.east, lat: initialBounds.north },
      { name: 'SW', lon: initialBounds.west, lat: initialBounds.south },
      { name: 'SE', lon: initialBounds.east, lat: initialBounds.south },
    ];

    corners.forEach((corner) => {
      const feature = new Feature({
        geometry: new Point(fromLonLat([corner.lon, corner.lat])),
        name: corner.name,
      });
      feature.setStyle(
        new Style({
          image: new CircleStyle({
            radius: 8,
            fill: new Fill({ color: 'rgba(255, 0, 0, 0.8)' }),
            stroke: new Stroke({ color: 'white', width: 2 }),
          }),
          text: new Text({
            text: corner.name,
            offsetY: -15,
            font: 'bold 12px sans-serif',
            fill: new Fill({ color: 'white' }),
            stroke: new Stroke({ color: 'black', width: 3 }),
          }),
        })
      );
      cornerSource.addFeature(feature);
    });

    const markerLayer = new VectorLayer({
      source: cornerSource,
      style: new Style({
        image: new CircleStyle({
          radius: 8,
          fill: new Fill({ color: 'rgba(255, 0, 0, 0.8)' }),
          stroke: new Stroke({ color: 'white', width: 2 }),
        }),
      }),
    });

    // Create map
    const map = new Map({
      target: mapRef.current,
      layers: [baseLayer, imageLayer, markerLayer],
      view: new View({
        center: fromLonLat([
          (initialBounds.west + initialBounds.east) / 2,
          (initialBounds.south + initialBounds.north) / 2,
        ]),
        zoom: 14,
      }),
      controls: defaultControls({ zoom: true }),
    });

    // Add modify interaction for corner markers
    const modify = new Modify({
      source: cornerSource,
    });

    modify.on('modifyend', () => {
      updateImageBounds();
    });

    map.addInteraction(modify);
    mapInstanceRef.current = map;

    // Function to update image bounds based on marker positions
    const updateImageBounds = () => {
      const features = cornerSource.getFeatures();
      let minLon = Infinity, maxLon = -Infinity;
      let minLat = Infinity, maxLat = -Infinity;

      features.forEach((feature) => {
        const geometry = feature.getGeometry();
        if (geometry && geometry.getType() === 'Point') {
          const coords = toLonLat((geometry as Point).getCoordinates());
          minLon = Math.min(minLon, coords[0]);
          maxLon = Math.max(maxLon, coords[0]);
          minLat = Math.min(minLat, coords[1]);
          maxLat = Math.max(maxLat, coords[1]);
        }
      });

      const newBounds = {
        west: minLon,
        east: maxLon,
        south: minLat,
        north: maxLat,
      };

      setCurrentBounds(newBounds);

      // Update image extent by recreating the source
      const newExtent = transformExtent(
        [newBounds.west, newBounds.south, newBounds.east, newBounds.north],
        'EPSG:4326',
        'EPSG:3857'
      );

      if (imageLayerRef.current) {
        const newSource = new ImageStatic({
          url: imageUrl,
          imageExtent: newExtent,
        });
        imageLayerRef.current.setSource(newSource);
      }
    };

    return () => {
      map.setTarget(undefined);
    };
  }, [imageUrl, initialBounds]);

  // Update opacity when changed
  useEffect(() => {
    if (imageLayerRef.current) {
      imageLayerRef.current.setOpacity(opacity);
    }
  }, [opacity]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(currentBounds);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    if (!cornerMarkersRef.current) return;

    // Reset corner positions to initial bounds
    const features = cornerMarkersRef.current.getFeatures();
    const corners = [
      { name: 'NW', lon: initialBounds.west, lat: initialBounds.north },
      { name: 'NE', lon: initialBounds.east, lat: initialBounds.north },
      { name: 'SW', lon: initialBounds.west, lat: initialBounds.south },
      { name: 'SE', lon: initialBounds.east, lat: initialBounds.south },
    ];

    features.forEach((feature, index) => {
      const corner = corners[index];
      const geometry = feature.getGeometry();
      if (geometry && geometry.getType() === 'Point') {
        (geometry as Point).setCoordinates(fromLonLat([corner.lon, corner.lat]));
      }
    });

    setCurrentBounds(initialBounds);

    // Update image extent by recreating the source
    const extent = transformExtent(
      [initialBounds.west, initialBounds.south, initialBounds.east, initialBounds.north],
      'EPSG:4326',
      'EPSG:3857'
    );

    if (imageLayerRef.current) {
      const newSource = new ImageStatic({
        url: imageUrl,
        imageExtent: extent,
      });
      imageLayerRef.current.setSource(newSource);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Adjust Image Position</h2>
              <p className="text-sm text-gray-600 mt-1">
                Drag the corner markers to reposition: {imageName}
              </p>
            </div>
            <button
              onClick={onCancel}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Map Area */}
        <div className="flex-1 relative min-h-0">
          <div ref={mapRef} className="w-full h-full" />

          {/* Controls Overlay */}
          <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-4 space-y-3 w-64">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Image Opacity: {Math.round(opacity * 100)}%
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={opacity}
                onChange={(e) => setOpacity(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="pt-3 border-t border-gray-200">
              <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">
                Current Bounds
              </h3>
              <div className="space-y-1 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-gray-600">North:</span>
                  <span className="font-medium">{currentBounds.north.toFixed(6)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">South:</span>
                  <span className="font-medium">{currentBounds.south.toFixed(6)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">East:</span>
                  <span className="font-medium">{currentBounds.east.toFixed(6)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">West:</span>
                  <span className="font-medium">{currentBounds.west.toFixed(6)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="absolute bottom-4 left-4 bg-blue-600 text-white rounded-lg shadow-lg p-3 max-w-xs">
            <p className="text-sm font-medium mb-1">💡 How to use:</p>
            <ul className="text-xs space-y-1">
              <li>• Drag the red corner markers (NW, NE, SW, SE) to adjust position</li>
              <li>• The image will update in real-time as you move markers</li>
              <li>• Use the opacity slider to see the base map underneath</li>
              <li>• Click "Save" when positioned correctly</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 flex items-center justify-between">
          <button
            onClick={handleReset}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Reset to Original
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg transition-colors"
            >
              {isSaving ? 'Saving...' : 'Save Position'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
