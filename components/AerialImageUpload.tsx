'use client';

import { useState } from 'react';

interface AerialImageUploadProps {
  onUploadComplete: () => void;
}

export default function AerialImageUpload({ onUploadComplete }: AerialImageUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [north, setNorth] = useState('');
  const [south, setSouth] = useState('');
  const [east, setEast] = useState('');
  const [west, setWest] = useState('');
  const [isGeoreferenced, setIsGeoreferenced] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
      
      // Generate preview for images
      if (selectedFile.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreview(reader.result as string);
        };
        reader.readAsDataURL(selectedFile);
      }
      
      // Auto-fill name if empty
      if (!name) {
        const fileName = selectedFile.name.replace(/\.[^/.]+$/, '');
        setName(fileName);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      setError('Please select a file');
      return;
    }

    if (!name) {
      setError('Please enter a name for the layer');
      return;
    }

    if (!isGeoreferenced) {
      if (!north || !south || !east || !west) {
        setError('Please enter all coordinates');
        return;
      }

      // Validate coordinates
      const nVal = parseFloat(north);
      const sVal = parseFloat(south);
      const eVal = parseFloat(east);
      const wVal = parseFloat(west);

      if (isNaN(nVal) || isNaN(sVal) || isNaN(eVal) || isNaN(wVal)) {
        setError('Coordinates must be valid numbers');
        return;
      }

      if (nVal <= sVal) {
        setError('North coordinate must be greater than South');
        return;
      }

      if (eVal <= wVal) {
        setError('East coordinate must be greater than West');
        return;
      }
    }

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', name);
      formData.append('isGeoreferenced', isGeoreferenced.toString());
      
      const bounds = {
        north: parseFloat(north),
        south: parseFloat(south),
        east: parseFloat(east),
        west: parseFloat(west)
      };
      formData.append('bounds', JSON.stringify(bounds));

      const response = await fetch('/api/aerial-images', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const text = await response.text();
        const data = text ? JSON.parse(text) : {};
        const errorMessage = data.error || 'Upload failed';
        const errorDetails = data.details ? `\n\nDetails: ${data.details}` : '';
        const errorHint = data.hint ? `\n\n${data.hint}` : '';
        throw new Error(errorMessage + errorDetails + errorHint);
      }

      // Reset form
      setFile(null);
      setName('');
      setNorth('');
      setSouth('');
      setEast('');
      setWest('');
      setIsGeoreferenced(false);
      setPreview(null);
      
      onUploadComplete();
      alert('Aerial image uploaded successfully!');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-white/70 mb-2">
          Layer Name *
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Drone Survey 2024"
          className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-md text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-white/20"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-white/70 mb-2">
          Image File * (Max 5GB)
        </label>
        <input
          type="file"
          onChange={handleFileChange}
          accept="image/*,.tif,.tiff"
          className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-md text-white file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20"
          required
        />
        {file && (
          <p className="mt-1 text-xs text-white/50">
            {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
          </p>
        )}
      </div>

      {preview && (
        <div className="border border-white/10 rounded-md p-2 bg-black/20">
          <img src={preview} alt="Preview" className="max-h-40 mx-auto" />
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="georeferenced"
          checked={isGeoreferenced}
          onChange={(e) => setIsGeoreferenced(e.target.checked)}
          className="w-4 h-4 bg-black/30 border-white/10 rounded"
        />
        <label htmlFor="georeferenced" className="text-sm text-white/70">
          Image is already georeferenced (GeoTIFF)
        </label>
      </div>

      {!isGeoreferenced && (
        <div className="space-y-3 bg-black/20 p-4 rounded-md border border-white/10">
          <p className="text-xs text-white/60">
            Enter the geographic coordinates for image corners:
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-white/60 mb-1">
                North (Latitude)
              </label>
              <input
                type="number"
                step="any"
                value={north}
                onChange={(e) => setNorth(e.target.value)}
                placeholder="e.g., 6.5"
                className="w-full px-2 py-1.5 text-sm bg-black/30 border border-white/10 rounded-md text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-white/20"
                required={!isGeoreferenced}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-white/60 mb-1">
                South (Latitude)
              </label>
              <input
                type="number"
                step="any"
                value={south}
                onChange={(e) => setSouth(e.target.value)}
                placeholder="e.g., 6.4"
                className="w-full px-2 py-1.5 text-sm bg-black/30 border border-white/10 rounded-md text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-white/20"
                required={!isGeoreferenced}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-white/60 mb-1">
                East (Longitude)
              </label>
              <input
                type="number"
                step="any"
                value={east}
                onChange={(e) => setEast(e.target.value)}
                placeholder="e.g., -2.2"
                className="w-full px-2 py-1.5 text-sm bg-black/30 border border-white/10 rounded-md text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-white/20"
                required={!isGeoreferenced}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-white/60 mb-1">
                West (Longitude)
              </label>
              <input
                type="number"
                step="any"
                value={west}
                onChange={(e) => setWest(e.target.value)}
                placeholder="e.g., -2.4"
                className="w-full px-2 py-1.5 text-sm bg-black/30 border border-white/10 rounded-md text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-white/20"
                required={!isGeoreferenced}
              />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded p-2">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={uploading}
        className="w-full bg-white/10 hover:bg-white/20 disabled:bg-white/5 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg transition-all duration-200 font-medium border border-white/20"
      >
        {uploading ? 'Uploading...' : 'Upload Aerial Image'}
      </button>
    </form>
  );
}
