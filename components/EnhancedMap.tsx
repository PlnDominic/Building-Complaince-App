'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import ImageLayer from 'ol/layer/Image';
import VectorSource from 'ol/source/Vector';
import ImageStatic from 'ol/source/ImageStatic';
import OSM from 'ol/source/OSM';
import GeoJSON from 'ol/format/GeoJSON';
import { transformExtent } from 'ol/proj';
import { Style, Fill, Stroke, Text, Circle as CircleStyle } from 'ol/style';
import { transform, toLonLat } from 'ol/proj';
import Select from 'ol/interaction/Select';
import { click } from 'ol/events/condition';
import { defaults as defaultControls, ScaleLine } from 'ol/control';
import XYZ from 'ol/source/XYZ';
import Overlay from 'ol/Overlay';
import { Geometry } from 'ol/geom';
import { Feature } from 'ol';
import 'ol/ol.css';

import MapLayerControl, { BaseLayerType } from './MapLayerControl';
import MapToolbar from './map/MapToolbar';
import FeatureContextMenu from './map/FeatureContextMenu';

interface EnhancedMapProps {
  parcels?: any[];
  buildings?: any[];
  height?: string;
  onParcelClick?: (parcel: any) => void;
  onParcelDelete?: (parcel: any) => void;
  onParcelUpdate?: (parcel: any) => void;
  aerialImages?: any[];
}

const getZoneStyle = (feature: any, showLabels: boolean = true) => {
  const zoneType = feature.get('zone_type');
  const plotNumber = feature.get('plot_number');
  
  // Use distinct colors for different zone types
  let fillColor = 'rgba(128, 128, 128, 0.3)'; // Default gray
  let strokeColor = '#6B7280'; // Gray-500

  switch (zoneType) {
    case 'residential':
      fillColor = 'rgba(239, 68, 68, 0.4)'; // Red with transparency
      strokeColor = '#DC2626'; // Red-600
      break;
    case 'commercial':
      fillColor = 'rgba(59, 130, 246, 0.4)'; // Blue with transparency
      strokeColor = '#2563EB'; // Blue-600
      break;
    case 'industrial':
      fillColor = 'rgba(234, 179, 8, 0.4)'; // Yellow with transparency
      strokeColor = '#CA8A04'; // Yellow-600
      break;
    case 'mixed_use':
      fillColor = 'rgba(168, 85, 247, 0.4)'; // Purple with transparency
      strokeColor = '#9333EA'; // Purple-600
      break;
  }

  const style = new Style({
    stroke: new Stroke({
      color: strokeColor,
      width: 2,
    }),
    fill: new Fill({
      color: fillColor,
    }),
  });

  if (showLabels && plotNumber) {
    style.setText(
      new Text({
        text: `Plot ${plotNumber}`,
        font: 'bold 12px Calibri,sans-serif',
        fill: new Fill({ color: '#fff' }), // White text
        stroke: new Stroke({ color: strokeColor, width: 3 }), // Stroke matching zone color
        offsetY: -10,
      })
    );
  }

  return style;
};

const getSelectedStyle = (feature: any) => {
  const baseStyle = getZoneStyle(feature, true);
  // Use bright cyan highlight for selected features (visible on all zone colors)
  baseStyle.getStroke()?.setColor('#06B6D4'); // Cyan-500
  baseStyle.getStroke()?.setWidth(5);
  // Keep the original zone fill color but make it slightly brighter
  const zoneType = feature.get('zone_type');
  let selectedFillColor = 'rgba(6, 182, 212, 0.5)'; // Default cyan
  
  switch (zoneType) {
    case 'residential':
      selectedFillColor = 'rgba(239, 68, 68, 0.7)'; // Brighter red
      break;
    case 'commercial':
      selectedFillColor = 'rgba(59, 130, 246, 0.7)'; // Brighter blue
      break;
    case 'industrial':
      selectedFillColor = 'rgba(234, 179, 8, 0.7)'; // Brighter yellow
      break;
    case 'mixed_use':
      selectedFillColor = 'rgba(168, 85, 247, 0.7)'; // Brighter purple
      break;
  }
  
  baseStyle.getFill()?.setColor(selectedFillColor);
  return baseStyle;
};

export default function EnhancedMap({ 
  parcels = [], 
  buildings = [], 
  height = '600px',
  onParcelClick,
  onParcelDelete,
  onParcelUpdate,
  aerialImages = []
}: EnhancedMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<Map | null>(null);
  const [mapInstance, setMapInstance] = useState<Map | null>(null);
  const [selectedParcel, setSelectedParcel] = useState<any>(null);
  const [selectedParcelIds, setSelectedParcelIds] = useState<Set<string>>(new Set());
  const [showLabels, setShowLabels] = useState(true);
  const [baseLayer, setBaseLayer] = useState<BaseLayerType>('google_hybrid');
  const [hoveredParcel, setHoveredParcel] = useState<any>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const tooltipOverlayRef = useRef<Overlay | null>(null);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [highlighted, setHighlighted] = useState<number>(-1);
  const baseLayerRef = useRef<TileLayer | null>(null);
  const selectInteractionRef = useRef<Select | null>(null);
  const parcelLayerRef = useRef<VectorLayer<VectorSource> | null>(null);
  const buildingLayerRef = useRef<VectorLayer<VectorSource> | null>(null);
  const hasInitiallyFit = useRef(false);
  
  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    position: { x: number; y: number };
    feature: Feature<Geometry> | null;
  }>({ visible: false, position: { x: 0, y: 0 }, feature: null });
  
  // Details panel state
  const [detailsPanel, setDetailsPanel] = useState<{
    visible: boolean;
    feature: Feature<Geometry> | null;
  }>({ visible: false, feature: null });
  
  // Define the parcel feature type
  interface ParcelFeature extends Feature<Geometry> {
    getProperties(): {
      id: string;
      plot_number: string;
      owner_name: string;
      owner_contact: string;
      zone_type: string;
      land_use: string;
      building_image_url?: string;
    };
  }

  // Initialize map once on mount
  useEffect(() => {
    if (!mapRef.current) return;
    if (mapInstanceRef.current) return;

    // Create tooltip overlay
    const tooltipElement = tooltipRef.current || document.createElement('div');
    tooltipElement.className = 'ol-tooltip';
    tooltipRef.current = tooltipElement;

    const tooltipOverlay = new Overlay({
      element: tooltipElement,
      offset: [10, 0],
      positioning: 'center-left',
    });
    tooltipOverlayRef.current = tooltipOverlay;

    // Create the initial base layer and store reference
    const initialBaseLayer = new TileLayer({
      source: new XYZ({
        url: 'https://mt{0-3}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
        attributions: 'Google Maps',
        maxZoom: 20,
        tileSize: 256
      })
    });
    baseLayerRef.current = initialBaseLayer;

    const map = new Map({
      target: mapRef.current,
      layers: [initialBaseLayer],
      view: new View({
        center: transform([-2.3172, 6.4611], 'EPSG:4326', 'EPSG:3857'),
        zoom: 13,
      }),
      overlays: [tooltipOverlay],
      controls: defaultControls({ zoom: false }).extend([
        new ScaleLine({
          units: 'metric',
          bar: true,
          steps: 4,
          text: true,
          minWidth: 140,
          className: 'ol-scale-bar'
        })
      ]),
    });

  mapInstanceRef.current = map;
  setMapInstance(map);

    // Hover interaction
    const onPointerMove = (evt: any) => {
      if (!evt.dragging) {
        const pixel = map.getEventPixel(evt.originalEvent);
        const feature = map.forEachFeatureAtPixel(pixel, (f) => f) as ParcelFeature | undefined;
        
        if (feature) {
          const properties = feature.getProperties();
          const parcel = parcels.find((p) => p.id === properties.id);
          
          if (parcel) {
            setHoveredParcel(parcel);
            const extent = feature.getGeometry()?.getExtent();
            
            if (extent) {
              const center = [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2];
              tooltipOverlay.setPosition(center);
              
              // Update tooltip content with all available parcel details
              tooltipElement.innerHTML = `
                <div class="bg-white p-3 rounded-lg shadow-lg border border-gray-200 text-sm w-64">
                  <div class="font-bold text-blue-600 mb-2 border-b pb-1">${parcel.plot_number || 'Plot'}</div>
                  
                  <div class="grid grid-cols-2 gap-1">
                    ${parcel.owner_name ? `
                      <div class="font-medium">Owner:</div>
                      <div>${parcel.owner_name}</div>
                    ` : ''}
                    
                    ${parcel.owner_contact ? `
                      <div class="font-medium">Contact:</div>
                      <div>${parcel.owner_contact}</div>
                    ` : ''}
                    
                    ${parcel.zone_type ? `
                      <div class="font-medium">Zone Type:</div>
                      <div class="capitalize">${parcel.zone_type.replace('_', ' ')}</div>
                    ` : ''}
                    
                    ${parcel.land_use ? `
                      <div class="font-medium">Land Use:</div>
                      <div>${parcel.land_use}</div>
                    ` : ''}
                    
                    ${parcel.area_m2 ? `
                      <div class="font-medium">Area:</div>
                      <div>${parcel.area_m2} m²</div>
                    ` : ''}
                    
                    ${parcel.status ? `
                      <div class="font-medium">Status:</div>
                      <div class="capitalize">${parcel.status}</div>
                    ` : ''}
                  </div>
                </div>
              `;
              tooltipElement.style.display = 'block';
            }
          }
        } else {
          setHoveredParcel(null);
          tooltipElement.style.display = 'none';
        }
      }
    };

    map.on('pointermove', onPointerMove);
    map.getViewport().addEventListener('mouseout', () => {
      setHoveredParcel(null);
      tooltipElement.style.display = 'none';
    });

    // Note: Parcel and building layers are added in a separate useEffect
    // that runs when parcels/buildings data changes

    // Right-click context menu handler
    const onContextMenu = (evt: MouseEvent) => {
      evt.preventDefault();
      const pixel = map.getEventPixel(evt);
      const feature = map.forEachFeatureAtPixel(pixel, (f) => f) as Feature<Geometry> | undefined;
      
      if (feature) {
        setContextMenu({
          visible: true,
          position: { x: evt.clientX, y: evt.clientY },
          feature,
        });
      }
    };

    const viewport = map.getViewport();
    viewport.addEventListener('contextmenu', onContextMenu);

    // Listen for zoom-to-feature events
    const handleZoomToFeature = (event: any) => {
      const { extent } = event.detail;
      if (extent && map) {
        map.getView().fit(extent, { padding: [50, 50, 50, 50], duration: 800 });
      }
    };
    viewport.addEventListener('zoom-to-feature', handleZoomToFeature);

    const resizeObserver = new ResizeObserver(() => setTimeout(() => map.updateSize(), 100));
    if (mapRef.current) resizeObserver.observe(mapRef.current);

    return () => {
      map.un('pointermove', onPointerMove);
      viewport.removeEventListener('contextmenu', onContextMenu);
      viewport.removeEventListener('zoom-to-feature', handleZoomToFeature);
      map.setTarget(undefined);
      resizeObserver.disconnect();
      mapInstanceRef.current = null;
      selectInteractionRef.current = null;
      hasInitiallyFit.current = false;
      setMapInstance(null);
    };
  }, []); // Empty dependencies - only run once on mount!

  // Update layers when parcels or buildings change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Remove existing parcel and building layers
    if (parcelLayerRef.current) {
      map.removeLayer(parcelLayerRef.current);
    }
    if (buildingLayerRef.current) {
      map.removeLayer(buildingLayerRef.current);
    }

    // Create parcel source and layer
    const parcelSource = new VectorSource();
    parcels.forEach((parcel) => {
      if (parcel.geom) {
        const format = new GeoJSON();
        try {
          const feature = format.readFeature(parcel.geom, { featureProjection: 'EPSG:3857' });
          const features = Array.isArray(feature) ? feature : [feature];
          features.forEach((f) => {
            f.setProperties({
              zone_type: parcel.zone_type,
              plot_number: parcel.plot_number,
              owner_name: parcel.owner_name,
              area_m2: parcel.area_m2,
              id: parcel.id,
              ...parcel,
            });
          });
          parcelSource.addFeatures(features);
        } catch (error) {
          console.error('Error parsing parcel geometry:', error);
        }
      }
    });

    const parcelLayer = new VectorLayer({ 
      source: parcelSource, 
      style: (f) => getZoneStyle(f, showLabels) 
    });
    parcelLayerRef.current = parcelLayer;

    // Create building source and layer
    const buildingSource = new VectorSource();
    buildings.forEach((building) => {
      if (building.footprint) {
        const format = new GeoJSON();
        try {
          const feature = format.readFeature(building.footprint, { featureProjection: 'EPSG:3857' });
          const features = Array.isArray(feature) ? feature : [feature];
          buildingSource.addFeatures(features);
        } catch (error) {
          console.error('Error parsing building geometry:', error);
        }
      }
    });

    const buildingLayer = new VectorLayer({
      source: buildingSource,
      style: new Style({
        fill: new Fill({ color: 'rgba(0, 0, 0, 0.15)' }),
        stroke: new Stroke({ color: '#000', width: 1 }),
      }),
    });
    buildingLayerRef.current = buildingLayer;

    // Add layers to map
    map.addLayer(parcelLayer);
    map.addLayer(buildingLayer);

    // Update Select interaction to use new parcel layer with multi-select support
    if (selectInteractionRef.current) {
      map.removeInteraction(selectInteractionRef.current);
    }
    
    const select = new Select({ 
      layers: [parcelLayer], 
      style: (feature) => getSelectedStyle(feature),
      multi: true, // Enable multi-select
      condition: (mapBrowserEvent) => {
        // Only select on click, not on other events
        return mapBrowserEvent.type === 'click';
      },
      toggleCondition: (mapBrowserEvent) => {
        // Allow toggle (deselect) only with Ctrl key
        // Return false to prevent deselection on normal click
        return false;
      }
    });
    selectInteractionRef.current = select;
    
    select.on('select', (e: any) => {
      const selectedFeatures = select.getFeatures();
      const selectedArray = selectedFeatures.getArray();
      
      // Update selected IDs
      const newSelectedIds = new Set(selectedArray.map(f => f.getProperties().id).filter(Boolean));
      setSelectedParcelIds(newSelectedIds);
      
      // Update single selected parcel (for backward compatibility)
      if (selectedArray.length > 0) {
        const lastSelected = selectedArray[selectedArray.length - 1];
        const parcel = lastSelected.getProperties();
        setSelectedParcel(parcel);
        if (onParcelClick) onParcelClick(parcel);
      } else {
        setSelectedParcel(null);
      }
    });
    map.addInteraction(select);

    // Restore previously selected features
    if (selectedParcelIds.size > 0) {
      const features = parcelSource.getFeatures();
      const toSelect = features.filter(f => selectedParcelIds.has(f.getProperties().id));
      const selectFeatures = select.getFeatures();
      toSelect.forEach(f => selectFeatures.push(f));
    }

    // Only auto-fit on first data load
    if (parcelSource.getFeatures().length > 0 && !hasInitiallyFit.current) {
      hasInitiallyFit.current = true;
      const extent = parcelSource.getExtent();
      map.getView().fit(extent, { padding: [50, 50, 50, 50], duration: 1000 });
    }
  }, [parcels, buildings, showLabels, onParcelClick]);

  const handleBaseLayerChange = useCallback((layerType: BaseLayerType, aerialImage?: any) => {
    setBaseLayer(layerType);
    const map = mapInstanceRef.current;
    if (!map) return;

    // Remove existing base layer
    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
    }

    let newLayer: any = null;

    // Check if it's an aerial image layer
    if (layerType.startsWith('aerial-') && aerialImage) {
      // Create image layer from uploaded aerial image
      const { bounds } = aerialImage;
      const extent = transformExtent(
        [bounds.west, bounds.south, bounds.east, bounds.north],
        'EPSG:4326',
        'EPSG:3857'
      );

      newLayer = new ImageLayer({
        source: new ImageStatic({
          url: aerialImage.file_path,
          imageExtent: extent,
          attributions: `Custom: ${aerialImage.name}`,
        }),
      });
    } else {
      // Standard tile layers
      let source: any = null;
      if (layerType === 'openstreet') source = new OSM();
      if (layerType === 'google_hybrid')
        source = new XYZ({ url: 'https://mt{0-3}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', attributions: 'Google Maps', maxZoom: 20, tileSize: 256 });
      if (layerType === 'google_satellite')
        source = new XYZ({ url: 'https://mt{0-3}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', attributions: 'Google Satellite', maxZoom: 20, tileSize: 256 });

      if (source) {
        newLayer = new TileLayer({ source });
      }
    }

    if (newLayer) {
      baseLayerRef.current = newLayer;
      map.getLayers().insertAt(0, newLayer);
    }
  }, []);

  const handleParcelSelect = useCallback((parcel: any) => {
    setSelectedParcel(parcel);
    if (onParcelClick) onParcelClick(parcel);
  }, [onParcelClick]);

    // Handle tool changes
    const handleToolChange = useCallback((tool: string | null) => {
      setActiveTool(tool);
    }, []);

    // Handle feature selection from the map
  const handleFeatureSelect = useCallback((feature: Feature<Geometry>) => {
    if (!feature) return;
    const properties = feature.getProperties() as any;
    setSelectedParcel(properties);
    if (onParcelClick) onParcelClick(properties);
  }, [onParcelClick]);

  // Context menu handlers
  const handleContextMenuClose = useCallback(() => {
    setContextMenu({ visible: false, position: { x: 0, y: 0 }, feature: null });
  }, []);

  const handleViewDetails = useCallback((feature: Feature<Geometry>) => {
    setDetailsPanel({ visible: true, feature });
  }, []);

  const handleEdit = useCallback((feature: Feature<Geometry>) => {
    const properties = feature.getProperties();
    setSelectedParcel(properties);
    if (onParcelClick) onParcelClick(properties);
  }, [onParcelClick]);

  const handleDelete = useCallback((feature: Feature<Geometry>) => {
    const properties = feature.getProperties();
    if (onParcelDelete) {
      onParcelDelete(properties);
    }
  }, [onParcelDelete]);

  const handleSelect = useCallback((feature: Feature<Geometry>) => {
    const properties = feature.getProperties();
    
    // Use the OpenLayers Select interaction to select the feature
    if (selectInteractionRef.current) {
      const features = selectInteractionRef.current.getFeatures();
      // Add to selection (don't clear for multi-select)
      if (!features.getArray().includes(feature)) {
        features.push(feature);
      }
      
      // Update selected IDs
      const selectedArray = features.getArray();
      const newSelectedIds = new Set(selectedArray.map(f => f.getProperties().id).filter(Boolean));
      setSelectedParcelIds(newSelectedIds);
    }
    
    setSelectedParcel(properties);
    if (onParcelClick) onParcelClick(properties);
  }, [onParcelClick]);

  const handleDeselect = useCallback(() => {
    // Clear ALL selections
    if (selectInteractionRef.current) {
      const features = selectInteractionRef.current.getFeatures();
      features.clear();
    }
    
    setSelectedParcel(null);
    setSelectedParcelIds(new Set());
  }, []);

  // Render
  return (
    <div className="relative w-full" style={{ height }}>
      <div ref={mapRef} className="w-full h-full" />

      {/* Map Toolbar (left) */}
      <MapToolbar
        map={mapInstance}
        onToolChange={handleToolChange}
        onFeatureSelect={handleFeatureSelect}
      />

      {/* Right Side Controls */}
      <div className="absolute top-3 right-3 z-[100] flex flex-col items-end gap-3">
        <MapLayerControl 
          map={mapInstance} 
          onBaseLayerChange={handleBaseLayerChange} 
          activeLayer={baseLayer}
          aerialImages={aerialImages}
        />

        {/* Search icon + results positioned below the layer button */}
        <div className="flex flex-col items-end gap-2">
          <button
            onClick={() => setSearchOpen((s) => !s)}
            title="Search"
            className="w-8 h-8 bg-white border border-gray-200 rounded-md flex items-center justify-center hover:bg-gray-50 text-black shadow-sm"
            aria-label="Toggle search"
          >
            <svg className="w-4 h-4 text-current" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 110-15 7.5 7.5 0 010 15z" />
            </svg>
          </button>

          {searchOpen && (
            <div className="w-64 bg-white border border-gray-200 rounded-md shadow-lg p-2">
                <label className="sr-only">Search parcels</label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    const v = e.target.value;
                    setSearchQuery(v);
                    setHighlighted(-1);
                    if (!v) {
                      setSuggestions([]);
                      return;
                    }
                    const q = v.toLowerCase();
                    const matches = parcels.filter(p => (
                      (p.plot_number && String(p.plot_number).toLowerCase().includes(q)) ||
                      (p.owner_name && String(p.owner_name).toLowerCase().includes(q))
                    ));
                    setSuggestions(matches.slice(0, 6));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setHighlighted((h) => Math.min((suggestions.length - 1), h + 1));
                      return;
                    }
                    if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setHighlighted((h) => Math.max(-1, h - 1));
                      return;
                    }
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const q = searchQuery.trim();
                      if (!q || !mapInstance) return;

                      // If a suggestion highlighted, choose it
                      if (highlighted >= 0 && suggestions[highlighted]) {
                        const found = suggestions[highlighted];
                        // center and select
                        if (found.geom) {
                          try {
                            const format = new GeoJSON();
                            const result = format.readFeature(found.geom, { featureProjection: 'EPSG:3857' });
                            const feature = Array.isArray(result) ? result[0] : result;
                            if (feature && typeof feature.getGeometry === 'function') {
                              const geom = feature.getGeometry();
                              if (geom) {
                                const extent = geom.getExtent();
                                if (extent && mapInstance) {
                                  const center = [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2];
                                  mapInstance.getView().animate({ center, zoom: 18, duration: 800 });
                                }
                              }
                            }
                          } catch (err) {
                            console.error('Error reading feature geometry', err);
                          }
                        }
                        setSelectedParcel(found);
                        if (onParcelClick) onParcelClick(found);
                        setSearchOpen(false);
                        setSearchQuery('');
                        setSuggestions([]);
                        setHighlighted(-1);
                        return;
                      }

                      // Coordinate search: lon,lat or lat lon
                      const coordMatch = q.match(/^(-?\d+\.?\d*)[,\s]+(-?\d+\.?\d*)$/);
                      if (coordMatch) {
                        const lon = parseFloat(coordMatch[1]);
                        const lat = parseFloat(coordMatch[2]);
                        try {
                          const center = transform([lon, lat], 'EPSG:4326', 'EPSG:3857');
                          mapInstance.getView().animate({ center, zoom: 18, duration: 800 });
                        } catch (err) {
                          console.error('Coordinate transform error', err);
                        }
                        setSearchOpen(false);
                        setSearchQuery('');
                        setSuggestions([]);
                        setHighlighted(-1);
                        return;
                      }

                      // Parcel search by plot_number or owner_name (fallback to first suggestion)
                      const found = suggestions.length > 0 ? suggestions[0] : parcels.find(p => (
                        (p.plot_number && String(p.plot_number).toLowerCase() === q.toLowerCase()) ||
                        (p.owner_name && String(p.owner_name).toLowerCase().includes(q.toLowerCase()))
                      ));

                      if (found) {
                        if (found.geom) {
                          try {
                            const format = new GeoJSON();
                            const result = format.readFeature(found.geom, { featureProjection: 'EPSG:3857' });
                            const feature = Array.isArray(result) ? result[0] : result;
                            if (feature && typeof feature.getGeometry === 'function') {
                              const geom = feature.getGeometry();
                              if (geom) {
                                const extent = geom.getExtent();
                                if (extent && mapInstance) {
                                  const center = [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2];
                                  mapInstance.getView().animate({ center, zoom: 18, duration: 800 });
                                }
                              }
                            }
                          } catch (err) {
                            console.error('Error reading feature geometry', err);
                          }
                        }
                        setSelectedParcel(found);
                        if (onParcelClick) onParcelClick(found);
                        setSearchOpen(false);
                        setSearchQuery('');
                        setSuggestions([]);
                        setHighlighted(-1);
                        return;
                      }

                      alert('No parcel found for: ' + q);
                    }
                  }}
                  placeholder="Search plot number or owner..."
                  className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                />
                {suggestions.length > 0 && (
                  <ul className="mt-1 max-h-40 overflow-auto border border-gray-200 rounded bg-white text-xs">
                    {suggestions.map((s, idx) => (
                      <li
                        key={s.id || idx}
                        onMouseEnter={() => setHighlighted(idx)}
                        onMouseLeave={() => setHighlighted(-1)}
                        onClick={() => {
                          const found = s;
                          if (found.geom && mapInstance) {
                            try {
                              const format = new GeoJSON();
                              const result = format.readFeature(found.geom, { featureProjection: 'EPSG:3857' });
                              const feature = Array.isArray(result) ? result[0] : result;
                              if (feature && typeof feature.getGeometry === 'function') {
                                const geom = feature.getGeometry();
                                if (geom) {
                                  const extent = geom.getExtent();
                                  if (extent) {
                                    const center = [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2];
                                    mapInstance.getView().animate({ center, zoom: 18, duration: 800 });
                                  }
                                }
                              }
                            } catch (err) {
                              console.error('Error reading feature geometry', err);
                            }
                          }
                          setSelectedParcel(found);
                          if (onParcelClick) onParcelClick(found);
                          setSearchOpen(false);
                          setSearchQuery('');
                          setSuggestions([]);
                          setHighlighted(-1);
                        }}
                        className={`px-2 py-1 cursor-pointer hover:bg-gray-100 ${highlighted === idx ? 'bg-blue-50' : ''}`}
                      >
                        <div className="font-medium">{s.plot_number || s.id}</div>
                        <div className="text-gray-500">{s.owner_name || ''}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
        </div>
      </div>

      {/* Legend - Moved to bottom right */}
      <div className="absolute bottom-4 right-4 z-[100] bg-white px-4 py-3 rounded-lg shadow-lg border border-gray-200 w-48">
        <h3 className="font-bold text-sm mb-2">Legend</h3>
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded border-2 flex-shrink-0" style={{ backgroundColor: 'rgba(239, 68, 68, 0.6)', borderColor: '#DC2626' }} />
            <span className="truncate">Residential</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded border-2 flex-shrink-0" style={{ backgroundColor: 'rgba(59, 130, 246, 0.6)', borderColor: '#2563EB' }} />
            <span className="truncate">Commercial</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded border-2 flex-shrink-0" style={{ backgroundColor: 'rgba(234, 179, 8, 0.6)', borderColor: '#CA8A04' }} />
            <span className="truncate">Industrial</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded border-2 flex-shrink-0" style={{ backgroundColor: 'rgba(168, 85, 247, 0.6)', borderColor: '#9333EA' }} />
            <span className="truncate">Mixed Use</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded border-2 flex-shrink-0" style={{ backgroundColor: 'rgba(0, 0, 0, 0.2)', borderColor: '#000' }} />
            <span className="truncate">Buildings</span>
          </div>
          <div className="border-t border-gray-200 my-2" />
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded border-2 flex-shrink-0" style={{ borderColor: '#06B6D4', borderWidth: '3px', backgroundColor: 'transparent' }} />
            <span className="truncate text-gray-600">Selected</span>
          </div>
        </div>
      </div>

      {/* Context Menu */}
      <FeatureContextMenu
        visible={contextMenu.visible}
        position={contextMenu.position}
        feature={contextMenu.feature}
        isSelected={contextMenu.feature?.getProperties()?.id ? selectedParcelIds.has(contextMenu.feature.getProperties().id) : false}
        onClose={handleContextMenuClose}
        onSelect={handleSelect}
        onDeselect={handleDeselect}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onViewDetails={handleViewDetails}
      />

      {/* Details Panel */}
      {detailsPanel.visible && detailsPanel.feature && (
        <div className="absolute top-4 left-4 z-[1000] bg-white rounded-lg shadow-xl border border-gray-300 w-80 max-h-[80vh] overflow-auto">
          <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-900">Feature Details</h3>
            <button
              onClick={() => setDetailsPanel({ visible: false, feature: null })}
              className="text-gray-500 hover:text-gray-700 p-1 hover:bg-gray-100 rounded"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="p-4">
            {(() => {
              const props = detailsPanel.feature.getProperties();
              const geometry = detailsPanel.feature.getGeometry();
              let center: number[] | null = null;
              let areaM2: number | null = null;
              
              if (geometry) {
                try {
                  const extent = geometry.getExtent();
                  center = [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2];
                  const [lon, lat] = toLonLat(center);
                  center = [lat, lon];
                  
                  const area = (window as any).ol?.sphere?.getArea ? (window as any).ol.sphere.getArea(geometry) : null;
                  if (area) {
                    areaM2 = Math.round(area);
                  }
                } catch (err) {
                  console.error('Error calculating geometry properties', err);
                }
              }

              return (
                <div className="space-y-3">
                  {/* Plot Number */}
                  {props.plot_number && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase">Plot Number</div>
                      <div className="text-sm text-gray-900 mt-1">{props.plot_number}</div>
                    </div>
                  )}

                  {/* Owner Information */}
                  {props.owner_name && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase">Owner Name</div>
                      <div className="text-sm text-gray-900 mt-1">{props.owner_name}</div>
                    </div>
                  )}

                  {props.owner_contact && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase">Contact</div>
                      <div className="text-sm text-gray-900 mt-1">{props.owner_contact}</div>
                    </div>
                  )}

                  {props.owner_email && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase">Email</div>
                      <div className="text-sm text-gray-900 mt-1">{props.owner_email}</div>
                    </div>
                  )}

                  {/* Zone & Land Use */}
                  {props.zone_type && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase">Zone Type</div>
                      <div className="text-sm text-gray-900 mt-1 capitalize">{props.zone_type.replace('_', ' ')}</div>
                    </div>
                  )}

                  {props.land_use && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase">Land Use</div>
                      <div className="text-sm text-gray-900 mt-1">{props.land_use}</div>
                    </div>
                  )}

                  {/* Area */}
                  {(props.area_m2 || areaM2) && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase">Area</div>
                      <div className="text-sm text-gray-900 mt-1">
                        {(props.area_m2 || areaM2).toLocaleString()} m²
                        <span className="text-gray-500 ml-2">
                          ({((props.area_m2 || areaM2) / 10000).toFixed(4)} ha)
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Coordinates */}
                  {center && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase">Center Coordinates</div>
                      <div className="text-sm text-gray-900 mt-1 font-mono">
                        {center[0].toFixed(6)}, {center[1].toFixed(6)}
                      </div>
                    </div>
                  )}

                  {/* Status */}
                  {props.status && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase">Status</div>
                      <div className="text-sm text-gray-900 mt-1 capitalize">{props.status}</div>
                    </div>
                  )}

                  {/* Deed Number */}
                  {props.deed_number && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase">Deed Number</div>
                      <div className="text-sm text-gray-900 mt-1">{props.deed_number}</div>
                    </div>
                  )}

                  {/* Building Image */}
                  {props.building_image_url && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase mb-2">Building Image</div>
                      <img 
                        src={props.building_image_url} 
                        alt="Building" 
                        className="w-full rounded border border-gray-200"
                      />
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
