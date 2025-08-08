import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { MapPin, Coffee, ShoppingBag, Trees, Book, Clock, Loader2, Building, Car, Star, Fuel, Navigation } from "lucide-react";
import { projectId, publicAnonKey } from '../utils/supabase/info';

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

interface PlacesListProps {
  places: Place[];
  midpoint: Location | null;
  onPlaceClick?: (place: Place) => void;
}

export function PlacesList({ places, midpoint, onPlaceClick }: PlacesListProps) {
  const [placesWithTravelTime, setPlacesWithTravelTime] = useState<Place[]>(places);
  const [loadingTravelTimes, setLoadingTravelTimes] = useState(false);

  // Function to get appropriate icon for place type
  const getPlaceIcon = (type: string) => {
    switch (type) {
      case 'cafe':
      case 'restaurant':
        return <Coffee className="h-4 w-4" />;
      case 'mall':
      case 'shopping':
        return <ShoppingBag className="h-4 w-4" />;
      case 'park':
        return <Trees className="h-4 w-4" />;
      case 'library':
        return <Book className="h-4 w-4" />;
      case 'fuel':
        return <Fuel className="h-4 w-4" />;
      case 'attraction':
        return <Star className="h-4 w-4" />;
      case 'service':
      case 'other':
      default:
        return <Building className="h-4 w-4" />;
    }
  };

  // Function to get color classes for place type badges
  const getPlaceColor = (type: string) => {
    switch (type) {
      case 'cafe':
      case 'restaurant':
        return 'bg-orange-100 text-orange-800 hover:bg-orange-200';
      case 'mall':
      case 'shopping':
        return 'bg-purple-100 text-purple-800 hover:bg-purple-200';
      case 'park':
        return 'bg-green-100 text-green-800 hover:bg-green-200';
      case 'library':
        return 'bg-blue-100 text-blue-800 hover:bg-blue-200';
      case 'fuel':
        return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200';
      case 'attraction':
        return 'bg-pink-100 text-pink-800 hover:bg-pink-200';
      case 'service':
      case 'other':
      default:
        return 'bg-gray-100 text-gray-800 hover:bg-gray-200';
    }
  };

  // Function to get display name for place type
  const getPlaceDisplayName = (type: string) => {
    switch (type) {
      case 'cafe':
        return 'Cafe';
      case 'restaurant':
        return 'Restaurant';
      case 'mall':
        return 'Shopping Mall';
      case 'shopping':
        return 'Shopping';
      case 'park':
        return 'Park';
      case 'library':
        return 'Library';
      case 'fuel':
        return 'Gas Station';
      case 'attraction':
        return 'Attraction';
      case 'service':
        return 'Service';
      case 'other':
      default:
        return 'Place';
    }
  };

  // Update places when prop changes
  useEffect(() => {
    setPlacesWithTravelTime(places);
  }, [places]);

  // Fetch travel times for places
  useEffect(() => {
    if (!midpoint || places.length === 0) return;

    const fetchTravelTimes = async () => {
      setLoadingTravelTimes(true);
      
      try {
        // Only calculate travel times for the first 8 places to avoid too many API calls
        const placesToProcess = places.slice(0, 8);
        
        const travelTimePromises = placesToProcess.map(async (place) => {
          try {
            const response = await fetch(
              `https://${projectId}.supabase.co/functions/v1/make-server-44b52177/travel-time`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${publicAnonKey}`
                },
                body: JSON.stringify({
                  fromLat: midpoint.lat,
                  fromLng: midpoint.lng,
                  toLat: place.lat,
                  toLng: place.lng
                })
              }
            );

            if (response.ok) {
              const data = await response.json();
              return {
                ...place,
                travelTime: data.travelTime
              };
            }
          } catch (error) {
            console.error(`Failed to fetch travel time for ${place.name}:`, error);
          }
          
          return place;
        });

        const updatedPlaces = await Promise.all(travelTimePromises);
        
        // Merge with remaining places that didn't get travel times
        const remainingPlaces = places.slice(8);
        setPlacesWithTravelTime([...updatedPlaces, ...remainingPlaces]);
        
      } catch (error) {
        console.error('Failed to fetch travel times:', error);
      } finally {
        setLoadingTravelTimes(false);
      }
    };

    // Add a delay to avoid immediate API calls when locations change
    const timeoutId = setTimeout(fetchTravelTimes, 2000);
    return () => clearTimeout(timeoutId);
  }, [places, midpoint]);

  const handlePlaceClick = (place: Place) => {
    if (onPlaceClick) {
      onPlaceClick(place);
    }
  };

  if (placesWithTravelTime.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Nearby Places</CardTitle>
          <p className="text-sm text-muted-foreground">
            No places found near the meeting point
          </p>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Nearby Places
          {loadingTravelTimes && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {placesWithTravelTime.length} places near your meeting point
          {loadingTravelTimes && " • Loading travel times..."}
        </p>
      </CardHeader>
      <CardContent className="space-y-4 max-h-96 overflow-y-auto">
        {placesWithTravelTime.map((place, index) => (
          <div 
            key={index} 
            className="flex items-start gap-4 p-4 rounded-lg border hover:bg-accent/50 transition-colors cursor-pointer group"
            onClick={() => handlePlaceClick(place)}
          >
            <div className="flex-shrink-0 p-2 rounded-full bg-muted group-hover:bg-primary/10 transition-colors">
              {getPlaceIcon(place.type)}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="truncate group-hover:text-primary transition-colors">{place.name}</h4>
                    <Navigation className="h-3 w-3 text-muted-foreground group-hover:text-primary transition-colors opacity-0 group-hover:opacity-100" />
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className={getPlaceColor(place.type)}>
                      {getPlaceDisplayName(place.type)}
                    </Badge>
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {place.distance} km away
                    </span>
                  </div>
                  {place.category && place.category !== 'other' && (
                    <p className="text-xs text-muted-foreground mt-1 capitalize">
                      {place.category.replace('_', ' ')}
                    </p>
                  )}
                </div>
              </div>
              
              {place.travelTime && (
                <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    🚶 {place.travelTime.walking}
                  </span>
                  <span className="flex items-center gap-1">
                    🚗 {place.travelTime.driving}
                  </span>
                  {place.travelTime.approximate && (
                    <span className="text-xs opacity-75">(approx.)</span>
                  )}
                </div>
              )}
              
              {!place.travelTime && loadingTravelTimes && index < 8 && (
                <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Calculating travel time...</span>
                </div>
              )}
              
              <div className="text-xs text-muted-foreground mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                Click to view on map
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}