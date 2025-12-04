'use client';

import { useState, ChangeEvent } from 'react';

interface FileUploadProps {
  label: string;
  accept?: string;
  onFileSelected: (file: File, content: any) => void;
}

export default function FileUpload({ label, accept = '.geojson,.json', onFileSelected }: FileUploadProps) {
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setError('');
    setLoading(true);

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      onFileSelected(file, data);
    } catch (err) {
      setError('Failed to parse file. Please ensure it is valid GeoJSON.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-4">
      <label className="label">{label}</label>
      <div className="flex items-center space-x-3">
        <label className="btn btn-secondary cursor-pointer">
          <input
            type="file"
            accept={accept}
            onChange={handleFileChange}
            className="hidden"
          />
          Choose File
        </label>
        {fileName && (
          <span className="text-sm text-gray-600">{fileName}</span>
        )}
        {loading && (
          <span className="text-sm text-gray-500">Loading...</span>
        )}
      </div>
      {error && (
        <p className="text-red-600 text-sm mt-2">{error}</p>
      )}
    </div>
  );
}
