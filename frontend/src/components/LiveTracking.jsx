import React, { useState, useEffect, useRef } from 'react'
import { LoadScript, GoogleMap, Marker, DirectionsService, DirectionsRenderer } from '@react-google-maps/api'
import FallbackMap from './FallbackMap'

const containerStyle = {
    width: '100%',
    height: '100%',
};

const center = {
    lat: 18.5204, // Default to Pune coordinates
    lng: 73.8567
};

const libraries = ['places', 'directions'];

const LiveTracking = ({ pickup, destination, onError, onDistanceUpdate }) => {
    const [currentPosition, setCurrentPosition] = useState(center);
    const [useGoogleMaps, setUseGoogleMaps] = useState(false);
    const [mapError, setMapError] = useState(false);
    const [directionsResult, setDirectionsResult] = useState(null);
    const [directionsService, setDirectionsService] = useState(null);
    const [showDirections, setShowDirections] = useState(false);
    const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false);
    const [mapInstance, setMapInstance] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [locationError, setLocationError] = useState(null);
    const [hasUserLocation, setHasUserLocation] = useState(false);
    const hasLocationRef = useRef(false); // Track if we've ever gotten location

    useEffect(() => {
        try {
            // Check if Google Maps API key is available
            const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
            if (apiKey && apiKey !== 'your_google_maps_api_key_here') {
                setUseGoogleMaps(true);
            } else {
                console.log('Google Maps API key not available, using fallback map');
                setUseGoogleMaps(false);
                setIsLoading(false);
            }

            // Get user location
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        const { latitude, longitude } = position.coords;
                        const newPosition = {
                            lat: latitude,
                            lng: longitude
                        };
                        setCurrentPosition(newPosition);
                        setHasUserLocation(true); // Mark that we have user's real location
                        hasLocationRef.current = true; // Mark that we've gotten location
                        setLocationError(null); // Clear any previous errors
                        setIsLoading(false);
                        // Immediately pan map if it's already loaded
                        if (mapInstance) {
                            mapInstance.panTo(newPosition);
                            mapInstance.setZoom(15);
                        }
                    },
                    (error) => {
                        console.warn('Initial geolocation error:', error);
                        // Don't show error immediately - watchPosition might still succeed
                        // Only show error if watchPosition also fails
                        const errorMessage = error.code === 1 ? 'Location permission denied' :
                                           error.code === 2 ? 'Location unavailable' :
                                           error.code === 3 ? 'Location request timeout' :
                                           `Location error: ${error.message}`;
                        // Set error but don't set isLoading to false yet - wait for watchPosition
                        if (error.code === 1) {
                            // Permission denied - this is fatal
                            setLocationError(errorMessage);
                            setIsLoading(false);
                            if (onError) onError(errorMessage);
                        }
                    },
                    {
                        enableHighAccuracy: false, // Use less accurate but faster GPS
                        timeout: 30000, // Increase timeout to 30 seconds
                        maximumAge: 60000 // Allow 1 minute old cache if fresh request times out
                    }
                );

                const watchId = navigator.geolocation.watchPosition(
                    (position) => {
                        const { latitude, longitude } = position.coords;
                        const newPosition = {
                            lat: latitude,
                            lng: longitude
                        };
                        setCurrentPosition(newPosition);
                        setHasUserLocation(true);
                        hasLocationRef.current = true; // Mark that we've gotten location
                        setLocationError(null); // Clear any previous errors
                        setIsLoading(false); // Ensure loading is false when we get location
                        // Pan map to updated location
                        if (mapInstance) {
                            mapInstance.panTo(newPosition);
                        }
                    },
                    (error) => {
                        console.warn('Watch position error:', error);
                        // Only show error if we haven't gotten a location yet
                        if (!hasLocationRef.current) {
                            const errorMessage = error.code === 1 ? 'Location permission denied' :
                                               error.code === 2 ? 'Location unavailable' :
                                               error.code === 3 ? 'Location request timeout' :
                                               `Location tracking error: ${error.message}`;
                            setLocationError(errorMessage);
                            setIsLoading(false);
                        }
                        // If we already have location, just log but don't show error to user
                    },
                    {
                        enableHighAccuracy: false, // Use less accurate but faster GPS
                        timeout: 30000, // Increase timeout
                        maximumAge: 120000 // 2 minute cache max for watch
                    }
                );

                return () => navigator.geolocation.clearWatch(watchId);
            } else {
                setLocationError('Geolocation is not supported by this browser');
                setIsLoading(false);
            }
        } catch (error) {
            console.error('LiveTracking initialization error:', error);
            setMapError(true);
            setIsLoading(false);
            if (onError) onError(`Initialization error: ${error.message}`);
        }
    }, [onError, mapInstance]);

    // Calculate directions when pickup and destination are provided
    const calculateDirections = () => {
        if (directionsService && pickup && destination && googleMapsLoaded && window.google?.maps) {
            directionsService.route(
                {
                    origin: pickup,
                    destination: destination,
                    travelMode: window.google.maps.TravelMode.DRIVING,
                },
                (result, status) => {
                    if (status === 'OK') {
                        console.log('Directions calculated successfully');
                        setDirectionsResult(result);
                        setShowDirections(true);
                        
                        // Extract distance and duration info and pass to parent
                        if (onDistanceUpdate && result.routes[0].legs[0]) {
                            const leg = result.routes[0].legs[0];
                            onDistanceUpdate({
                                distance: leg.distance,
                                duration: leg.duration,
                                distanceText: leg.distance.text,
                                durationText: leg.duration.text
                            });
                        }
                    } else {
                        console.error('Directions request failed:', status);
                    }
                }
            );
        }
    };

    // Initialize directions service when map loads
    const onMapLoad = (map) => {
        if (window.google?.maps) {
            console.log('Google Maps loaded successfully');
            setGoogleMapsLoaded(true);
            setMapInstance(map);
            const service = new window.google.maps.DirectionsService();
            setDirectionsService(service);
        }
    };

    // Center map on current location
    const centerOnCurrentLocation = () => {
        if (mapInstance && currentPosition) {
            mapInstance.panTo(currentPosition);
            mapInstance.setZoom(15);
        }
    };

    // Auto-center map when location updates (only when we have a real user location)
    useEffect(() => {
        if (mapInstance && currentPosition && googleMapsLoaded && hasUserLocation) {
            // Only pan if we have a real user location (not the default)
            mapInstance.panTo(currentPosition);
            mapInstance.setZoom(15);
        }
    }, [currentPosition, mapInstance, googleMapsLoaded, hasUserLocation]);

    // Refresh map
    const refreshMap = () => {
        setMapError(false);
        setLocationError(null);
        setIsLoading(true);
        
        // Re-initialize geolocation
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    const newPosition = {
                        lat: latitude,
                        lng: longitude
                    };
                        setCurrentPosition(newPosition);
                    setHasUserLocation(true);
                    hasLocationRef.current = true;
                    setLocationError(null);
                    setIsLoading(false);
                    
                    if (mapInstance) {
                        mapInstance.panTo(newPosition);
                        mapInstance.setZoom(15);
                    }
                },
                (error) => {
                            console.warn('Refresh geolocation error:', error);
                        const errorMessage = error.code === 1 ? 'Location permission denied. Please enable location access in your browser settings.' :
                                           error.code === 2 ? 'Location unavailable. Please check your GPS settings.' :
                                           error.code === 3 ? 'Location request timeout. Please try again.' :
                                           `Refresh error: ${error.message}`;
                        setLocationError(errorMessage);
                        setIsLoading(false);
                    },
                {
                    enableHighAccuracy: false,
                    timeout: 30000,
                    maximumAge: 60000
                }
            );
        }
    };

    // Calculate directions when service is ready and we have locations
    useEffect(() => {
        if (directionsService && pickup && destination && useGoogleMaps && googleMapsLoaded) {
            calculateDirections();
        }
    }, [directionsService, pickup, destination, googleMapsLoaded]);

    // Handle fallback distance calculation (must be before conditional return)
    useEffect(() => {
        if ((!useGoogleMaps || mapError) && pickup && destination && onDistanceUpdate) {
            // Use the same mock calculation as the backend for fallback
            const hashString = (str) => {
                let hash = 0;
                for (let i = 0; i < str.length; i++) {
                    const char = str.charCodeAt(i);
                    hash = ((hash << 5) - hash) + char;
                    hash = hash & hash;
                }
                return Math.abs(hash);
            };
            
            const locationHash = hashString((pickup || '') + (destination || ''));
            const baseDistance = 1500 + (locationHash % 23500); // 1.5km to 25km in meters
            const distanceKm = baseDistance / 1000;
            const averageSpeed = 22;
            const estimatedDuration = (distanceKm / averageSpeed) * 60;
            const trafficMultiplier = 1.1 + ((locationHash % 30) / 100);
            const finalDuration = Math.round(estimatedDuration * trafficMultiplier);
            
            console.log('Fallback distance calculation:', `${distanceKm.toFixed(1)} km`);
            onDistanceUpdate({
                distance: { text: `${distanceKm.toFixed(1)} km`, value: Math.round(baseDistance) },
                duration: { text: `${finalDuration} mins`, value: finalDuration * 60 },
                distanceText: `${distanceKm.toFixed(1)} km`,
                durationText: `${finalDuration} mins`
            });
        }
    }, [pickup, destination, onDistanceUpdate, useGoogleMaps, mapError]);

    // If not using Google Maps or if there's an error, show fallback
    if (!useGoogleMaps || mapError) {
        return <FallbackMap />;
    }

    try {
        return (
            <div className="relative w-full h-full">
                {/* Loading overlay */}
                {isLoading && (
                    <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 flex items-center justify-center z-20 backdrop-blur-sm">
                        <div className="text-center">
                            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                            <p className="text-blue-600 dark:text-blue-400 font-medium">
                                {useGoogleMaps ? 'Loading Google Maps...' : 'Loading map...'}
                            </p>
                        </div>
                    </div>
                )}

                {/* Error overlay */}
                {(mapError || locationError) && (
                    <div className="absolute top-4 left-4 right-4 z-30">
                        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                    <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="text-red-700 dark:text-red-300 text-sm font-medium">
                                        {mapError ? 'Map loading failed' : 'Location error'}
                                    </span>
                                </div>
                                <button
                                    onClick={refreshMap}
                                    className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-sm font-medium"
                                >
                                    Retry
                                </button>
                            </div>
                            {locationError && (
                                <p className="text-red-600 dark:text-red-400 text-xs mt-1">{locationError}</p>
                            )}
                        </div>
                    </div>
                )}

                {/* Google Maps loading indicator */}
                {!googleMapsLoaded && useGoogleMaps && !isLoading && (
                    <div className="absolute inset-0 bg-blue-50 dark:bg-blue-900/10 flex items-center justify-center z-20">
                        <div className="text-center">
                            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                            <p className="text-blue-600 dark:text-blue-400 font-medium">Initializing Google Maps...</p>
                        </div>
                    </div>
                )}
                <LoadScript
                    googleMapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
                    libraries={libraries}
                    onLoad={() => {
                        console.log('Google Maps API loaded');
                        setGoogleMapsLoaded(true);
                    }}
                    onError={(error) => {
                        console.error('Google Maps failed to load, switching to fallback', error);
                        setMapError(true);
                        if (onError) onError(`Google Maps loading error: ${error?.message || 'Unknown error'}`);
                    }}
                >
                <GoogleMap
                    mapContainerStyle={containerStyle}
                    center={currentPosition}
                    zoom={15}
                    onLoad={onMapLoad}
                    onError={() => {
                        console.error('Google Maps error, switching to fallback');
                        setMapError(true);
                    }}
                    options={{
                        zoomControl: true,
                        streetViewControl: false,
                        mapTypeControl: false,
                        fullscreenControl: false,
                        gestureHandling: 'greedy', // Enable full mouse interaction
                        disableDoubleClickZoom: false, // Enable double-click zoom
                        scrollwheel: true, // Enable mouse wheel zoom
                        draggable: true, // Enable map dragging
                        keyboardShortcuts: true, // Enable keyboard navigation
                        styles: [
                            {
                                featureType: "poi",
                                elementType: "labels",
                                stylers: [{ visibility: "off" }]
                            },
                            {
                                featureType: "transit",
                                elementType: "labels",
                                stylers: [{ visibility: "off" }]
                            }
                        ]
                    }}
                >
                    {/* Current location marker */}
                    {googleMapsLoaded && (
                        <Marker 
                            position={currentPosition} 
                            icon={{
                                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
                                    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
                                    '<circle cx="12" cy="12" r="8" fill="#4285F4"/>' +
                                    '<circle cx="12" cy="12" r="3" fill="white"/>' +
                                    '</svg>'
                                ),
                                scaledSize: new window.google.maps.Size(24, 24),
                            }}
                            title="Your current location"
                        />
                    )}
                    
                    {/* Show directions if available */}
                    {showDirections && directionsResult && (
                        <DirectionsRenderer 
                            directions={directionsResult}
                            options={{
                                suppressMarkers: false,
                                polylineOptions: {
                                    strokeColor: '#4285F4',
                                    strokeWeight: 5,
                                    strokeOpacity: 0.8
                                }
                            }}
                        />
                    )}
                </GoogleMap>
            </LoadScript>
                
                {/* Enhanced Map Controls */}
                {useGoogleMaps && googleMapsLoaded && !isLoading && (
                    <div className="absolute bottom-6 right-4 z-10">
                        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                            <div className="flex flex-col">
                                {/* Center on location button */}
                                <button
                                    onClick={centerOnCurrentLocation}
                                    className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group"
                                    title="Center on my location"
                                >
                                    <svg className="w-5 h-5 text-gray-600 dark:text-gray-300 group-hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                </button>

                                {/* Directions toggle */}
                                {directionsResult && (
                                    <>
                                        <div className="w-full h-px bg-gray-200 dark:bg-gray-700"></div>
                                        <button
                                            onClick={() => setShowDirections(!showDirections)}
                                            className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group"
                                            title={showDirections ? 'Hide route' : 'Show route'}
                                        >
                                            <svg className={`w-5 h-5 transition-colors ${showDirections ? 'text-blue-500' : 'text-gray-600 dark:text-gray-300 group-hover:text-blue-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                                            </svg>
                                        </button>
                                    </>
                                )}

                                {/* Refresh button */}
                                <div className="w-full h-px bg-gray-200 dark:bg-gray-700"></div>
                                <button
                                    onClick={refreshMap}
                                    className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group"
                                    title="Refresh map"
                                >
                                    <svg className="w-5 h-5 text-gray-600 dark:text-gray-300 group-hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            
            {/* Trip info */}
            {pickup && destination && (
                <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-3 z-10 max-w-xs">
                    <h3 className="font-semibold text-sm mb-2">🚖 Trip Route</h3>
                    <div className="text-xs text-gray-600 space-y-1">
                        <div><strong>From:</strong> {pickup}</div>
                        <div><strong>To:</strong> {destination}</div>
                        {directionsResult && (
                            <div className="mt-2 pt-2 border-t">
                                <div><strong>Distance:</strong> {directionsResult.routes[0].legs[0].distance?.text}</div>
                                <div><strong>Duration:</strong> {directionsResult.routes[0].legs[0].duration?.text}</div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
        );
    } catch (error) {
        console.error('LiveTracking render error:', error);
        if (onError) onError(`Render error: ${error.message}`);
        return <FallbackMap />;
    }
}

export default LiveTracking
