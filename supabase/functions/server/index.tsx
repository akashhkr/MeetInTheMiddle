import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/logger'
import { createClient } from 'npm:@supabase/supabase-js'

const app = new Hono()

// CORS and logging
app.use('*', cors())
app.use('*', logger(console.log))

// Initialize Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

// Health check
app.get('/make-server-44b52177/health', (c) => {
  return c.json({ status: 'OK', timestamp: new Date().toISOString() })
})

// Geocoding endpoint using OpenCage API
app.post('/make-server-44b52177/geocode', async (c) => {
  try {
    const { query } = await c.req.json()
    
    if (!query || query.length < 3) {
      return c.json({ error: 'Query must be at least 3 characters long' }, 400)
    }

    const OPENCAGE_API_KEY = Deno.env.get('OPENCAGE_API_KEY')
    if (!OPENCAGE_API_KEY) {
      return c.json({ error: 'OpenCage API key not configured' }, 500)
    }

    // Removed country code restriction to support all countries including India
    const response = await fetch(
      `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(query)}&key=${OPENCAGE_API_KEY}&limit=8&no_annotations=1&min_confidence=1`
    )

    if (!response.ok) {
      console.log(`OpenCage API error: ${response.status} ${response.statusText}`)
      return c.json({ error: 'Geocoding service error' }, 502)
    }

    const data = await response.json()
    
    const locations = data.results?.map((result: any) => ({
      name: result.formatted,
      lat: result.geometry.lat,
      lng: result.geometry.lng,
      confidence: result.confidence,
      country: result.components?.country || 'Unknown',
      city: result.components?.city || result.components?.town || result.components?.village || ''
    })) || []

    console.log(`Geocoding for "${query}" returned ${locations.length} results`)

    return c.json({ locations })
  } catch (error) {
    console.log('Geocoding error:', error)
    return c.json({ error: 'Failed to geocode location' }, 500)
  }
})

// Places search endpoint using Overpass API
app.post('/make-server-44b52177/places', async (c) => {
  try {
    const { lat, lng, radius = 3000 } = await c.req.json()
    
    if (!lat || !lng) {
      return c.json({ error: 'Latitude and longitude required' }, 400)
    }

    console.log(`Searching for places near ${lat}, ${lng} within ${radius}m radius`)

    // Enhanced Overpass query with more comprehensive search for Indian locations
    const query = `
      [out:json][timeout:30];
      (
        node["amenity"~"^(cafe|restaurant|fast_food|food_court|coffee_shop|tea_stall|library|community_centre|bank|atm|hospital|clinic|pharmacy|fuel|charging_station)$"](around:${radius},${lat},${lng});
        node["leisure"~"^(park|garden|playground|sports_centre|fitness_centre|stadium)$"](around:${radius},${lat},${lng});
        node["shop"~"^(mall|shopping_centre|department_store|supermarket|convenience|general)$"](around:${radius},${lat},${lng});
        node["tourism"~"^(attraction|museum|gallery|zoo|aquarium|theme_park)$"](around:${radius},${lat},${lng});
        node["public_transport"~"^(station|stop_area)$"](around:${radius},${lat},${lng});
        way["amenity"~"^(cafe|restaurant|fast_food|food_court|library|community_centre|bank|hospital|clinic|pharmacy|fuel)$"](around:${radius},${lat},${lng});
        way["leisure"~"^(park|garden|playground|sports_centre|fitness_centre|stadium)$"](around:${radius},${lat},${lng});
        way["shop"~"^(mall|shopping_centre|department_store|supermarket|convenience)$"](around:${radius},${lat},${lng});
        way["tourism"~"^(attraction|museum|gallery|zoo|aquarium|theme_park)$"](around:${radius},${lat},${lng});
        relation["amenity"~"^(cafe|restaurant|fast_food|food_court|library|community_centre|hospital|pharmacy)$"](around:${radius},${lat},${lng});
        relation["leisure"~"^(park|garden|sports_centre|fitness_centre|stadium)$"](around:${radius},${lat},${lng});
        relation["shop"~"^(mall|shopping_centre|department_store|supermarket)$"](around:${radius},${lat},${lng});
        relation["tourism"~"^(attraction|museum|gallery|zoo|theme_park)$"](around:${radius},${lat},${lng});
      );
      out center;
    `;

    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`
    })

    if (!response.ok) {
      console.log(`Overpass API error: ${response.status} ${response.statusText}`)
      return c.json({ error: 'Places search service error' }, 502)
    }

    const data = await response.json()
    console.log(`Overpass API returned ${data.elements?.length || 0} elements`)
    
    const places = data.elements?.map((element: any) => {
      // Handle different element types (nodes, ways, relations)
      const elementLat = element.lat || element.center?.lat
      const elementLon = element.lon || element.center?.lon
      
      if (!elementLat || !elementLon) {
        return null
      }

      const distance = calculateDistance(lat, lng, elementLat, elementLon)
      let type = 'other'
      let name = element.tags?.name || ''
      
      // Categorize places
      if (element.tags?.amenity) {
        const amenity = element.tags.amenity
        if (['cafe', 'restaurant', 'fast_food', 'food_court', 'coffee_shop', 'tea_stall'].includes(amenity)) {
          type = 'cafe'
        } else if (['library', 'community_centre'].includes(amenity)) {
          type = 'library'
        } else if (['bank', 'atm', 'hospital', 'clinic', 'pharmacy', 'fuel', 'charging_station'].includes(amenity)) {
          type = 'service'
        }
      } else if (element.tags?.leisure) {
        const leisure = element.tags.leisure
        if (['park', 'garden', 'playground'].includes(leisure)) {
          type = 'park'
        } else if (['sports_centre', 'fitness_centre', 'stadium'].includes(leisure)) {
          type = 'recreation'
        }
      } else if (element.tags?.shop) {
        const shop = element.tags.shop
        if (['mall', 'shopping_centre', 'department_store'].includes(shop)) {
          type = 'mall'
        } else if (['supermarket', 'convenience', 'general'].includes(shop)) {
          type = 'shopping'
        }
      } else if (element.tags?.tourism) {
        type = 'attraction'
      } else if (element.tags?.public_transport) {
        type = 'transport'
      }

      // Generate fallback names if no name is provided
      if (!name) {
        const typeMap: { [key: string]: string } = {
          cafe: 'Cafe',
          park: 'Park',
          mall: 'Shopping Center',
          library: 'Library',
          service: 'Service',
          recreation: 'Recreation Center',
          shopping: 'Shop',
          attraction: 'Attraction',
          transport: 'Transport Hub'
        }
        name = typeMap[type] || 'Place'
      }

      return {
        name,
        type,
        lat: elementLat,
        lng: elementLon,
        distance: Math.round(distance * 100) / 100,
        category: element.tags?.amenity || element.tags?.leisure || element.tags?.shop || element.tags?.tourism || 'other'
      }
    })
    .filter((place: any) => place !== null && place.distance <= radius / 1000) // Filter by radius in km
    .sort((a: any, b: any) => a.distance - b.distance)
    .slice(0, 15) || [] // Limit to 15 results

    console.log(`Processed ${places.length} places for response`)

    return c.json({ places })
  } catch (error) {
    console.log('Places search error:', error)
    return c.json({ error: 'Failed to search for places' }, 500)
  }
})

// Travel time endpoint using OpenRouteService
app.post('/make-server-44b52177/travel-time', async (c) => {
  try {
    const { fromLat, fromLng, toLat, toLng } = await c.req.json()
    
    if (!fromLat || !fromLng || !toLat || !toLng) {
      return c.json({ error: 'All coordinates required' }, 400)
    }

    const ORS_API_KEY = Deno.env.get('OPENROUTE_API_KEY')
    if (!ORS_API_KEY) {
      console.log('OpenRouteService API key not configured, calculating approximate times')
      // Fallback to approximate calculations if ORS is not available
      const distance = calculateDistance(fromLat, fromLng, toLat, toLng)
      const walkingSpeed = 5 // km/h
      const drivingSpeed = 30 // km/h average for city driving
      
      const walkingTime = Math.round((distance / walkingSpeed) * 60) // minutes
      const drivingTime = Math.round((distance / drivingSpeed) * 60) // minutes
      
      return c.json({
        walking: formatDuration(walkingTime * 60),
        driving: formatDuration(drivingTime * 60),
        approximate: true
      })
    }

    console.log(`Calculating travel time from ${fromLat},${fromLng} to ${toLat},${toLng}`)

    // Get walking and driving directions with error handling
    const results = await Promise.allSettled([
      fetch(`https://api.openrouteservice.org/v2/directions/foot-walking?api_key=${ORS_API_KEY}`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          coordinates: [[fromLng, fromLat], [toLng, toLat]]
        })
      }),
      fetch(`https://api.openrouteservice.org/v2/directions/driving-car?api_key=${ORS_API_KEY}`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          coordinates: [[fromLng, fromLat], [toLng, toLat]]
        })
      })
    ])

    let walkingData = null
    let drivingData = null

    if (results[0].status === 'fulfilled' && results[0].value.ok) {
      walkingData = await results[0].value.json()
    }
    if (results[1].status === 'fulfilled' && results[1].value.ok) {
      drivingData = await results[1].value.json()
    }

    return c.json({
      walking: walkingData?.routes?.[0]?.summary?.duration 
        ? formatDuration(walkingData.routes[0].summary.duration)
        : 'N/A',
      driving: drivingData?.routes?.[0]?.summary?.duration
        ? formatDuration(drivingData.routes[0].summary.duration)
        : 'N/A'
    })
  } catch (error) {
    console.log('Travel time calculation error:', error)
    return c.json({ error: 'Failed to calculate travel time' }, 500)
  }
})

// Utility function to calculate distance between two points
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371 // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  return R * c
}

// Utility function to format duration
function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) {
    return `${minutes} min`
  } else {
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`
  }
}

Deno.serve(app.fetch)