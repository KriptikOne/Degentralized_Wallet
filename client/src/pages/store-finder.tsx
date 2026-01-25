import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Store, MapPin, Search, Navigation, ExternalLink, 
  Phone, Globe, Star, Filter 
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons in Leaflet with webpack/vite
// This is a known issue with Leaflet in bundled environments
const DefaultIcon = L.Icon.Default.prototype as any;
if (DefaultIcon._getIconUrl) {
  delete DefaultIcon._getIconUrl;
}
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface DogeStore {
  id: string;
  name: string;
  address: string;
  city: string;
  state?: string;
  country: string;
  latitude: number;
  longitude: number;
  phone?: string;
  website?: string;
  category: string;
  description?: string;
  verified: boolean;
}

// Sample Dogecoin-accepting stores (in a real app, this would come from an API)
const sampleStores: DogeStore[] = [
  {
    id: '1',
    name: 'Doge Pizza',
    address: '123 Crypto St',
    city: 'San Francisco',
    state: 'CA',
    country: 'USA',
    latitude: 37.7749,
    longitude: -122.4194,
    phone: '+1 415-555-0100',
    website: 'https://dogepizza.example.com',
    category: 'Restaurant',
    description: 'Best pizza in town, accepts Dogecoin!',
    verified: true
  },
  {
    id: '2',
    name: 'Crypto Coffee Shop',
    address: '456 Blockchain Ave',
    city: 'Austin',
    state: 'TX',
    country: 'USA',
    latitude: 30.2672,
    longitude: -97.7431,
    phone: '+1 512-555-0200',
    website: 'https://cryptocoffee.example.com',
    category: 'Cafe',
    description: 'Coffee and crypto, the perfect combination',
    verified: true
  },
  {
    id: '3',
    name: 'Doge Electronics',
    address: '789 Tech Blvd',
    city: 'Seattle',
    state: 'WA',
    country: 'USA',
    latitude: 47.6062,
    longitude: -122.3321,
    phone: '+1 206-555-0300',
    category: 'Electronics',
    description: 'Latest tech, pay with Doge',
    verified: false
  },
  {
    id: '4',
    name: 'Much Wow Bookstore',
    address: '321 Reading Ln',
    city: 'Portland',
    state: 'OR',
    country: 'USA',
    latitude: 45.5152,
    longitude: -122.6784,
    website: 'https://muchwowbooks.example.com',
    category: 'Bookstore',
    description: 'Books for every Shibe',
    verified: true
  }
];

// Component to recenter map when user location changes
function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

export default function StoreFinder() {
  const { toast } = useToast();
  const [stores, setStores] = useState<DogeStore[]>(sampleStores);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [userLocation, setUserLocation] = useState<[number, number]>([37.7749, -122.4194]); // Default: San Francisco
  const [mapCenter, setMapCenter] = useState<[number, number]>([37.7749, -122.4194]);
  const [selectedStore, setSelectedStore] = useState<DogeStore | null>(null);

  // Get user's location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location: [number, number] = [
            position.coords.latitude,
            position.coords.longitude
          ];
          setUserLocation(location);
          setMapCenter(location);
          toast({
            title: "Location Found",
            description: "Showing stores near you",
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          toast({
            title: "Location Unavailable",
            description: "Showing default location (San Francisco)",
            variant: "default",
          });
        }
      );
    }
  }, [toast]);

  // Calculate distance between two points (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Filter stores
  const filteredStores = stores.filter(store => {
    const matchesSearch = store.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         store.city.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || store.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Sort stores by distance
  const sortedStores = [...filteredStores].sort((a, b) => {
    const distA = calculateDistance(userLocation[0], userLocation[1], a.latitude, a.longitude);
    const distB = calculateDistance(userLocation[0], userLocation[1], b.latitude, b.longitude);
    return distA - distB;
  });

  // Get unique categories
  const categories = ['All', ...Array.from(new Set(stores.map(s => s.category)))];

  // Custom marker icon
  const createCustomIcon = (verified: boolean) => {
    const color = verified ? '#FFD700' : '#FFA500';
    return L.divIcon({
      className: 'custom-marker',
      html: `<div style="background: ${color}; width: 30px; height: 30px; border-radius: 50%; border: 2px solid white; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2L2 7L12 12L22 7L12 2Z"/>
          <path d="M2 17L12 22L22 17"/>
          <path d="M2 12L12 17L22 12"/>
        </svg>
      </div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
  };

  return (
    <div className="min-h-screen pb-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="h-6 w-6 doge-glow-strong" />
            Dogecoin Store Finder
          </CardTitle>
          <CardDescription>
            Find local businesses that accept Dogecoin payments
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search and Filters */}
          <div className="flex gap-2 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search stores or cities..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMapCenter(userLocation);
                toast({
                  title: "Recentered",
                  description: "Map centered on your location",
                });
              }}
            >
              <Navigation className="h-4 w-4 mr-2" />
              My Location
            </Button>
          </div>

          {/* Category Filter */}
          <div className="flex gap-2 flex-wrap">
            {categories.map((category) => (
              <Badge
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                className="cursor-pointer hover:opacity-80"
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </Badge>
            ))}
          </div>

          {/* Map */}
          <div className="h-[400px] w-full rounded-lg overflow-hidden border">
            <MapContainer
              center={mapCenter}
              zoom={10}
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapController center={mapCenter} />
              
              {/* Store Markers */}
              {sortedStores.map((store) => (
                <Marker
                  key={store.id}
                  position={[store.latitude, store.longitude]}
                  icon={createCustomIcon(store.verified)}
                  eventHandlers={{
                    click: () => {
                      setSelectedStore(store);
                      setMapCenter([store.latitude, store.longitude]);
                    },
                  }}
                >
                  <Popup>
                    <div className="p-2 min-w-[200px]">
                      <h3 className="font-bold text-lg mb-1">{store.name}</h3>
                      {store.verified && (
                        <Badge variant="default" className="mb-2">
                          <Star className="h-3 w-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                      <p className="text-sm text-muted-foreground mb-2">{store.category}</p>
                      <p className="text-sm mb-1">{store.address}</p>
                      <p className="text-sm mb-2">{store.city}, {store.state} {store.country}</p>
                      {store.description && (
                        <p className="text-xs italic mb-2">{store.description}</p>
                      )}
                      <div className="flex flex-col gap-1 mt-2">
                        {store.phone && (
                          <a 
                            href={`tel:${store.phone}`} 
                            className="text-sm text-primary hover:underline flex items-center gap-1"
                          >
                            <Phone className="h-3 w-3" />
                            {store.phone}
                          </a>
                        )}
                        {store.website && (
                          <a 
                            href={store.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-primary hover:underline flex items-center gap-1"
                          >
                            <Globe className="h-3 w-3" />
                            Website
                          </a>
                        )}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          {/* Store List */}
          <div className="space-y-2">
            <h3 className="font-semibold flex items-center gap-2">
              <MapPin className="h-5 w-5 doge-glow-strong" />
              Nearby Stores ({sortedStores.length})
            </h3>
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {sortedStores.map((store) => {
                const distance = calculateDistance(
                  userLocation[0],
                  userLocation[1],
                  store.latitude,
                  store.longitude
                );
                return (
                  <Card
                    key={store.id}
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      selectedStore?.id === store.id ? 'border-primary' : ''
                    }`}
                    onClick={() => {
                      setSelectedStore(store);
                      setMapCenter([store.latitude, store.longitude]);
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold">{store.name}</h4>
                            {store.verified && (
                              <Badge variant="default" className="text-xs">
                                <Star className="h-3 w-3 mr-1" />
                                Verified
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-1">
                            {store.category}
                          </p>
                          <p className="text-sm">{store.address}</p>
                          <p className="text-sm">{store.city}, {store.state} {store.country}</p>
                          {store.description && (
                            <p className="text-xs italic mt-1 text-muted-foreground">
                              {store.description}
                            </p>
                          )}
                        </div>
                        <div className="text-right ml-4">
                          <Badge variant="outline" className="mb-2">
                            {distance.toFixed(1)} km
                          </Badge>
                          <div className="flex flex-col gap-1">
                            {store.website && (
                              <a
                                href={store.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-xs text-primary hover:underline flex items-center gap-1"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Visit
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Info Banner */}
          <Card className="bg-primary/10 border-primary/20">
            <CardContent className="p-4">
              <p className="text-sm">
                <strong>Note:</strong> This is a sample store finder. In production, this would connect to a 
                real-time database of Dogecoin-accepting merchants. Want to add your business? 
                Submit it through our merchant portal!
              </p>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}
