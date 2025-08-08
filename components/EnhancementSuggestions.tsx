import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { 
  Bookmark, 
  Share2, 
  Route, 
  Clock, 
  Star, 
  Filter,
  MapPin,
  Calendar,
  Users,
  Smartphone,
  Navigation,
  Coffee
} from 'lucide-react';

// This is a demonstration component showing potential enhancements
export function EnhancementSuggestions() {
  const enhancementCategories = [
    {
      title: "User Experience Enhancements",
      icon: <Users className="h-5 w-5" />,
      features: [
        {
          name: "Save Favorite Meetings",
          description: "Allow users to save frequently used location pairs",
          icon: <Bookmark className="h-4 w-4" />,
          priority: "High"
        },
        {
          name: "Share Meeting Links",
          description: "Generate shareable URLs for planned meetings",
          icon: <Share2 className="h-4 w-4" />,
          priority: "High"
        },
        {
          name: "Meeting Scheduler",
          description: "Add date/time selection for meetings",
          icon: <Calendar className="h-4 w-4" />,
          priority: "Medium"
        }
      ]
    },
    {
      title: "Map & Navigation Features",
      icon: <Navigation className="h-5 w-5" />,
      features: [
        {
          name: "Route Planning",
          description: "Show optimal routes from both locations to meeting point",
          icon: <Route className="h-4 w-4" />,
          priority: "High"
        },
        {
          name: "Live Traffic Data",
          description: "Real-time travel time updates based on traffic",
          icon: <Clock className="h-4 w-4" />,
          priority: "Medium"
        },
        {
          name: "Alternative Transport",
          description: "Public transit, cycling, and walking directions",
          icon: <MapPin className="h-4 w-4" />,
          priority: "Medium"
        }
      ]
    },
    {
      title: "Places & Filtering",
      icon: <Coffee className="h-5 w-5" />,
      features: [
        {
          name: "Advanced Filters",
          description: "Filter places by rating, price, opening hours",
          icon: <Filter className="h-4 w-4" />,
          priority: "High"
        },
        {
          name: "Place Reviews",
          description: "Show ratings and reviews from Google/Yelp",
          icon: <Star className="h-4 w-4" />,
          priority: "Medium"
        },
        {
          name: "Custom Place Types",
          description: "Let users specify preferred meeting place types",
          icon: <Coffee className="h-4 w-4" />,
          priority: "Low"
        }
      ]
    },
    {
      title: "Mobile & Accessibility",
      icon: <Smartphone className="h-5 w-5" />,
      features: [
        {
          name: "Progressive Web App",
          description: "Install as mobile app with offline capabilities",
          icon: <Smartphone className="h-4 w-4" />,
          priority: "Medium"
        },
        {
          name: "Location Services",
          description: "Auto-detect current location for faster input",
          icon: <Navigation className="h-4 w-4" />,
          priority: "High"
        },
        {
          name: "Voice Input",
          description: "Voice-to-text for location entry",
          icon: <Users className="h-4 w-4" />,
          priority: "Low"
        }
      ]
    }
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'bg-red-100 text-red-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'Low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-2">Potential Enhancement Ideas</h2>
        <p className="text-muted-foreground">
          Your app is already excellent! Here are some ideas to make it even better.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {enhancementCategories.map((category, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {category.icon}
                {category.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {category.features.map((feature, featureIndex) => (
                <div 
                  key={featureIndex}
                  className="flex items-start gap-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                >
                  <div className="p-1 rounded bg-muted">
                    {feature.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="font-medium">{feature.name}</h4>
                      <Badge 
                        variant="secondary" 
                        className={getPriorityColor(feature.priority)}
                      >
                        {feature.priority}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <h3 className="font-semibold mb-2 text-blue-900">Quick Implementation Ideas:</h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div>
              <strong className="text-blue-800">Easy Wins:</strong>
              <ul className="mt-1 space-y-1 text-blue-700">
                <li>• Add browser geolocation API integration</li>
                <li>• Implement URL sharing with query parameters</li>
                <li>• Add loading skeletons for better UX</li>
                <li>• Create a "Recent Searches" feature</li>
              </ul>
            </div>
            <div>
              <strong className="text-blue-800">Medium Complexity:</strong>
              <ul className="mt-1 space-y-1 text-blue-700">
                <li>• Integrate Google Places API for reviews</li>
                <li>• Add route visualization on the map</li>
                <li>• Implement local storage for favorites</li>
                <li>• Create export to calendar functionality</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}