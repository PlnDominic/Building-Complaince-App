'use client';

import { useState, useRef, useCallback, useEffect, ReactNode } from 'react';
import { Map as OlMap } from 'ol';
import { Draw, Select } from 'ol/interaction';
import { unByKey } from 'ol/Observable';
import type { EventsKey } from 'ol/events';
import { Geometry } from 'ol/geom';
import { fromLonLat } from 'ol/proj';
import { Style, Fill, Stroke, Circle as CircleStyle, Text } from 'ol/style';
import Feature from 'ol/Feature';
import { Vector as VectorLayer } from 'ol/layer';
import { Vector as VectorSource } from 'ol/source';
import { LineString, Point, Polygon } from 'ol/geom';
import { getLength } from 'ol/sphere';
import 'ol/ol.css';
import type { Coordinate } from 'ol/coordinate';

type Tool = 
  | 'select' 
  | 'point' 
  | 'line' 
  | 'polygon' 
  | 'rectangle' 
  | 'circle' 
  | 'measure' 
  | 'info' 
  | 'export' 
  | 'print' 
  | 'zoomIn'
  | 'zoomOut'
  | 'undo'
  | 'clear'
  | 'locate'
  | 'fullscreen';
  

interface MapToolbarProps {
  map: OlMap | null;
  onToolChange?: (tool: Tool | null) => void;
  onFeatureSelect?: (feature: Feature<Geometry>) => void;
}

interface ToolButtonProps {
  tool: Tool;
  icon: React.ReactNode;
  label: string;
  activeTool: Tool | null;
  onClick: (tool: Tool) => void;
}

const ToolButton: React.FC<ToolButtonProps> = ({
  tool,
  icon,
  label,
  activeTool,
  onClick,
}) => {
  const isActive = activeTool === tool;

    return (
      <button
        onClick={() => onClick(tool)}
        className={`w-6 h-6 flex items-center justify-center text-xs rounded transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-white/30 ${
          isActive
            ? 'bg-white/20 text-white border border-white/40 shadow-lg shadow-white/10'
            : 'bg-black/30 text-white/70 hover:text-white hover:bg-white/10 border border-white/10 hover:border-white/30'
        }`}
        title={label}
        type="button"
        aria-label={label}
        aria-pressed={isActive}
      >
        <span aria-hidden className="text-current">{icon}</span>
        <span className="sr-only">{label}</span>
      </button>
    );
};

const MapToolbar: React.FC<MapToolbarProps> = ({ 
  map, 
  onToolChange, 
  onFeatureSelect 
}) => {
  const [activeTool, setActiveTool] = useState<Tool | null>(null);
  const [measurement, setMeasurement] = useState<string>('');
  const drawRef = useRef<Draw | null>(null);
  const selectRef = useRef<Select | null>(null);
  const sourceRef = useRef<VectorSource | null>(null);
  const listenerRef = useRef<EventsKey | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (!map) return;
      
      if (drawRef.current) {
        map.removeInteraction(drawRef.current);
        drawRef.current = null;
      }
      
      if (selectRef.current) {
        map.removeInteraction(selectRef.current);
        selectRef.current = null;
      }
      
      if (listenerRef.current) {
        unByKey(listenerRef.current);
        listenerRef.current = null;
      }
    };
  }, [map]);

  const handleToolClick = useCallback((tool: Tool) => {
    if (!map) return;

    // Handle utility tools immediately without changing activeTool
    if (tool === 'undo') {
      const src = sourceRef.current;
      if (src) {
        const features = src.getFeatures();
        const last = features[features.length - 1];
        if (last) src.removeFeature(last);
      }
      return;
    }

    if (tool === 'clear') {
      const src = sourceRef.current;
      if (src) src.clear(true);
      return;
    }

    if (tool === 'locate') {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition((pos) => {
          const view = map.getView();
          view.animate({ center: [pos.coords.longitude, pos.coords.latitude], duration: 800 });
        }, (err) => {
          console.error('Geolocation error', err);
        });
      }
      return;
    }

    if (tool === 'fullscreen') {
      try {
        const target = map.getTarget() as HTMLElement | string | null;
        const el = typeof target === 'string' ? document.getElementById(String(target)) : (target as HTMLElement | null);
        if (!el) return;
        if (!document.fullscreenElement) {
          el.requestFullscreen?.();
        } else {
          document.exitFullscreen?.();
        }
      } catch (err) {
        console.error('Fullscreen error', err);
      }
      return;
    }

    // Toggle tool off if already active
    if (activeTool === tool) {
      setActiveTool(null);
      onToolChange?.(null);
      
      // Clean up interactions
      if (drawRef.current) map.removeInteraction(drawRef.current);
      if (selectRef.current) map.removeInteraction(selectRef.current);
      if (listenerRef.current) unByKey(listenerRef.current);
      
      drawRef.current = null;
      selectRef.current = null;
      listenerRef.current = null;
      return;
    }

    // Set new active tool
    setActiveTool(tool);
    onToolChange?.(tool);

    // Clean up previous interactions
    if (drawRef.current) map.removeInteraction(drawRef.current);
    if (selectRef.current) map.removeInteraction(selectRef.current);
    if (listenerRef.current) unByKey(listenerRef.current);

    drawRef.current = null;
    selectRef.current = null;
    listenerRef.current = null;

    // Initialize vector source and layer if needed
    if (!sourceRef.current) {
      sourceRef.current = new VectorSource();
      const vectorLayer = new VectorLayer({
        source: sourceRef.current,
        style: new Style({
          fill: new Fill({
            color: 'rgba(255, 0, 0, 0.2)',
          }),
          stroke: new Stroke({
            color: '#ff0000',
            width: 2,
          }),
        }),
      });
      map.addLayer(vectorLayer);
    }

    if (!sourceRef.current) return;
    
    let draw: Draw | null = null;
    const source = sourceRef.current;

    switch (tool) {
      case 'point':
        draw = new Draw({
          source,
          type: 'Point',
        });
        break;

      case 'line':
        draw = new Draw({
          source,
          type: 'LineString',
          style: new Style({
            stroke: new Stroke({
              color: '#ff0000',
              width: 2,
            }),
          }),
        });
        break;

      case 'polygon':
        draw = new Draw({
          source,
          type: 'Polygon',
        });
        break;

      case 'rectangle':
        draw = new Draw({
          source,
          type: 'Circle',
          geometryFunction: (coordinates, geometry) => {
            if (!geometry) {
              geometry = new Polygon([[
                [0, 0],
                [0, 0],
                [0, 0],
                [0, 0],
              ]]);
            }
            
            if (coordinates.length < 2) return geometry;
            
            const start = coordinates[0] as Coordinate;
            const end = coordinates[1] as Coordinate;
            
            if (!start || !end) return geometry;
            
            geometry.setCoordinates([[
              [start[0] as number, start[1] as number],
              [start[0] as number, end[1] as number],
              [end[0] as number, end[1] as number],
              [end[0] as number, start[1] as number],
              [start[0] as number, start[1] as number]
            ]]);
            
            return geometry;
          },
        });
        break;

      case 'circle':
        draw = new Draw({
          source,
          type: 'Circle',
        });
        break;

      case 'measure':
        draw = new Draw({
          source,
          type: 'LineString',
          style: new Style({
            fill: new Fill({
              color: 'rgba(255, 255, 255, 0.2)',
            }),
            stroke: new Stroke({
              color: '#ff0000',
              width: 2,
            }),
            image: new CircleStyle({
              radius: 5,
              fill: new Fill({
                color: '#ff0000',
              }),
            }),
          }),
        });

        if (draw) {
          listenerRef.current = draw.on('drawend', (e) => {
            const geometry = e.feature.getGeometry();
            if (!(geometry instanceof LineString)) return;
            
            const length = getLength(geometry);
            const output = length > 1000
              ? `${Math.round((length / 1000) * 100) / 100} km`
              : `${Math.round(length * 100) / 100} m`;

            setMeasurement(output);
          });
        }
        break;

      case 'select': {
        const select = new Select({
          style: new Style({
            fill: new Fill({
              color: 'rgba(255, 255, 0, 0.2)',
            }),
            stroke: new Stroke({
              color: '#ff0',
              width: 2,
            }),
          }),
        });

        select.on('select', (e) => {
          const selected = e.selected[0];
          if (selected && onFeatureSelect) {
            onFeatureSelect(selected);
          }
        });

        map.addInteraction(select);
        selectRef.current = select;
        break;
      }

      case 'export': {
        const mapCanvas = document.createElement('canvas');
        const size = map.getSize() || [800, 600];
        mapCanvas.width = size[0];
        mapCanvas.height = size[1];

        const mapContext = mapCanvas.getContext('2d');
        if (mapContext) {
          const canvasElements = map.getViewport().querySelectorAll('.ol-layer canvas');
          Array.from(canvasElements).forEach((canvas) => {
            if ((canvas as HTMLCanvasElement).width > 0) {
              mapContext.drawImage(canvas as HTMLCanvasElement, 0, 0);
            }
          });

          const link = document.createElement('a');
          link.href = mapCanvas.toDataURL('image/png');
          link.download = 'map-export.png';
          link.click();
        }
        setActiveTool(null);
        onToolChange?.(null);
        break;
      }

      case 'print': {
        if (!map) break;

        const printWindow = window.open('', '_blank');
        if (printWindow) {
          const canvas = map.getViewport().querySelector('canvas');
          if (!canvas) break;
          
          printWindow.document.write(`
            <!DOCTYPE html>
            <html>
              <head>
                <title>Map Print</title>
                <style>
                  @media print {
                    @page { margin: 0; }
                    body { margin: 1.6cm; }
                  }
                </style>
              </head>
              <body>
                <img src="${canvas.toDataURL('image/png')}" 
                     style="max-width: 100%;" />
                <script>
                  window.onload = function() {
                    setTimeout(function() {
                      window.print();
                      window.onafterprint = function() {
                        window.close();
                      };
                    }, 500);
                  };
                </script>
              </body>
            </html>
          `);
          printWindow.document.close();
        }
        setActiveTool(null);
        onToolChange?.(null);
        break;
      }

      case 'zoomIn': {
        if (!map) break;
        const view = map.getView();
        const zoom = view.getZoom() || 0;
        view.setZoom(zoom + 1);
        setActiveTool(null);
        onToolChange?.(null);
        break;
      }

      case 'zoomOut': {
        if (!map) break;
        const view = map.getView();
        const zoom = view.getZoom() || 0;
        view.setZoom(Math.max(0, zoom - 1));
        setActiveTool(null);
        onToolChange?.(null);
        break;
      }
    }

    if (draw) {
      map.addInteraction(draw);
      drawRef.current = draw;
    }
  }, [map, activeTool, setActiveTool, onToolChange]);

  // Cleanup function for the effect
  useEffect(() => {
    return () => {
      // Cleanup any listeners or interactions when component unmounts
      if (drawRef.current && map) {
        map.removeInteraction(drawRef.current);
      }
      if (selectRef.current && map) {
        map.removeInteraction(selectRef.current);
      }
      if (listenerRef.current) {
        unByKey(listenerRef.current);
      }
    };
  }, [map]);
  // Configurable tool order and labels/icons
  const TOOL_CONFIG: Array<{ tool: Tool; icon: React.ReactNode; label: string }> = [
    { tool: 'select', icon: '⊞', label: 'Select' },
    { tool: 'point', icon: '•', label: 'Point' },
    { tool: 'line', icon: '─', label: 'Line' },
    { tool: 'polygon', icon: '▱', label: 'Polygon' },
    { tool: 'rectangle', icon: '▭', label: 'Rectangle' },
    { tool: 'circle', icon: '○', label: 'Circle' },
    { tool: 'measure', icon: '✎', label: 'Measure' },
    { tool: 'undo', icon: '⤺', label: 'Undo' },
    { tool: 'clear', icon: '✕', label: 'Clear' },
    { tool: 'locate', icon: '⌖', label: 'Locate' },
    { tool: 'fullscreen', icon: '⤢', label: 'Fullscreen' },
    { tool: 'info', icon: 'ℹ', label: 'Info' },
    { tool: 'export', icon: '⬇', label: 'Export' },
    { tool: 'print', icon: '⎙', label: 'Print' },
  ];

  return (
    <div className="absolute top-2 left-2 z-[1000] flex flex-col gap-1 backdrop-blur-md bg-black/30 rounded-lg shadow-lg border border-white/10 p-2">
      {/* Zoom Controls */}
      <div className="flex flex-col gap-1 items-center">
        <ToolButton tool="zoomIn" icon="+" label="Zoom In" activeTool={activeTool} onClick={handleToolClick} />
        <ToolButton tool="zoomOut" icon="−" label="Zoom Out" activeTool={activeTool} onClick={handleToolClick} />
      </div>

      <div className="border-t border-white/10 my-1 w-full"></div>

      {/* Configurable vertical tool list */}
      <div className="flex flex-col gap-2 items-center">
        {TOOL_CONFIG.map(({ tool, icon, label }) => (
          <ToolButton key={tool} tool={tool} icon={icon} label={label} activeTool={activeTool} onClick={handleToolClick} />
        ))}
      </div>

      {/* Measurement Display */}
      {measurement && (
        <div className="mt-2 text-xs text-gray-700 bg-white p-1 rounded">
          {measurement}
        </div>
      )}
    </div>
  );
};

export default MapToolbar;
