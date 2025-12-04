'use client';

import React, { useEffect, useRef } from 'react';
import { Feature } from 'ol';
import { Geometry } from 'ol/geom';
import { getArea } from 'ol/sphere';
import { toLonLat } from 'ol/proj';
import GeoJSON from 'ol/format/GeoJSON';

interface FeatureContextMenuProps {
  visible: boolean;
  position: { x: number; y: number };
  feature: Feature<Geometry> | null;
  isSelected: boolean;
  onClose: () => void;
  onSelect: (feature: Feature<Geometry>) => void;
  onDeselect: () => void;
  onEdit: (feature: Feature<Geometry>) => void;
  onDelete: (feature: Feature<Geometry>) => void;
  onViewDetails: (feature: Feature<Geometry>) => void;
}

export default function FeatureContextMenu({
  visible,
  position,
  feature,
  isSelected,
  onClose,
  onSelect,
  onDeselect,
  onEdit,
  onDelete,
  onViewDetails,
}: FeatureContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    if (visible) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [visible, onClose]);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (visible) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [visible, onClose]);

  if (!visible || !feature) return null;

  const properties = feature.getProperties();
  const geometry = feature.getGeometry();

  const handleMeasureArea = () => {
    if (!geometry) return;
    try {
      const area = getArea(geometry);
      const areaM2 = Math.round(area);
      const areaHa = (area / 10000).toFixed(4);
      alert(`Area:\n${areaM2.toLocaleString()} m²\n${areaHa} hectares`);
    } catch (error) {
      console.error('Error measuring area:', error);
      alert('Could not measure area for this feature');
    }
    onClose();
  };

  const handleCopyCoordinates = () => {
    if (!geometry) return;
    try {
      const extent = geometry.getExtent();
      const center = [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2];
      const [lon, lat] = toLonLat(center);
      const coordsText = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
      navigator.clipboard.writeText(coordsText);
      alert(`Coordinates copied to clipboard:\n${coordsText}`);
    } catch (error) {
      console.error('Error copying coordinates:', error);
      alert('Could not copy coordinates');
    }
    onClose();
  };

  const handleZoomToFeature = () => {
    if (!geometry) return;
    try {
      const extent = geometry.getExtent();
      const mapElement = document.querySelector('.ol-viewport') as HTMLElement;
      if (mapElement) {
        const event = new CustomEvent('zoom-to-feature', { detail: { extent } });
        mapElement.dispatchEvent(event);
      }
    } catch (error) {
      console.error('Error zooming to feature:', error);
    }
    onClose();
  };

  const handleExportGeoJSON = () => {
    if (!feature) return;
    try {
      const format = new GeoJSON();
      const geoJSON = format.writeFeatureObject(feature, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326',
      });

      const jsonString = JSON.stringify(geoJSON, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${properties.plot_number || 'feature'}.geojson`;
      a.click();
      URL.revokeObjectURL(url);
      alert('GeoJSON exported successfully!');
    } catch (error) {
      console.error('Error exporting GeoJSON:', error);
      alert('Failed to export GeoJSON');
    }
    onClose();
  };

  const handleViewDetails = () => {
    onViewDetails(feature);
    onClose();
  };

  const handleEdit = () => {
    onEdit(feature);
    onClose();
  };

  const handleDelete = () => {
    if (confirm(`Are you sure you want to delete ${properties.plot_number || 'this feature'}?`)) {
      onDelete(feature);
      onClose();
    }
  };

  return (
    <div
      ref={menuRef}
      className="fixed bg-white border border-gray-300 rounded-lg shadow-xl z-[1000] py-1 min-w-[200px]"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      {/* Header */}
      <div className="px-4 py-2 border-b border-gray-200 bg-gray-50">
        <div className="text-sm font-bold text-gray-900">
          {properties.plot_number || 'Feature'}
        </div>
        {properties.zone_type && (
          <div className="text-xs text-gray-500 capitalize">
            {properties.zone_type.replace('_', ' ')}
          </div>
        )}
      </div>

      {/* Menu Items */}
      <div className="py-1">
        {/* Select/Deselect Feature */}
        {isSelected ? (
          <button
            onClick={() => {
              onDeselect();
              onClose();
            }}
            className="w-full px-4 py-2 text-sm text-left hover:bg-blue-50 flex items-center gap-3 transition-colors"
          >
            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span>Deselect Feature</span>
          </button>
        ) : (
          <button
            onClick={() => {
              if (feature) onSelect(feature);
              onClose();
            }}
            className="w-full px-4 py-2 text-sm text-left hover:bg-blue-50 flex items-center gap-3 transition-colors"
          >
            <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Select Feature</span>
          </button>
        )}

        <div className="border-t border-gray-200 my-1" />

        {/* View Details */}
        <button
          onClick={handleViewDetails}
          className="w-full px-4 py-2 text-sm text-left hover:bg-blue-50 flex items-center gap-3 transition-colors"
        >
          <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>View Details</span>
        </button>

        {/* Edit Properties */}
        <button
          onClick={handleEdit}
          className="w-full px-4 py-2 text-sm text-left hover:bg-blue-50 flex items-center gap-3 transition-colors"
        >
          <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          <span>Edit Properties</span>
        </button>

        <div className="border-t border-gray-200 my-1" />

        {/* Measure Area */}
        <button
          onClick={handleMeasureArea}
          className="w-full px-4 py-2 text-sm text-left hover:bg-blue-50 flex items-center gap-3 transition-colors"
        >
          <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
          <span>Measure Area</span>
        </button>

        {/* Copy Coordinates */}
        <button
          onClick={handleCopyCoordinates}
          className="w-full px-4 py-2 text-sm text-left hover:bg-blue-50 flex items-center gap-3 transition-colors"
        >
          <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>Copy Coordinates</span>
        </button>

        {/* Zoom to Feature */}
        <button
          onClick={handleZoomToFeature}
          className="w-full px-4 py-2 text-sm text-left hover:bg-blue-50 flex items-center gap-3 transition-colors"
        >
          <svg className="w-4 h-4 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
          </svg>
          <span>Zoom to Feature</span>
        </button>

        <div className="border-t border-gray-200 my-1" />

        {/* Export GeoJSON */}
        <button
          onClick={handleExportGeoJSON}
          className="w-full px-4 py-2 text-sm text-left hover:bg-blue-50 flex items-center gap-3 transition-colors"
        >
          <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span>Export as GeoJSON</span>
        </button>

        <div className="border-t border-gray-200 my-1" />

        {/* Delete */}
        <button
          onClick={handleDelete}
          className="w-full px-4 py-2 text-sm text-left hover:bg-red-50 flex items-center gap-3 transition-colors text-red-600"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
}
