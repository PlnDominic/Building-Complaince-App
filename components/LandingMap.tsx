'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import ShapefileUpload from './ShapefileUpload';
import AerialImageUpload from './AerialImageUpload';
import GeoreferencingTool from './GeoreferencingTool';

const EnhancedMap = dynamic(() => import('@/components/EnhancedMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-screen flex items-center justify-center bg-gray-100">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading map...</p>
      </div>
    </div>
  ),
});

interface UploadedShapefile {
  id: string;
  name: string;
  data: any;
  feature_count?: number;
  created_at?: string;
}

export default function LandingMap() {
  const [parcels, setParcels] = useState<any[]>([]);
  const [uploadedShapefiles, setUploadedShapefiles] = useState<UploadedShapefile[]>([]);
  const [selectedParcel, setSelectedParcel] = useState<any>(null);
  const [showForm, setShowForm] = useState(true);
  const [activeTab, setActiveTab] = useState<'add' | 'upload' | 'aerial'>('add');
  const [isLoadingShapefiles, setIsLoadingShapefiles] = useState(true);
  const [shapefileError, setShapefileError] = useState<string | null>(null);
  const [aerialImages, setAerialImages] = useState<any[]>([]);
  const [isLoadingAerialImages, setIsLoadingAerialImages] = useState(true);
  const [georeferencingImage, setGeoreferencingImage] = useState<any | null>(null);

  const extractParcelsFromGeoJSON = useCallback((geojson: any, shapefileId: string) => {
    if (!geojson?.features || !Array.isArray(geojson.features)) {
      return [];
    }

    return geojson.features.map((feature: any, index: number) => ({
      id: `${shapefileId}-${index}`,
      shapefileId,
      plot_number: feature?.properties?.plot_number || feature?.properties?.PLOT_NO || `Import-${index + 1}`,
      owner_name: feature?.properties?.owner_name || feature?.properties?.OWNER || '',
      owner_contact: feature?.properties?.contact || feature?.properties?.OWNER_CONTACT || '',
      owner_email: feature?.properties?.owner_email || feature?.properties?.EMAIL || '',
      zone_type: (feature?.properties?.zone_type || feature?.properties?.ZONE || 'residential').toLowerCase(),
      land_use: feature?.properties?.land_use || feature?.properties?.LANDUSE || '',
      area_m2: feature?.properties?.area_m2 || feature?.properties?.AREA || 0,
      deed_number: feature?.properties?.deed_number || feature?.properties?.DEED || '',
      geom: feature?.geometry,
      status: feature?.properties?.status || 'active',
      building_image_url: feature?.properties?.building_image_url || null,
    }));
  }, []);

  const loadShapefiles = useCallback(async () => {
    setIsLoadingShapefiles(true);
    setShapefileError(null);

    try {
      const response = await fetch('/api/shapefiles');

      if (!response.ok) {
        throw new Error(`Failed to load shapefiles: ${response.status}`);
      }

      const text = await response.text();
      const data = text ? JSON.parse(text) : [];
      const shapefiles: UploadedShapefile[] = Array.isArray(data)
        ? data.map((record: any) => ({
            id: record.id,
            name: record.name,
            data: record.geojson,
            feature_count: record.feature_count,
            created_at: record.created_at,
          }))
        : [];

      setUploadedShapefiles(shapefiles);

      const combinedParcels = shapefiles.flatMap((record) =>
        extractParcelsFromGeoJSON(record.data, record.id)
      );
      setParcels(combinedParcels);
    } catch (error) {
      console.error('Failed to load shapefiles:', error);
      setShapefileError('Failed to load shapefiles. Please refresh or try again later.');
    } finally {
      setIsLoadingShapefiles(false);
    }
  }, [extractParcelsFromGeoJSON]);

  const loadAerialImages = useCallback(async () => {
    setIsLoadingAerialImages(true);
    try {
      const response = await fetch('/api/aerial-images');
      if (!response.ok) {
        throw new Error(`Failed to load aerial images: ${response.status}`);
      }
      const text = await response.text();
      const data = text ? JSON.parse(text) : [];
      setAerialImages(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load aerial images:', error);
    } finally {
      setIsLoadingAerialImages(false);
    }
  }, []);

  useEffect(() => {
    loadShapefiles();
    loadAerialImages();
  }, [loadShapefiles, loadAerialImages]);

  const handleShapefileUpload = useCallback(async (geojson: any, fileName: string) => {
    try {
      setShapefileError(null);
      const featureCount = Array.isArray(geojson?.features) ? geojson.features.length : 0;

      const response = await fetch('/api/shapefiles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: fileName,
          geojson,
          featureCount,
        }),
      });

      if (!response.ok) {
        const message = await response.text().catch(() => '');
        throw new Error(message || `Failed to save shapefile (${response.status})`);
      }

      const text = await response.text();
      const saved = text ? JSON.parse(text) : {};
      const record: UploadedShapefile = {
        id: saved.id,
        name: saved.name ?? fileName,
        data: saved.geojson ?? geojson,
        feature_count: saved.feature_count ?? featureCount,
        created_at: saved.created_at,
      };

      setUploadedShapefiles((prev) => [...prev, record]);
      setParcels((prev) => [
        ...prev,
        ...extractParcelsFromGeoJSON(record.data, record.id),
      ]);

      setShapefileError(null);

      alert(`Successfully imported ${record.feature_count ?? featureCount} parcel(s) from ${record.name}`);
    } catch (error) {
      console.error('Shapefile persistence error:', error);
      alert('Failed to save shapefile. Please try again.');
      setShapefileError('Failed to save shapefile. Please try again.');
    }
  }, [extractParcelsFromGeoJSON]);

  const handleRemoveShapefile = useCallback(async (shapefileId: string) => {
    try {
      const response = await fetch(`/api/shapefiles?id=${encodeURIComponent(shapefileId)}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const message = await response.text().catch(() => '');
        throw new Error(message || `Failed to delete shapefile (${response.status})`);
      }

      setUploadedShapefiles((prev) => prev.filter((sf) => sf.id !== shapefileId));
      setParcels((prev) => prev.filter((parcel) => parcel.shapefileId !== shapefileId));

      if (selectedParcel?.shapefileId === shapefileId) {
        setSelectedParcel(null);
      }

      setShapefileError(null);
    } catch (error) {
      console.error('Failed to remove shapefile:', error);
      alert('Failed to remove shapefile. Please try again.');
      setShapefileError('Failed to remove shapefile. Please try again.');
    }
  }, [selectedParcel]);

  interface FormData {
    plot_number: string;
    owner_name: string;
    owner_contact: string;
    zone_type: string;
    land_use: string;
    building_image: File | null;
  }

  const [formData, setFormData] = useState<FormData>({
    plot_number: '',
    owner_name: '',
    owner_contact: '',
    zone_type: 'residential',
    land_use: '',
    building_image: null
  });
  
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (e.target.name === 'building_image' && (e.target as HTMLInputElement).files?.[0]) {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        setFormData({
          ...formData,
          building_image: file
        });
        // Create preview URL
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    } else {
      setFormData({
        ...formData,
        [e.target.name]: e.target.value,
      });
    }
  };

  // Update form when a parcel is selected
  useEffect(() => {
    if (selectedParcel) {
      setFormData({
        plot_number: selectedParcel.plot_number || '',
        owner_name: selectedParcel.owner_name || '',
        owner_contact: selectedParcel.owner_contact || '',
        zone_type: selectedParcel.zone_type || 'residential',
        land_use: selectedParcel.land_use || '',
        building_image: null
      });
      setImagePreview(selectedParcel.building_image_url || null);
      setActiveTab('add');
      setShowForm(true);
    }
  }, [selectedParcel]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedParcel = {
      id: selectedParcel?.id || Date.now().toString(),
      plot_number: formData.plot_number,
      owner_name: formData.owner_name,
      owner_contact: formData.owner_contact,
      zone_type: formData.zone_type,
      land_use: formData.land_use,
      geom: selectedParcel?.geom, // Keep existing geometry
      status: 'active',
      building_image_url: selectedParcel?.building_image_url || null,
    };

    // If there's a new image, update the preview URL
    if (formData.building_image && imagePreview) {
      updatedParcel.building_image_url = imagePreview;
    } else if (selectedParcel?.building_image_url) {
      // Keep the existing image if no new one is uploaded
      updatedParcel.building_image_url = selectedParcel.building_image_url;
    }

    if (selectedParcel) {
      // Update existing parcel
      setParcels(parcels.map(p => p.id === selectedParcel.id ? updatedParcel : p));
    } else {
      // Add new parcel (this won't have geometry since we removed the coordinates input)
      alert('Please select a parcel from the map to edit or upload a shapefile.');
      return;
    }
    
    // Reset selection after update
    setSelectedParcel(null);

    // Reset form
    setFormData({
      plot_number: '',
      owner_name: '',
      owner_contact: '',
      zone_type: 'residential',
      land_use: '',
      building_image: null
    });
    setImagePreview(null);
    setSelectedParcel(null);

    alert(`Parcel ${selectedParcel ? 'updated' : 'added'} successfully!`);
  };

  const handleDeleteParcel = (id: string) => {
    setParcels(parcels.filter(p => p.id !== id));
  };

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden">
      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Combined Sidebar */}
        <div className={`${showForm ? 'w-72' : 'w-0'} transition-all duration-300 border-r border-white/10 overflow-hidden flex flex-col relative backdrop-blur-md bg-black/60`}>
          {/* Sidebar Header */}
          <div className="p-3 border-b border-white/10 flex items-center justify-between backdrop-blur-md bg-black/60 shadow-lg">
            <h2 className="text-sm font-bold text-white">Parcel Management</h2>
            <button
              onClick={() => setShowForm(!showForm)}
              className="p-1.5 hover:bg-white/5 rounded-md transition-all duration-200 text-white"
            >
              <svg className="w-4 h-4 text-current" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* Tabs */}
          <div className="flex border-b border-white/10 text-sm">
            <button 
              className={`flex-1 py-2 font-medium transition-all duration-200 backdrop-blur-md ${activeTab === 'add' ? 'text-white border-b-2 border-white bg-black/30' : 'text-white/60 hover:text-white hover:bg-black/20'}`}
              onClick={() => setActiveTab('add')}
            >
              Parcel
            </button>
            <button 
              className={`flex-1 py-2 font-medium transition-all duration-200 backdrop-blur-md ${activeTab === 'upload' ? 'text-white border-b-2 border-white bg-black/30' : 'text-white/60 hover:text-white hover:bg-black/20'}`}
              onClick={() => setActiveTab('upload')}
            >
              Shapefile
            </button>
            <button 
              className={`flex-1 py-2 font-medium transition-all duration-200 backdrop-blur-md ${activeTab === 'aerial' ? 'text-white border-b-2 border-white bg-black/30' : 'text-white/60 hover:text-white hover:bg-black/20'}`}
              onClick={() => setActiveTab('aerial')}
            >
              Aerial
            </button>
          </div>

          {/* Add Parcel Form */}
          <div className={`${activeTab === 'add' ? 'block' : 'hidden'} flex-1 flex flex-col backdrop-blur-md bg-black/60`}>
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4 text-sm">
              <div>
                <label className="block text-sm font-medium text-white/70 mb-1">
                Plot Number *
                </label>
              <input
                type="text"
                name="plot_number"
                value={formData.plot_number}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all duration-200"
                placeholder="e.g., R-001"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/70 mb-1">
              Owner Name *
              </label>
              <input
                type="text"
                name="owner_name"
                value={formData.owner_name}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-md text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all duration-200"
                placeholder="e.g., John Doe"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/70 mb-1">
              Owner Contact
              </label>
              <input
                type="tel"
                name="owner_contact"
                value={formData.owner_contact}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-md text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all duration-200"
                placeholder="+233200000000"
              />
            </div>

            <div className="relative">
              <label className="block text-sm font-medium text-white/70 mb-1">
              Zone Type *
              </label>
              <select
                name="zone_type"
                value={formData.zone_type}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-white/20 transition-all duration-200 appearance-none cursor-pointer"
              >
                <option value="residential" className="bg-black/90 text-white py-2">Residential</option>
                <option value="commercial" className="bg-black/90 text-white py-2">Commercial</option>
                <option value="industrial" className="bg-black/90 text-white py-2">Industrial</option>
                <option value="mixed_use" className="bg-black/90 text-white py-2">Mixed Use</option>
              </select>
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none text-white/70">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-white/70 mb-1">
              Land Use
              </label>
              <input
                type="text"
                name="land_use"
                value={formData.land_use}
                onChange={handleInputChange}
                className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-md text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all duration-200"
                placeholder="e.g., Single Family Dwelling"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/70 mb-1">
                Building Image
              </label>
              <div className="mt-1 flex items-center">
                <label className="cursor-pointer py-2 px-3 bg-white/5 border border-white/10 rounded-md text-sm font-medium text-white/80 hover:bg-white/10 hover:border-white/20 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all duration-200">
                  Upload Image
                  <input
                    type="file"
                    name="building_image"
                    accept="image/*"
                    onChange={handleInputChange}
                    className="sr-only"
                  />
                </label>
                {imagePreview && (
                  <div className="ml-3">
                    <div className="h-10 w-10 rounded overflow-hidden border border-white/20">
                      <img src={imagePreview} alt="Building preview" className="h-full w-full object-cover" />
                    </div>
                  </div>
                )}
              </div>
              <p className="mt-1 text-sm text-white/50">
                Upload an image of the building document
              </p>
            </div>

            <div className="pt-2">
              {selectedParcel ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedParcel(null);
                    setFormData({
                      plot_number: '',
                      owner_name: '',
                      owner_contact: '',
                      zone_type: 'residential',
                      land_use: '',
                      building_image: null
                    });
                  }}
                  className="w-full bg-white/5 text-white py-2 px-4 rounded-lg border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-200 font-medium"
                >
                  Clear Selection
                </button>
              ) : (
                <p className="text-xs text-gray-500 text-center">
                  Select a parcel from the map to edit its details
                </p>
              )}
            </div>

            <button
              type="submit"
              className={`w-full ${
                selectedParcel 
                  ? 'bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 hover:border-white/40' 
                  : 'bg-white/5 hover:bg-white/10 backdrop-blur-sm border border-white/10 hover:border-white/30'
              } text-white py-2 px-4 rounded-lg transition-all duration-200 font-medium mt-4`}
            >
              {selectedParcel ? 'Update Parcel' : 'Add New Parcel'}
            </button>
          </form>
          </div>

          {/* Upload File Tab */}
          <div className={`${activeTab === 'upload' ? 'block' : 'hidden'} flex-1 flex flex-col backdrop-blur-md bg-black/60`}>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <h3 className="block text-sm font-medium text-white/70 mb-3">Upload Shapefile</h3>
                <div className="bg-black/30 border border-white/10 rounded-lg p-4">
                  <ShapefileUpload 
                    onGeoJSONLoaded={handleShapefileUpload}
                    onError={(error) => {
                      console.error('Shapefile upload error:', error);
                      setShapefileError(error);
                    }}
                  />
                </div>

                {shapefileError && (
                  <div className="mt-2 text-sm text-red-300">
                    {shapefileError}
                  </div>
                )}
                
                <div className="mt-4">
                    <h3 className="text-sm font-medium text-white/70 mb-3">Uploaded Shapefiles</h3>
                    <div className="space-y-2 bg-black/30 border border-white/10 rounded-lg p-4 min-h-[3.5rem]">
                      {isLoadingShapefiles && (
                        <div className="text-sm text-white/60">Loading shapefiles...</div>
                      )}

                      {!isLoadingShapefiles && uploadedShapefiles.length === 0 && (
                        <div className="text-sm text-white/60">No shapefiles uploaded yet.</div>
                      )}

                      {!isLoadingShapefiles && uploadedShapefiles.length > 0 && (
                        uploadedShapefiles.map((shapefile) => (
                          <div
                            key={shapefile.id}
                            className="flex items-center justify-between bg-black/40 backdrop-blur-sm p-3 rounded-md border border-white/10 hover:bg-black/50 transition-all duration-200"
                          >
                            <div className="flex flex-col">
                              <span className="text-sm text-white/80 truncate">{shapefile.name}</span>
                              {typeof shapefile.feature_count === 'number' && (
                                <span className="text-xs text-white/50">{shapefile.feature_count} feature(s)</span>
                              )}
                            </div>
                            <button
                              onClick={() => handleRemoveShapefile(shapefile.id)}
                              className="text-white/60 hover:text-white/90 p-1.5 hover:bg-black/50 rounded-md transition-all duration-200"
                              title="Remove shapefile"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Aerial Images Tab */}
          <div className={`${activeTab === 'aerial' ? 'block' : 'hidden'} flex-1 flex flex-col backdrop-blur-md bg-black/60`}>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <h3 className="block text-sm font-medium text-white/70 mb-3">Upload Aerial Image</h3>
                <div className="bg-black/30 border border-white/10 rounded-lg p-4">
                  <AerialImageUpload onUploadComplete={loadAerialImages} />
                </div>

                <div className="mt-4">
                  <h3 className="text-sm font-medium text-white/70 mb-3">Uploaded Aerial Images</h3>
                  <div className="space-y-2 bg-black/30 border border-white/10 rounded-lg p-4 min-h-[3.5rem]">
                    {isLoadingAerialImages && (
                      <div className="text-sm text-white/60">Loading aerial images...</div>
                    )}

                    {!isLoadingAerialImages && aerialImages.length === 0 && (
                      <div className="text-sm text-white/60">No aerial images uploaded yet.</div>
                    )}

                    {!isLoadingAerialImages && aerialImages.length > 0 && (
                      aerialImages.map((img) => (
                        <div
                          key={img.id}
                          className="flex items-center justify-between bg-black/40 backdrop-blur-sm p-3 rounded-md border border-white/10 hover:bg-black/50 transition-all duration-200"
                        >
                          <div className="flex flex-col">
                            <span className="text-sm text-white/80 truncate">{img.name}</span>
                            <span className="text-xs text-white/50">
                              {(img.file_size / 1024 / 1024).toFixed(2)} MB
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setGeoreferencingImage(img)}
                              className="text-white/60 hover:text-white/90 p-1.5 hover:bg-black/50 rounded-md transition-all duration-200"
                              title="Adjust position"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                              </svg>
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`Delete ${img.name}?`)) {
                                  try {
                                    const response = await fetch(`/api/aerial-images?id=${img.id}`, {
                                      method: 'DELETE',
                                    });
                                    if (response.ok) {
                                      loadAerialImages();
                                    }
                                  } catch (error) {
                                    console.error('Failed to delete aerial image:', error);
                                  }
                                }
                              }}
                              className="text-white/60 hover:text-white/90 p-1.5 hover:bg-black/50 rounded-md transition-all duration-200"
                              title="Remove aerial image"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

        {/* Map Area */}
        <div className="flex-1 relative">
          <EnhancedMap
            parcels={parcels}
            buildings={[]}
            height="100%"
            aerialImages={aerialImages}
            onParcelClick={setSelectedParcel}
            onParcelDelete={(parcel) => {
              setParcels(parcels.filter(p => p.id !== parcel.id));
              if (selectedParcel?.id === parcel.id) {
                setSelectedParcel(null);
              }
            }}
            onParcelUpdate={(parcel) => {
              setParcels(parcels.map(p => p.id === parcel.id ? parcel : p));
            }}
          />

          {/* Toggle Sidebar Button (when hidden) */}
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="absolute left-0 top-32 bg-white/10 backdrop-blur-sm border border-white/20 rounded-r-lg p-2 shadow-lg hover:bg-white/20 hover:border-white/30 transition-all duration-200 z-[50]"
            >
              <svg className="w-5 h-5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Georeferencing Tool Modal */}
      {georeferencingImage && (
        <GeoreferencingTool
          imageUrl={georeferencingImage.file_path}
          imageName={georeferencingImage.name}
          initialBounds={georeferencingImage.bounds}
          onSave={async (newBounds) => {
            try {
              const response = await fetch('/api/aerial-images', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  id: georeferencingImage.id,
                  bounds: newBounds,
                }),
              });

              if (response.ok) {
                await loadAerialImages();
                setGeoreferencingImage(null);
                alert('Image position updated successfully!');
              } else {
                const text = await response.text();
                const error = text ? JSON.parse(text) : {};
                alert(`Failed to update position: ${error.error}`);
              }
            } catch (error) {
              console.error('Failed to update aerial image bounds:', error);
              alert('Failed to update image position');
            }
          }}
          onCancel={() => setGeoreferencingImage(null)}
        />
      )}
    </div>
  );
}
