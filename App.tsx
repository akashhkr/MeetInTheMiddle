import { useState, useEffect, useMemo, useRef } from 'react';
import { LocationInput } from './components/LocationInput';
import { MapDisplay, MapDisplayRef } from './components/MapDisplay';
import { PlacesList } from './components/PlacesList';
import { Button } from './components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { MapPin, Users, Zap, Loader2, AlertCircle, Map, Info } from 'lucide-react';
import { Alert, AlertDescription } from './components/ui/alert';
import { projectId, publicAnonKey } from './utils/supabase/info';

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

export default function App() {
  const [locationA, setLocationA] = useState<Location | null>(null);
  const [locationB, setLocationB] = useState<Location | null>(null);
  const [nearbyPlaces, setNearbyPlaces] = useState<Place[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Ref for map component
  const mapRef = useRef<MapDisplayRef>(null);

  // Calculate midpoint
  const midpoint = useMemo(() => {
    if (!locationA || !locationB) return null;
    
    const lat = (locationA.lat + locationB.lat) / 2;
    const lng = (locationA.lng + locationB.lng) / 2;
    
    return {
      name: "Meeting Point",
      lat,
      lng
    };
  }, [locationA, locationB]);

  // Calculate distance between two locations
  const distance = useMemo(() => {
    if (!locationA || !locationB) return null;
    
    const R = 6371; // Earth's radius in km
    const dLat = (locationB.lat - locationA.lat) * Math.PI / 180;
    const dLng = (locationB.lng - locationA.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(locationA.lat * Math.PI / 180) * Math.cos(locationB.lat * Math.PI / 180) *
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    return distance;
  }, [locationA, locationB]);

  // Fetch nearby places when midpoint changes
  useEffect(() => {
    if (!midpoint) {
      setNearbyPlaces([]);
      setError(null);
      return;
    }

    const fetchNearbyPlaces = async () => {
      setLoadingPlaces(true);
      setError(null);
      
      try {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-44b52177/places`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${publicAnonKey}`
            },
            body: JSON.stringify({
              lat: midpoint.lat,
              lng: midpoint.lng,
              radius: 3000 // 3km radius
            })
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to fetch nearby places');
        }

        const data = await response.json();
        setNearbyPlaces(data.places || []);
      } catch (error) {
        console.error('Failed to fetch nearby places:', error);
        setError(error instanceof Error ? error.message : 'Failed to find nearby places');
        setNearbyPlaces([]);
      } finally {
        setLoadingPlaces(false);
      }
    };

    // Add a small delay to avoid rapid API calls
    const timeout = setTimeout(fetchNearbyPlaces, 1000);
    return () => clearTimeout(timeout);
  }, [midpoint]);

  const handleReset = () => {
    setLocationA(null);
    setLocationB(null);
    setNearbyPlaces([]);
    setError(null);
  };

  // Handle place click from PlacesList
  const handlePlaceClick = (place: Place) => {
    if (mapRef.current) {
      mapRef.current.focusOnLocation(place.lat, place.lng, place.name);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-white">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-2xl font-bold">Meet in the Middle</h1>
          </div>
          <p className="text-muted-foreground">
            Find the perfect meeting spot halfway between two locations
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Input Section */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Enter Locations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <LocationInput
                label="Location A"
                placeholder="Enter first location..."
                value={locationA}
                onChange={setLocationA}
              />
              <LocationInput
                label="Location B"
                placeholder="Enter second location..."
                value={locationB}
                onChange={setLocationB}
              />
            </div>
            
            {(locationA || locationB) && (
              <div className="flex justify-center">
                <Button 
                  variant="outline" 
                  onClick={handleReset}
                  className="gap-2"
                >
                  <Zap className="h-4 w-4" />
                  Reset Locations
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Error Display */}
        {error && (
          <Alert className="mb-6" variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Results Section */}
        {midpoint && (
          <>
            {/* Stats */}
            <Card className="mb-6">
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                  <div>
                    <div className="text-2xl font-bold text-primary">
                      {distance?.toFixed(1)} km
                    </div>
                    <p className="text-sm text-muted-foreground">Total Distance</p>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-primary">
                      {(distance && distance / 2)?.toFixed(1)} km
                    </div>
                    <p className="text-sm text-muted-foreground">Distance to Midpoint</p>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-primary flex items-center justify-center gap-2">
                      {loadingPlaces && <Loader2 className="h-5 w-5 animate-spin" />}
                      {nearbyPlaces.length}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {loadingPlaces ? 'Finding Places...' : 'Nearby Places'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Map Instructions */}
            <Alert className="mb-6">
              <Info className="h-4 w-4" />
              <AlertDescription>
                <strong>Interactive Map:</strong> Click markers for details, use the "Focus on Meeting Area" button to zoom in, 
                and click on places in the list to view them on the map. The clean Positron basemap keeps focus on your data.
              </AlertDescription>
            </Alert>

            {/* Loading State */}
            {loadingPlaces && (
              <Card className="mb-6">
                <CardContent className="py-8">
                  <div className="flex items-center justify-center gap-3 text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span>Searching for nearby places...</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Map and Places */}
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Map className="h-5 w-5" />
                    <h3 className="text-lg font-semibold">Interactive Map</h3>
                  </div>
                  <MapDisplay
                    ref={mapRef}
                    locationA={locationA}
                    locationB={locationB}
                    midpoint={midpoint}
                    nearbyPlaces={nearbyPlaces}
                  />
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      🅰️ Location A
                    </span>
                    <span className="flex items-center gap-1">
                      🅱️ Location B
                    </span>
                    <span className="flex items-center gap-1">
                      🎯 Meeting Point
                    </span>
                    <span className="flex items-center gap-1">
                      ☕ Cafes
                    </span>
                    <span className="flex items-center gap-1">
                      🌳 Parks
                    </span>
                    <span className="flex items-center gap-1">
                      🛍️ Shopping
                    </span>
                    <span className="flex items-center gap-1">
                      📚 Libraries
                    </span>
                  </div>
                </div>
              </div>
              
              <div>
                <PlacesList 
                  places={nearbyPlaces} 
                  midpoint={midpoint} 
                  onPlaceClick={handlePlaceClick}
                />
              </div>
            </div>
          </>
        )}

        {/* No Results State */}
        {!locationA && !locationB && (
          <Card>
            <CardContent className="text-center py-16">
              <div className="p-4 bg-muted/50 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                <Users className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Ready to find your meeting spot?</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Enter two locations above and we'll show you the perfect place to meet in the middle, 
                along with nearby cafes, parks, and other meeting spots on a clean, minimal map.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-md mx-auto text-sm">
                <div className="flex flex-col items-center gap-2">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    ☕
                  </div>
                  <span>Cafes</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className="p-2 bg-green-100 rounded-lg">
                    🌳
                  </div>
                  <span>Parks</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    🛍️
                  </div>
                  <span>Malls</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    📚
                  </div>
                  <span>Libraries</span>
                </div>
              </div>
              <div className="mt-8 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Interactive Features:</strong> Zoom, pan, click markers for details, focus on meeting areas, 
                  and click places in the list to view them on the map
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t bg-muted/30 mt-16">
        <div className="container mx-auto px-4 py-8 text-center text-sm text-muted-foreground">
          <p>
            Meet in the Middle • Clean interactive map powered by CartoDB Positron and Leaflet
          </p>
          <p className="mt-2">
            Real-time data from OpenCage Geocoding API, Overpass API, and OpenRouteService API
          </p>
        </div>
      </footer>
    </div>
  );
}