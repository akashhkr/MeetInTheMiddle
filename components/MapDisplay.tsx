import {
  useEffect,
  useRef,
  useImperativeHandle,
  forwardRef,
  useCallback,
  useMemo,
} from "react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { MapPin, Target, ZoomIn } from "lucide-react";

interface Location {
  name: string;
  lat: number;
  lng: number;
}

interface Place {
  name: string;
  type: string;
  lat: number;
  lng: number;
  distance: number;
  category?: string;
  travelTime?: {
    walking: string;
    driving: string;
    approximate?: boolean;
  };
}

interface MapDisplayProps {
  locationA: Location | null;
  locationB: Location | null;
  midpoint: Location | null;
  nearbyPlaces: Place[];
}

export interface MapDisplayRef {
  focusOnMeetingPoint: () => void;
  focusOnLocation: (
    lat: number,
    lng: number,
    name?: string,
  ) => void;
}

export const MapDisplay = forwardRef<
  MapDisplayRef,
  MapDisplayProps
>(({ locationA, locationB, midpoint, nearbyPlaces }, ref) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const leafletRef = useRef<any>(null);
  const popupTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const currentFocusPopupRef = useRef<any>(null);

  // Create stable references for the data to prevent unnecessary updates
  const stableLocationA = useMemo(() => locationA, [locationA?.name, locationA?.lat, locationA?.lng]);
  const stableLocationB = useMemo(() => locationB, [locationB?.name, locationB?.lat, locationB?.lng]);
  const stableMidpoint = useMemo(() => midpoint, [midpoint?.lat, midpoint?.lng]);
  
  // Create a more stable key for places that only changes for structural changes
  const placesStructureKey = useMemo(() => {
    return nearbyPlaces.map(place => `${place.name}-${place.lat}-${place.lng}`).sort().join('|');
  }, [nearbyPlaces.map(p => `${p.name}-${p.lat}-${p.lng}`).join(',')]);

  // Memoized functions that don't depend on changing data
  const createCustomIcon = useCallback((color: string, iconHtml: string) => {
    if (!leafletRef.current) return null;
    const L = leafletRef.current;
    return L.divIcon({
      className: "custom-marker",
      html: `
        <div style="
          background-color: ${color};
          width: 40px;
          height: 40px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        ">
          <div style="
            transform: rotate(45deg);
            color: white;
            font-size: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            text-shadow: 0 1px 2px rgba(0,0,0,0.3);
          ">
            ${iconHtml}
          </div>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 40],
      popupAnchor: [0, -40],
    });
  }, []);

  const getPlaceIcon = useCallback((type: string) => {
    const iconMap: {
      [key: string]: { color: string; emoji: string };
    } = {
      cafe: { color: "#ea580c", emoji: "☕" },
      restaurant: { color: "#ea580c", emoji: "🍽️" },
      park: { color: "#16a34a", emoji: "🌳" },
      mall: { color: "#9333ea", emoji: "🛍️" },
      library: { color: "#2563eb", emoji: "📚" },
      service: { color: "#4b5563", emoji: "🏢" },
      recreation: { color: "#ca8a04", emoji: "⚽" },
      shopping: { color: "#9333ea", emoji: "🛒" },
      attraction: { color: "#db2777", emoji: "🎭" },
      transport: { color: "#4f46e5", emoji: "🚌" },
      other: { color: "#7c3aed", emoji: "📍" },
    };
    return iconMap[type] || iconMap.other;
  }, []);

  // Function to close any existing focus popup
  const closeFocusPopup = useCallback(() => {
    if (popupTimeoutRef.current) {
      clearTimeout(popupTimeoutRef.current);
      popupTimeoutRef.current = null;
    }
    if (currentFocusPopupRef.current && mapInstanceRef.current) {
      try {
        mapInstanceRef.current.closePopup(currentFocusPopupRef.current);
      } catch (e) {
        // Ignore errors if popup already closed
      }
      currentFocusPopupRef.current = null;
    }
  }, []);

  // Function to update markers without recreating the entire map
  const updateMarkers = useCallback(() => {
    if (!mapInstanceRef.current || !leafletRef.current) return;
    
    const L = leafletRef.current;
    const map = mapInstanceRef.current;

    // Don't update markers if there's an active popup (user is interacting)
    if (map.hasLayer && currentFocusPopupRef.current) {
      return;
    }

    // Clear existing markers
    markersRef.current.forEach((marker) => {
      try {
        map.removeLayer(marker);
      } catch (e) {
        // Ignore errors if marker already removed
      }
    });
    markersRef.current = [];

    const bounds: [number, number][] = [];

    // Add Location A marker
    if (stableLocationA) {
      const marker = L.marker([stableLocationA.lat, stableLocationA.lng], {
        icon: createCustomIcon("#2563eb", "🅰️"),
      }).addTo(map);

      marker.bindPopup(`
        <div style="padding: 12px; min-width: 200px;">
          <h3 style="font-weight: 600; margin-bottom: 8px; color: #2563eb; font-size: 16px;">Location A</h3>
          <p style="font-size: 14px; color: #4b5563; margin-bottom: 6px; line-height: 1.4;">${stableLocationA.name}</p>
          <p style="font-size: 12px; color: #9ca3af;">📍 ${stableLocationA.lat.toFixed(4)}, ${stableLocationA.lng.toFixed(4)}</p>
        </div>
      `);

      markersRef.current.push(marker);
      bounds.push([stableLocationA.lat, stableLocationA.lng]);
    }

    // Add Location B marker
    if (stableLocationB) {
      const marker = L.marker([stableLocationB.lat, stableLocationB.lng], {
        icon: createCustomIcon("#dc2626", "🅱️"),
      }).addTo(map);

      marker.bindPopup(`
        <div style="padding: 12px; min-width: 200px;">
          <h3 style="font-weight: 600; margin-bottom: 8px; color: #dc2626; font-size: 16px;">Location B</h3>
          <p style="font-size: 14px; color: #4b5563; margin-bottom: 6px; line-height: 1.4;">${stableLocationB.name}</p>
          <p style="font-size: 12px; color: #9ca3af;">📍 ${stableLocationB.lat.toFixed(4)}, ${stableLocationB.lng.toFixed(4)}</p>
        </div>
      `);

      markersRef.current.push(marker);
      bounds.push([stableLocationB.lat, stableLocationB.lng]);
    }

    // Add connection line between locations
    if (stableLocationA && stableLocationB) {
      const polyline = L.polyline(
        [
          [stableLocationA.lat, stableLocationA.lng],
          [stableLocationB.lat, stableLocationB.lng],
        ],
        {
          color: "#6366f1",
          weight: 3,
          opacity: 0.8,
          dashArray: "8, 12",
        },
      ).addTo(map);

      markersRef.current.push(polyline);
    }

    // Add Midpoint marker
    if (stableMidpoint) {
      const marker = L.marker([stableMidpoint.lat, stableMidpoint.lng], {
        icon: createCustomIcon("#059669", "🎯"),
      }).addTo(map);

      marker.bindPopup(`
        <div style="padding: 12px; min-width: 200px;">
          <h3 style="font-weight: 600; margin-bottom: 8px; color: #059669; font-size: 16px;">Meeting Point</h3>
          <p style="font-size: 14px; color: #4b5563; margin-bottom: 6px; line-height: 1.4;">Perfect spot to meet in the middle</p>
          <p style="font-size: 12px; color: #9ca3af; margin-bottom: 8px;">📍 ${stableMidpoint.lat.toFixed(4)}, ${stableMidpoint.lng.toFixed(4)}</p>
          ${nearbyPlaces.length > 0 ? `<p style="font-size: 12px; color: #059669; font-weight: 500;">${nearbyPlaces.length} nearby places found</p>` : ""}
        </div>
      `);

      markersRef.current.push(marker);
      bounds.push([stableMidpoint.lat, stableMidpoint.lng]);
    }

    // Add nearby places markers
    nearbyPlaces.forEach((place, index) => {
      const iconConfig = getPlaceIcon(place.type);
      const marker = L.marker([place.lat, place.lng], {
        icon: createCustomIcon(iconConfig.color, iconConfig.emoji),
      }).addTo(map);

      const travelTimeHtml = place.travelTime
        ? `
          <div style="font-size: 12px; color: #6b7280; margin-top: 10px; padding-top: 8px; border-top: 1px solid #e5e7eb;">
            <div style="margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
              <span>🚶</span>
              <span>Walking: ${place.travelTime.walking}</span>
            </div>
            <div style="margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
              <span>🚗</span>
              <span>Driving: ${place.travelTime.driving}</span>
            </div>
            ${place.travelTime.approximate ? '<div style="font-size: 11px; opacity: 0.75; margin-top: 4px;">(Approximate times)</div>' : ""}
          </div>
        `
        : "";

      marker.bindPopup(`
        <div style="padding: 12px; min-width: 220px;">
          <h3 style="font-weight: 600; margin-bottom: 8px; font-size: 16px; line-height: 1.3;">${place.name}</h3>
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
            <span style="
              background: ${iconConfig.color}; 
              color: white; 
              padding: 3px 8px; 
              border-radius: 12px; 
              font-size: 11px;
              font-weight: 500;
            ">${place.type.charAt(0).toUpperCase() + place.type.slice(1)}</span>
            <span style="font-size: 12px; color: #9ca3af; display: flex; align-items: center; gap: 4px;">
              <span>📍</span>
              <span>${place.distance} km away</span>
            </span>
          </div>
          ${place.category && place.category !== "other" ? `<p style="font-size: 12px; color: #9ca3af; margin-bottom: 6px; text-transform: capitalize;">${place.category.replace("_", " ")}</p>` : ""}
          ${travelTimeHtml}
          <p style="font-size: 11px; color: #d1d5db; margin-top: 8px; padding-top: 6px; border-top: 1px solid #f3f4f6;">📍 ${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}</p>
        </div>
      `);

      markersRef.current.push(marker);
      bounds.push([place.lat, place.lng]);
    });

    // Only fit bounds if this is the first time or significantly different
    if (bounds.length > 0 && (!map._fitBoundsExecuted || map._shouldUpdateBounds)) {
      const leafletBounds = L.latLngBounds(bounds);
      map.fitBounds(leafletBounds, {
        padding: [25, 25],
        maxZoom: 15,
      });
      map._fitBoundsExecuted = true;
      map._shouldUpdateBounds = false;
    }
  }, [stableLocationA, stableLocationB, stableMidpoint, placesStructureKey, createCustomIcon, getPlaceIcon, nearbyPlaces]);

  // Expose functions to parent component
  useImperativeHandle(ref, () => ({
    focusOnMeetingPoint: () => {
      if (mapInstanceRef.current && stableMidpoint && leafletRef.current) {
        // Close any existing focus popup first
        closeFocusPopup();
        
        const L = leafletRef.current;
        // Create bounds for midpoint area including nearby places
        const focusBounds: [number, number][] = [
          [stableMidpoint.lat, stableMidpoint.lng],
        ];

        // Add nearby places to bounds for better context
        nearbyPlaces.slice(0, 8).forEach((place) => {
          focusBounds.push([place.lat, place.lng]);
        });

        if (focusBounds.length > 1) {
          const leafletBounds = L.latLngBounds(focusBounds);
          mapInstanceRef.current.flyToBounds(leafletBounds, {
            padding: [30, 30],
            maxZoom: 18,
            duration: 0.5,
          });
        } else {
          // Focus on midpoint only
          mapInstanceRef.current.flyTo(
            [stableMidpoint.lat, stableMidpoint.lng],
            17,
            {
              duration: 0.5,
            },
          );
        }
      }
    },
    focusOnLocation: (
      lat: number,
      lng: number,
      name?: string,
    ) => {
      if (mapInstanceRef.current && leafletRef.current) {
        // Close any existing focus popup first
        closeFocusPopup();

        mapInstanceRef.current.flyTo([lat, lng], 18, {
          duration: 0.5,
        });

        // Show a persistent popup if name is provided
        if (name) {
          const L = leafletRef.current;
          
          // Wait for the fly animation to complete
          setTimeout(() => {
            const popup = L.popup({
              closeOnClick: true,
              autoClose: false,
              className: 'focus-location-popup'
            })
              .setLatLng([lat, lng])
              .setContent(`
                <div style="padding: 12px; text-align: center; min-width: 150px;">
                  <strong style="color: #374151; font-size: 14px;">${name}</strong>
                  <div style="margin-top: 4px; font-size: 12px; color: #6b7280;">
                    📍 ${lat.toFixed(4)}, ${lng.toFixed(4)}
                  </div>
                </div>
              `)
              .openOn(mapInstanceRef.current);

            // Store reference to current focus popup
            currentFocusPopupRef.current = popup;

            // Auto close popup after 8 seconds
            popupTimeoutRef.current = setTimeout(() => {
              closeFocusPopup();
            }, 8000);
          }, 1300); // Slight delay after fly animation
        }
      }
    },
  }));

  // Initialize map only once
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const initializeMap = async () => {
      try {
        // Import Leaflet dynamically
        const L = await import("leaflet");
        leafletRef.current = L;

        // Default center (use midpoint if available, otherwise first available location)
        const center: [number, number] = stableMidpoint
          ? [stableMidpoint.lat, stableMidpoint.lng]
          : stableLocationA
            ? [stableLocationA.lat, stableLocationA.lng]
            : stableLocationB
              ? [stableLocationB.lat, stableLocationB.lng]
              : [20.5937, 78.9629]; // India center as fallback

        // Create map
        const map = L.map(mapRef.current).setView(center, 10);

        // Add Positron tile layer (light, minimal style)
        L.tileLayer(
          "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
          {
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            subdomains: "abcd",
            maxZoom: 20,
          },
        ).addTo(map);

        mapInstanceRef.current = map;
        map._shouldUpdateBounds = true; // Flag to update bounds initially

        // Add event listener to close focus popup when user clicks elsewhere
        map.on('click', () => {
          closeFocusPopup();
        });

        // Add markers for the first time
        updateMarkers();
      } catch (error) {
        console.error("Failed to load map:", error);
      }
    };

    initializeMap();

    // Cleanup on unmount
    return () => {
      closeFocusPopup();
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []); // Only run once

  // Update markers when structural data changes only
  useEffect(() => {
    if (mapInstanceRef.current && leafletRef.current) {
      // Clear any pending update
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }

      // Only update if there are actual structural changes
      const dataHash = JSON.stringify([
        stableLocationA?.name, 
        stableLocationB?.name, 
        placesStructureKey
      ]);
      
      if (mapInstanceRef.current._lastDataHash !== dataHash) {
        mapInstanceRef.current._shouldUpdateBounds = true;
        mapInstanceRef.current._lastDataHash = dataHash;
        
        // Debounce the update to prevent rapid re-renders
        updateTimeoutRef.current = setTimeout(() => {
          updateMarkers();
        }, 200); // Longer debounce to allow interactions to complete
      }
    }
  }, [stableLocationA, stableLocationB, stableMidpoint, placesStructureKey]);

  // Separate effect for travel time updates that don't recreate markers
  useEffect(() => {
    // This effect only updates popup content for existing markers
    // without recreating the markers themselves
    if (mapInstanceRef.current && markersRef.current.length > 0) {
      // Find markers that need popup content updates
      nearbyPlaces.forEach((place, index) => {
        const markerIndex = markersRef.current.findIndex(marker => 
          marker.getLatLng && 
          Math.abs(marker.getLatLng().lat - place.lat) < 0.0001 &&
          Math.abs(marker.getLatLng().lng - place.lng) < 0.0001
        );
        
        if (markerIndex !== -1 && place.travelTime) {
          const marker = markersRef.current[markerIndex];
          const iconConfig = getPlaceIcon(place.type);
          
          const travelTimeHtml = `
            <div style="font-size: 12px; color: #6b7280; margin-top: 10px; padding-top: 8px; border-top: 1px solid #e5e7eb;">
              <div style="margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
                <span>🚶</span>
                <span>Walking: ${place.travelTime.walking}</span>
              </div>
              <div style="margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
                <span>🚗</span>
                <span>Driving: ${place.travelTime.driving}</span>
              </div>
              ${place.travelTime.approximate ? '<div style="font-size: 11px; opacity: 0.75; margin-top: 4px;">(Approximate times)</div>' : ""}
            </div>
          `;

          marker.setPopupContent(`
            <div style="padding: 12px; min-width: 220px;">
              <h3 style="font-weight: 600; margin-bottom: 8px; font-size: 16px; line-height: 1.3;">${place.name}</h3>
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                <span style="
                  background: ${iconConfig.color}; 
                  color: white; 
                  padding: 3px 8px; 
                  border-radius: 12px; 
                  font-size: 11px;
                  font-weight: 500;
                ">${place.type.charAt(0).toUpperCase() + place.type.slice(1)}</span>
                <span style="font-size: 12px; color: #9ca3af; display: flex; align-items: center; gap: 4px;">
                  <span>📍</span>
                  <span>${place.distance} km away</span>
                </span>
              </div>
              ${place.category && place.category !== "other" ? `<p style="font-size: 12px; color: #9ca3af; margin-bottom: 6px; text-transform: capitalize;">${place.category.replace("_", " ")}</p>` : ""}
              ${travelTimeHtml}
              <p style="font-size: 11px; color: #d1d5db; margin-top: 8px; padding-top: 6px; border-top: 1px solid #f3f4f6;">📍 ${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}</p>
            </div>
          `);
        }
      });
    }
  }, [nearbyPlaces.map(p => p.travelTime?.walking).join(',')]);

  const handleFocusOnMeetingPoint = () => {
    if (mapInstanceRef.current && stableMidpoint && leafletRef.current) {
      // Close any existing focus popup first
      closeFocusPopup();
      
      const L = leafletRef.current;
      // Create bounds for midpoint area including nearby places
      const focusBounds: [number, number][] = [
        [stableMidpoint.lat, stableMidpoint.lng],
      ];

      // Add nearby places to bounds for better context
      nearbyPlaces.slice(0, 8).forEach((place) => {
        focusBounds.push([place.lat, place.lng]);
      });

      if (focusBounds.length > 1) {
        const leafletBounds = L.latLngBounds(focusBounds);
        mapInstanceRef.current.flyToBounds(leafletBounds, {
          padding: [30, 30],
          maxZoom: 18,
          duration: 0.5,
        });
      } else {
        // Focus on midpoint only
        mapInstanceRef.current.flyTo(
          [stableMidpoint.lat, stableMidpoint.lng],
          17,
          {
            duration: 0.5,
          },
        );
      }
    }
  };

  if (!stableLocationA && !stableLocationB) {
    return (
      <Card className="h-96 flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Enter both locations to see the interactive map</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="h-96 overflow-hidden border-0 shadow-lg relative">
      <div
        ref={mapRef}
        className="h-full w-full rounded-lg"
        style={{ minHeight: "384px" }}
      />

      {/* Focus on Meeting Point Button */}
      {stableMidpoint && (
        <div className="absolute top-4 right-4 z-[1000]">
          <Button
            onClick={handleFocusOnMeetingPoint}
            size="sm"
            className="bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-white hover:text-gray-900 shadow-md border border-gray-200 gap-2 map-focus-button"
            variant="outline"
          >
            <Target className="h-4 w-4" />
            Focus on Meeting Area
          </Button>
        </div>
      )}
    </Card>
  );
});

MapDisplay.displayName = "MapDisplay";