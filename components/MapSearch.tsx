'use client';

import { useState, useCallback, useEffect } from 'react';
import type Map from 'ol/Map';
import { fromLonLat } from 'ol/proj';
import { Point } from 'ol/geom';
import Feature from 'ol/Feature';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { Style, Circle, Fill, Stroke } from 'ol/style';

interface MapSearchProps {
  map: Map | null;
  onParcelSelect?: (parcel: any) => void;
}

interface SearchResult {
  id: string;
  type: 'parcel' | 'zone' | 'coordinate';
  label: string;
  data: any;
}

export default function MapSearch({ map, onParcelSelect }: MapSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const searchParcels = useCallback(async (searchQuery: string) => {
    if (!searchQuery || searchQuery.length < 2) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`/api/parcels/search?q=${encodeURIComponent(searchQuery)}`);

      if (!response.ok) {
        throw new Error(`Search request failed with status ${response.status}`);
      }

      const text = await response.text();
      const data = text ? JSON.parse(text) : [];

      const searchResults: SearchResult[] = Array.isArray(data)
        ? data.map((item: any, index: number) => {
            const fallbackId = [item.project_id, item.plot_number, item.owner_name]
              .filter(Boolean)
              .join('-') || `parcel-${Date.now()}-${index}`;

            return {
              id: item.id ?? fallbackId,
              type: 'parcel',
              label: item.plot_number
                ? `Plot ${item.plot_number}${item.owner_name ? ` - ${item.owner_name}` : ''}`
                : item.owner_name || item.zone_type || 'Parcel',
              data: item,
            };
          })
        : [];

      setResults(searchResults);
      setShowResults(searchResults.length > 0);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
      setShowResults(false);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    const debounce = setTimeout(() => {
      if (query.trim().length > 1) {
        searchParcels(query);
      } else {
        setResults([]);
        setShowResults(false);
      }
    }, 300);

    return () => clearTimeout(debounce);
  }, [query, searchParcels]);

  const handleResultClick = (result: SearchResult) => {
    if (!map) return;
    
    // Collapse the search panel
    setIsExpanded(false);
    setShowResults(false);
    setQuery('');

    if (result.type === 'parcel' && result.data.geom) {
      let geometry = result.data.geom;

      if (typeof geometry === 'string') {
        try {
          geometry = JSON.parse(geometry);
        } catch (err) {
          console.error('Failed to parse geometry:', err);
          geometry = null;
        }
      }

      const coordinates = geometry?.coordinates?.[0]?.[0];

      if (coordinates) {
        const center = fromLonLat(coordinates);

        map.getView().animate({
          center: center,
          zoom: 18,
          duration: 1000,
        });

        // Add marker for the selected result
        const markerSource = new VectorSource();
        const markerFeature = new Feature({
          geometry: new Point(center),
        });

        markerFeature.setStyle(
          new Style({
            image: new Circle({
              radius: 10,
              // monochrome marker
              fill: new Fill({ color: 'rgba(0,0,0,0.25)' }),
              stroke: new Stroke({ color: '#000', width: 2 }),
            }),
          })
        );

        markerSource.addFeature(markerFeature);

        // Remove existing marker if any
        const existingMarker = map.getLayers().getArray().find((layer) => {
          return (layer as any).get('name') === 'search-marker';
        });

        if (existingMarker) {
          map.removeLayer(existingMarker);
        }

        // Add new marker layer
        const markerLayer = new VectorLayer({
          source: markerSource,
        });
        (markerLayer as any).set('name', 'search-marker');
        map.addLayer(markerLayer);

        // Remove marker after 3 seconds
        setTimeout(() => {
          if (map && !map.getLayers().getArray().includes(markerLayer)) return;
          map.removeLayer(markerLayer);
        }, 3000);
      }

      if (onParcelSelect) {
        onParcelSelect(result.data);
      }
    }
  };

  const parseCoordinates = (input: string): [number, number] | null => {
    const patterns = [
      /^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/,
      /^(-?\d+\.?\d*)\s+(-?\d+\.?\d*)$/,
    ];

    for (const pattern of patterns) {
      const match = input.match(pattern);
      if (match) {
        const lon = parseFloat(match[1]);
        const lat = parseFloat(match[2]);
        if (!isNaN(lon) && !isNaN(lat)) {
          return [lon, lat];
        }
      }
    }
    return null;
  };

  const handleCoordinateSearch = () => {
    const coords = parseCoordinates(query);
    if (coords && map) {
      const [lon, lat] = coords;
      const center = fromLonLat([lon, lat]);
      
      map.getView().animate({
        center: center,
        zoom: 16,
        duration: 1000,
      });

      setQuery('');
      setShowResults(false);
      setIsExpanded(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      const coords = parseCoordinates(query);
      if (coords) {
        handleCoordinateSearch();
      } else if (results.length > 0) {
        handleResultClick(results[0]);
      }
    }
  };

  return (
    <div className="absolute top-3 left-3 z-[100]">
      <div className="relative">
        {isExpanded && (
          <div className="backdrop-blur-md bg-black/30 rounded-lg shadow-lg border border-white/10 w-72 overflow-hidden">
            <div className="relative">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => results.length > 0 && setShowResults(true)}
                onKeyDown={handleKeyDown}
                placeholder="Search plot, owner, or coordinates..."
                className="w-full px-4 py-2 pr-10 text-sm bg-transparent border-0 focus:ring-2 focus:ring-white/30 outline-none text-white placeholder-white/50"
                autoFocus
              />
              <div className="absolute right-2 top-2">
                {isSearching ? (
                    <svg className="animate-spin h-4 w-4 text-black" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  ) : (
                    <svg 
                      className="h-4 w-4 text-black cursor-pointer hover:text-gray-700"
                      onClick={handleCoordinateSearch}
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  )}
              </div>
            </div>

            {showResults && results.length > 0 && (
              <div className="border-t border-white/10 max-h-96 overflow-y-auto">
                  {results.map((result) => (
                  <button
                    key={result.id}
                    onClick={() => handleResultClick(result)}
                    className="w-full text-left px-4 py-2 hover:bg-white/5 transition-all duration-200 border-b border-white/5 last:border-b-0 text-sm flex items-start gap-2"
                  >
                    {result.type === 'parcel' && (
                      <svg className="w-4 h-4 text-white/70 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                      </svg>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-white/90 truncate">{result.label}</div>
                      {result.data.zone_type && (
                        <div className="text-xs text-white/60 capitalize">{result.data.zone_type}</div>
                      )}
                      {result.data.owner_contact && (
                        <div className="text-xs text-white/60 truncate">{result.data.owner_contact}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
            
            {query.length > 0 && results.length === 0 && !isSearching && (
              <div className="p-3 text-sm text-white/50 text-center">
                No results found
              </div>
            )}
          </div>
        )}
        
        <button
          onClick={() => {
            setIsExpanded(!isExpanded);
            if (!isExpanded) {
              setShowResults(false);
              setQuery('');
            }
          }}
          className="w-8 h-8 backdrop-blur-md bg-black/30 rounded-lg shadow-lg border border-white/10 flex items-center justify-center hover:bg-white/5 transition-all duration-200"
          title="Search"
        >
          <svg className="h-4 w-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
