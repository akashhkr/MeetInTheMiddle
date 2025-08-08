import { useState } from 'react';
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { MapPin, Search, Loader2, Globe } from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface Location {
  name: string;
  lat: number;
  lng: number;
  country?: string;
  city?: string;
}

interface LocationInputProps {
  placeholder: string;
  value: Location | null;
  onChange: (location: Location | null) => void;
  label: string;
}

export function LocationInput({ placeholder, value, onChange, label }: LocationInputProps) {
  const [query, setQuery] = useState(value?.name || '');
  const [suggestions, setSuggestions] = useState<Location[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);
  const [error, setError] = useState<string | null>(null);

  const searchLocations = async (searchQuery: string) => {
    if (searchQuery.length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-44b52177/geocode`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`
          },
          body: JSON.stringify({ query: searchQuery })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Geocoding error:', errorData.error);
        setError(errorData.error || 'Failed to search locations');
        setSuggestions([]);
        setShowSuggestions(false);
        return;
      }

      const data = await response.json();
      const locations = data.locations || [];
      
      if (locations.length === 0) {
        setError(`No locations found for "${searchQuery}". Try being more specific.`);
        setSuggestions([]);
      } else {
        setSuggestions(locations);
        setError(null);
      }
      
      setShowSuggestions(true);
    } catch (error) {
      console.error('Location search failed:', error);
      setError('Failed to search locations. Please check your connection.');
      setSuggestions([]);
      setShowSuggestions(false);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value;
    setQuery(newQuery);

    // Clear previous timeout
    if (debounceTimeout) {
      clearTimeout(debounceTimeout);
    }

    // Set new timeout for debounced search
    const timeout = setTimeout(() => {
      searchLocations(newQuery);
    }, 500);
    setDebounceTimeout(timeout);

    if (!newQuery) {
      onChange(null);
      setSuggestions([]);
      setShowSuggestions(false);
      setError(null);
    }
  };

  const handleSuggestionSelect = (location: Location) => {
    setQuery(location.name);
    onChange(location);
    setShowSuggestions(false);
    setSuggestions([]);
    setError(null);
  };

  const handleClear = () => {
    setQuery('');
    onChange(null);
    setShowSuggestions(false);
    setSuggestions([]);
    setError(null);
    if (debounceTimeout) {
      clearTimeout(debounceTimeout);
    }
  };

  const handleFocus = () => {
    if (query.length > 2 && (suggestions.length > 0 || error)) {
      setShowSuggestions(true);
    }
  };

  const handleBlur = () => {
    // Delay hiding suggestions to allow for clicks
    setTimeout(() => setShowSuggestions(false), 150);
  };

  const getCountryFlag = (country: string) => {
    const flagMap: { [key: string]: string } = {
      'India': '🇮🇳',
      'United States': '🇺🇸',
      'United Kingdom': '🇬🇧',
      'Canada': '🇨🇦',
      'Australia': '🇦🇺',
      'Germany': '🇩🇪',
      'France': '🇫🇷',
      'Japan': '🇯🇵',
      'China': '🇨🇳',
      'Brazil': '🇧🇷',
      'Singapore': '🇸🇬',
      'UAE': '🇦🇪',
      'Malaysia': '🇲🇾',
      'Thailand': '🇹🇭'
    };
    return flagMap[country] || '🌍';
  };

  return (
    <div className="relative w-full">
      <label className="block mb-2 text-sm">
        {label}
      </label>
      <div className="relative">
        {loading ? (
          <Loader2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground animate-spin" />
        ) : (
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        )}
        <Input
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className="pl-10 pr-10"
          disabled={loading}
        />
        {query && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="absolute right-1 top-1 h-8 w-8 p-0"
            disabled={loading}
          >
            ✕
          </Button>
        )}
      </div>
      
      {showSuggestions && (
        <Card className="absolute z-10 w-full mt-1 max-h-64 overflow-y-auto">
          {suggestions.length > 0 && suggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => handleSuggestionSelect(suggestion)}
              className="w-full px-4 py-3 text-left hover:bg-accent flex items-start gap-3 border-b last:border-b-0"
            >
              <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="truncate">{suggestion.name}</div>
                {(suggestion.country || suggestion.city) && (
                  <div className="flex items-center gap-2 mt-1">
                    {suggestion.country && (
                      <Badge variant="outline" className="text-xs">
                        {getCountryFlag(suggestion.country)} {suggestion.country}
                      </Badge>
                    )}
                    {suggestion.city && suggestion.city !== suggestion.country && (
                      <span className="text-xs text-muted-foreground">{suggestion.city}</span>
                    )}
                  </div>
                )}
              </div>
            </button>
          ))}
          
          {error && (
            <div className="px-4 py-3 text-sm text-muted-foreground border-b">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                <span>{error}</span>
              </div>
              <p className="text-xs mt-1 text-muted-foreground">
                Try searching for: "Bangalore, India" or "Mumbai, Maharashtra" for better results
              </p>
            </div>
          )}
        </Card>
      )}
      
      {value && (
        <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4" />
          <span>Selected: {value.name}</span>
          {value.country && (
            <Badge variant="outline" className="text-xs">
              {getCountryFlag(value.country)} {value.country}
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}