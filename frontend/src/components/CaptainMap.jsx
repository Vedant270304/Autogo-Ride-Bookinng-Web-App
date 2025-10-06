import React, { useState, useEffect, useRef } from 'react'
import { LoadScript, GoogleMap, Marker } from '@react-google-maps/api'
import FallbackMap from './FallbackMap'

const containerStyle = {
    width: '100%',
    height: '100%', // Ensure full height
};

const center = {
    lat: 18.5204, // Default to Pune coordinates
    lng: 73.8567
};

const libraries = ['places'];

const CaptainMap = () => {
    const [currentPosition, setCurrentPosition] = useState(center);
    const [useGoogleMaps, setUseGoogleMaps] = useState(false);
    const [mapError, setMapError] = useState(false);
    const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false);
    const [mapInstance, setMapInstance] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [locationError, setLocationError] = useState(null);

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
                        setLocationError(null);
                        setIsLoading(false);
                    },
                    (error) => {
                        console.warn('Geolocation error:', error);
                        setLocationError(`Geolocation error: ${error.message}`);
                        setIsLoading(false);
                    },
                    {
                        enableHighAccuracy: true,
                        timeout: 10000,
                        maximumAge: 300000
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
                        setLocationError(null);
                    },
                    (error) => {
                        console.warn('Watch position error:', error);
                        setLocationError(`Location tracking error: ${error.message}`);
                    },
                    {
                        enableHighAccuracy: true,
                        timeout: 15000,
                        maximumAge: 300000
                    }
                );

                return () => navigator.geolocation.clearWatch(watchId);
            } else {
                setLocationError('Geolocation is not supported by this browser');
                setIsLoading(false);
            }
        } catch (error) {
            console.error('CaptainMap initialization error:', error);
            setMapError(true);
            setIsLoading(false);
        }
    }, []);

    // Initialize map instance when loaded
    const onMapLoad = (map) => {
        if (window.google?.maps) {
            console.log('Captain Google Maps loaded successfully');
            setGoogleMapsLoaded(true);
            setMapInstance(map);
        }
    };

    // Center map on current location
    const centerOnCurrentLocation = () => {
        if (mapInstance && currentPosition) {
            mapInstance.panTo(currentPosition);
            mapInstance.setZoom(15);
        }
    };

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
                    setLocationError(null);
                    setIsLoading(false);

                    if (mapInstance) {
                        mapInstance.panTo(newPosition);
                        mapInstance.setZoom(15);
                    }
                },
                (error) => {
                    console.warn('Refresh geolocation error:', error);
                    setLocationError(`Refresh error: ${error.message}`);
                    setIsLoading(false);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 0
                }
            );
        }
    };

    // If not using Google Maps or if there's an error, show fallback
    if (!useGoogleMaps || mapError) {
        return <FallbackMap />;
    }

    try {
        return (
            <div className="relative w-full h-full overflow-hidden">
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
                        console.log('Google Maps API loaded for CaptainMap');
                        setGoogleMapsLoaded(true);
                    }}
                    onError={(error) => {
                        console.error('Google Maps failed to load, switching to fallback', error);
                        setMapError(true);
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
                            fullscreenControl: true,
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
                                        '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
                                        '<circle cx="12" cy="12" r="10" fill="#10B981" stroke="white" stroke-width="2"/>' +
                                        '<circle cx="12" cy="12" r="4" fill="white"/>' +
                                        '</svg>'
                                    ),
                                    scaledSize: new window.google.maps.Size(32, 32),
                                    anchor: new window.google.maps.Point(16, 16)
                                }}
                                title="Your current location"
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

                {/* Status indicator */}
                <div className="absolute top-4 left-4 bg-white bg-opacity-90 backdrop-blur-sm rounded-lg p-3 shadow-lg z-10">
                    <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="text-sm font-medium text-green-600">Live Tracking Active</span>
                    </div>
                </div>

                {/* Location coordinates */}
                <div className="absolute top-4 right-4 bg-white bg-opacity-90 backdrop-blur-sm rounded-lg p-3 shadow-lg z-10">
                    <div className="text-xs text-gray-600">
                        <div>Lat: {currentPosition.lat.toFixed(6)}</div>
                        <div>Lng: {currentPosition.lng.toFixed(6)}</div>
                    </div>
                </div>
            </div>
        );
    } catch (error) {
        console.error('CaptainMap render error:', error);
        return <FallbackMap />;
    }
}

export default CaptainMap
