'use client';

import { useState, ChangeEvent, useRef } from 'react';
import shp from 'shpjs';

interface ShapefileUploadProps {
  onGeoJSONLoaded: (geojson: any, fileName: string) => void;
  onError?: (error: string) => void;
}

export default function ShapefileUpload({ onGeoJSONLoaded, onError }: ShapefileUploadProps) {
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processShapefile = async (file: File) => {
    setLoading(true);
    setError('');

    try {
      // Read file as ArrayBuffer
      const arrayBuffer = await file.arrayBuffer();
      
      // Parse shapefile to GeoJSON
      const geojson = await shp(arrayBuffer);
      
      // Validate GeoJSON structure
      if (!geojson || (Array.isArray(geojson) && geojson.length === 0)) {
        throw new Error('Invalid or empty shapefile');
      }

      // If multiple layers, combine them or use the first one
      const finalGeoJSON = Array.isArray(geojson) ? geojson[0] : geojson;

      // Validate that it has features
      if (!finalGeoJSON.features || finalGeoJSON.features.length === 0) {
        throw new Error('Shapefile contains no features');
      }

      setFileName(file.name);
      await onGeoJSONLoaded(finalGeoJSON, file.name);
      
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to parse shapefile. Please ensure it is a valid shapefile (.shp, .shx, .dbf, .prj).';
      setError(errorMessage);
      if (onError) {
        onError(errorMessage);
      }
      console.error('Shapefile parsing error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file extension
    const validExtensions = ['.zip', '.shp'];
    const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    
    if (!validExtensions.includes(fileExtension)) {
      setError('Please upload a .zip file containing shapefile components or a .shp file');
      return;
    }

    await processShapefile(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    // Check file extension
    const validExtensions = ['.zip', '.shp'];
    const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    
    if (!validExtensions.includes(fileExtension)) {
      setError('Please upload a .zip file containing shapefile components or a .shp file');
      return;
    }

    await processShapefile(file);
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <div className="mb-2">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Upload Shapefile
        </label>
        <p className="text-xs text-gray-500 mb-3">
          Upload a .zip file containing .shp, .shx, .dbf, and .prj files, or a single .shp file
        </p>
      </div>

      {/* Drag and Drop Area */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          dragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-white hover:border-gray-400'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip,.shp"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="space-y-3">
          {/* Upload Icon */}
          <div className="flex justify-center">
            <svg
              className="w-12 h-12 text-black/40"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
          </div>

          {/* Upload Text */}
          <div>
            <button
              type="button"
              onClick={handleButtonClick}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              disabled={loading}
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Processing...
                </>
              ) : (
                <>
                  <svg
                    className="-ml-1 mr-2 h-4 w-4 text-black"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                    />
                  </svg>
                  Choose File
                </>
              )}
            </button>
            <p className="mt-2 text-sm text-gray-500">or drag and drop</p>
          </div>

          {/* File Info */}
          {fileName && !error && (
            <div className="flex items-center justify-center space-x-2 text-sm text-green-600">
              <svg
                className="w-5 h-5 text-black"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span>{fileName} loaded successfully</span>
            </div>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
          <div className="flex items-start">
            <svg
              className="w-5 h-5 text-black/60 mt-0.5 mr-2 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Help Text */}
      <div className="mt-3 text-xs text-gray-500">
        <p className="font-medium mb-1">Supported formats:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>ZIP file containing .shp, .shx, .dbf, and optionally .prj files</li>
          <li>Single .shp file (limited functionality without other components)</li>
        </ul>
      </div>
    </div>
  );
}
