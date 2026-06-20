import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MapPreset, CompareTool } from '../types';
import { 
  SlidersHorizontal, 
  Layers, 
  Columns, 
  Maximize2, 
  ZoomIn, 
  ZoomOut, 
  MapPin, 
  Globe, 
  Settings, 
  RefreshCw,
  Search,
  Eye,
  Crosshair,
  Bug,
  Terminal,
  X,
  CheckCircle,
  AlertTriangle,
  Trash2,
  Copy,
  HelpCircle
} from 'lucide-react';

interface MapSliderProps {
  preset: MapPreset;
  customLeftUrl: string;
  customRightUrl: string;
  onCustomUrlsChange: (left: string, right: string) => void;
}

export default function MapSlider({
  preset,
  customLeftUrl,
  customRightUrl,
  onCustomUrlsChange
}: MapSliderProps) {
  const [tool, setTool] = useState<CompareTool>('slider');
  const [sliderPosition, setSliderPosition] = useState<number>(50); // 0 to 100
  const [opacity, setOpacity] = useState<number>(50); // 0 to 100
  const [showBounds, setShowBounds] = useState<boolean>(true);
  const [showCrosshair, setShowCrosshair] = useState<boolean>(true);
  const [showLayerA, setShowLayerA] = useState<boolean>(true);
  const [showLayerB, setShowLayerB] = useState<boolean>(true);

  // Map references
  const mapRefA = useRef<L.Map | null>(null);
  const mapRefB = useRef<L.Map | null>(null);
  
  // Track layers added to maps
  const layerRefA = useRef<L.TileLayer | null>(null);
  const layerRefB = useRef<L.TileLayer | null>(null);

  // Bounds rectangles (including cross-mapped copies to prevent clipping by slider viewports)
  const boundsRectA = useRef<L.Rectangle | null>(null);
  const boundsRectB = useRef<L.Rectangle | null>(null);
  const boundsRectA2 = useRef<L.Rectangle | null>(null);
  const boundsRectB2 = useRef<L.Rectangle | null>(null);

  // Active URLs
  const leftUrl = customLeftUrl || preset.leftUrl;
  const rightUrl = customRightUrl || preset.rightUrl;

  // Manual configuration inputs
  const [leftTileInput, setLeftTileInput] = useState(leftUrl);
  const [rightTileInput, setRightTileInput] = useState(rightUrl);
  
  // Custom Bounds input parsing
  const [customBoundsLeft, setCustomBoundsLeft] = useState('150.8240, -34.4210, 151.9737, -33.4204');
  const [customBoundsRight, setCustomBoundsRight] = useState('150.8240, -34.4209, 151.9627, -33.4204');
  const [boundsMessage, setBoundsMessage] = useState('');

  // Synchronize input fields when preset or custom URLs prop changes
  useEffect(() => {
    setLeftTileInput(leftUrl);
    setRightTileInput(rightUrl);
    
    // Ensure both layers are enabled and background is off by default
    setShowLayerA(true);
    setShowLayerB(true);
    setBasemapType('none');
    
    if (preset.id === 'user-sentinel') {
      setCustomBoundsLeft('150.8240, -34.4210, 151.9737, -33.4204');
      setCustomBoundsRight('150.8240, -34.4209, 151.9627, -33.4204');
    } else if (preset.id === 'newcastle-sentinel') {
      setCustomBoundsLeft('150.8240, -33.4210, 151.9737, -32.4204');
      setCustomBoundsRight('150.8240, -33.4209, 151.9627, -32.4204');
    } else {
      setCustomBoundsLeft('150.8240, -34.4210, 151.9737, -33.4204');
      setCustomBoundsRight('150.8240, -34.4209, 151.9627, -33.4204');
    }

    setLogs(prev => [...prev.slice(-99), {
      id: 'preset-' + preset.id + '-' + Date.now(),
      timestamp: new Date().toLocaleTimeString(),
      type: 'info',
      source: 'preset',
      message: `Active Preset loaded: "${preset.name}". Reconfigured overlay stream urls & boundaries.`
    }]);
  }, [preset, customLeftUrl, customRightUrl]);

  // Slider Dragging State
  const [isDragging, setIsDragging] = useState(false);
  const sliderContainerRef = useRef<HTMLDivElement>(null);

  // Basemap & high-precision coordinate tracking states
  const [basemapType, setBasemapType] = useState<'osm' | 'topo' | 'none'>('none');
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({ lat: -33.91, lng: 150.85 });
  const [mapZoom, setMapZoom] = useState<number>(10);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number } | null>(null);
  const basemapRefA = useRef<L.TileLayer | null>(null);
  const basemapRefB = useRef<L.TileLayer | null>(null);
  const [mapsInitialized, setMapsInitialized] = useState<boolean>(false);

  // Layer loading progress trackers
  const [tileStatsA, setTileStatsA] = useState<{ total: number; loaded: number; errors: number }>({ total: 0, loaded: 0, errors: 0 });
  const [tileStatsB, setTileStatsB] = useState<{ total: number; loaded: number; errors: number }>({ total: 0, loaded: 0, errors: 0 });
  const [layerALoading, setLayerALoading] = useState<boolean>(false);
  const [layerBLoading, setLayerBLoading] = useState<boolean>(false);

  // Real-Time Diagnostic Logging states
  const [logs, setLogs] = useState<Array<{ 
    id: string; 
    timestamp: string; 
    type: 'info' | 'success' | 'warn' | 'error'; 
    source: 'map-a' | 'map-b' | 'system' | 'preset'; 
    message: string; 
  }>>([
    { 
      id: 'init', 
      timestamp: new Date().toLocaleTimeString(), 
      type: 'info', 
      source: 'system', 
      message: 'Workspace loaded. Ready to compare and diagnose imagery streams.' 
    }
  ]);
  const [showDebugConsole, setShowDebugConsole] = useState<boolean>(true);
  const [logFilter, setLogFilter] = useState<'all' | 'map-a' | 'map-b' | 'system'>('all');
  const [logSearch, setLogSearch] = useState<string>('');

  // Initialize Maps
  useEffect(() => {
    // Cleanup previous maps if elements already exist
    if (mapRefA.current) {
      try {
        mapRefA.current.remove();
      } catch (e) {
        console.warn("Error removing mapRefA:", e);
      }
      mapRefA.current = null;
    }
    if (mapRefB.current) {
      try {
        mapRefB.current.remove();
      } catch (e) {
        console.warn("Error removing mapRefB:", e);
      }
      mapRefB.current = null;
    }

    // Determine initial center and zoom
    const initialCenter = preset.center || [-33.91, 150.85];
    const initialZoom = preset.zoom || 9;

    // Reset Leaflet internal tracking property on DOM nodes to prevent "container already in use" errors
    const mapAEl = document.getElementById('map-a');
    if (mapAEl && (mapAEl as any)._leaflet_id) {
      delete (mapAEl as any)._leaflet_id;
    }
    const mapBEl = document.getElementById('map-b');
    if (mapBEl && (mapBEl as any)._leaflet_id) {
      delete (mapBEl as any)._leaflet_id;
    }

    // Determine combined bounds dynamically to show both extents
    let initialMapBounds: L.LatLngBounds | null = null;
    let boundsLeftStr = '150.8240, -34.4210, 151.9737, -33.4204';
    let boundsRightStr = '150.8240, -34.4209, 151.9627, -33.4204';
    if (preset.id === 'user-sentinel') {
      boundsLeftStr = '150.8240, -34.4210, 151.9737, -33.4204';
      boundsRightStr = '150.8240, -34.4209, 151.9627, -33.4204';
    } else if (preset.id === 'newcastle-sentinel') {
      boundsLeftStr = '150.8240, -33.4210, 151.9737, -32.4204';
      boundsRightStr = '150.8240, -33.4209, 151.9627, -32.4204';
    }

    try {
      const leftParts = boundsLeftStr.split(',').map(Number);
      const rightParts = boundsRightStr.split(',').map(Number);
      if (leftParts.length === 4 && !leftParts.some(isNaN) && rightParts.length === 4 && !rightParts.some(isNaN)) {
        const boundsA = L.latLngBounds([[leftParts[1], leftParts[0]], [leftParts[3], leftParts[2]]]);
        const boundsB = L.latLngBounds([[rightParts[1], rightParts[0]], [rightParts[3], rightParts[2]]]);
        initialMapBounds = boundsA.extend(boundsB);
      }
    } catch (e) {
      console.warn("Could not calculate combined bounds:", e);
    }

    // Create Map A
    if (mapAEl) {
      try {
        mapRefA.current = L.map('map-a', {
          center: initialCenter,
          zoom: initialZoom,
          zoomControl: false,
          attributionControl: false
        });

        // Fit Map A view to combined bounds instantly on mount to ensure layers overlay each other
        if (initialMapBounds) {
          mapRefA.current.fitBounds(initialMapBounds);
        } else if (preset.bounds) {
          mapRefA.current.fitBounds(preset.bounds as L.LatLngBoundsExpression);
        }
      } catch (err) {
        console.error("Failed to create Leaflet map A:", err);
      }
    }

    // Create Map B
    if (mapBEl) {
      try {
        mapRefB.current = L.map('map-b', {
          center: initialCenter,
          zoom: initialZoom,
          zoomControl: false,
          attributionControl: false
        });

        // Fit Map B view to combined bounds instantly on mount to ensure layers overlay each other
        if (initialMapBounds) {
          mapRefB.current.fitBounds(initialMapBounds);
        } else if (preset.bounds) {
          mapRefB.current.fitBounds(preset.bounds as L.LatLngBoundsExpression);
        }
      } catch (err) {
        console.error("Failed to create Leaflet map B:", err);
      }
    }

    // Synchronize Viewports between maps A and B
    const mapA = mapRefA.current;
    const mapB = mapRefB.current;

    if (mapA && mapB) {
      let isSyncingA = false;
      let isSyncingB = false;

      const syncAtoB = () => {
        if (!isSyncingB) {
          isSyncingA = true;
          mapB.setView(mapA.getCenter(), mapA.getZoom(), { animate: false });
          isSyncingA = false;
        }
      };

      const syncBtoA = () => {
        if (!isSyncingA) {
          isSyncingB = true;
          mapA.setView(mapB.getCenter(), mapB.getZoom(), { animate: false });
          isSyncingB = false;
        }
      };

      mapA.on('move', syncAtoB);
      mapA.on('zoomend', syncAtoB);
      
      mapB.on('move', syncBtoA);
      mapB.on('zoomend', syncBtoA);

      // Force instant coordinate sync on start
      mapB.setView(mapA.getCenter(), mapA.getZoom(), { animate: false });

      // High-precision coordinates and zoom monitoring
      const updateCoords = () => {
        const c = mapA.getCenter();
        setMapCenter({ lat: c.lat, lng: c.lng });
        setMapZoom(mapA.getZoom());
      };

      // Set initial values
      const initialCenter = mapA.getCenter();
      setMapCenter({ lat: initialCenter.lat, lng: initialCenter.lng });
      setMapZoom(mapA.getZoom());

      mapA.on('move', updateCoords);
      mapA.on('zoomend', updateCoords);

      // Mouse latitude and longitude cursor tracking
      const handleMouseMove = (e: L.LeafletMouseEvent) => {
        setCursorCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
      };
      
      const handleMouseOut = () => {
        setCursorCoords(null);
      };

      mapA.on('mousemove', handleMouseMove);
      mapA.on('mouseout', handleMouseOut);
      mapB.on('mousemove', handleMouseMove);
      mapB.on('mouseout', handleMouseOut);

      // Signal that the maps are initialized and ready for overlays/basemaps
      setMapsInitialized(true);
    }

    // Double force size invalidation after a slight timeout to ensure container has painted full aspect ratios
    const timer = setTimeout(() => {
      if (mapRefA.current) mapRefA.current.invalidateSize();
      if (mapRefB.current) mapRefB.current.invalidateSize();
    }, 150);

    // Cleanup on unmount
    return () => {
      clearTimeout(timer);
      setMapsInitialized(false);
      if (mapRefA.current) {
        try {
          mapRefA.current.remove();
        } catch (e) {
          console.warn("Cleanup error on mapA:", e);
        }
        mapRefA.current = null;
      }
      if (mapRefB.current) {
        try {
          mapRefB.current.remove();
        } catch (e) {
          console.warn("Cleanup error on mapB:", e);
        }
        mapRefB.current = null;
      }
    };
  }, [preset.id]); // Re-init on preset changes to lock initial coordinate system

  // Keep maps resized perfectly whenever tool selection changes
  useEffect(() => {
    const timer = setTimeout(() => {
      if (mapRefA.current) mapRefA.current.invalidateSize();
      if (mapRefB.current) mapRefB.current.invalidateSize();
    }, 150);
    return () => clearTimeout(timer);
  }, [tool]);

  // Handle Tile Updates on Layer Ref A & B
  useEffect(() => {
    const mapA = mapRefA.current;
    const mapB = mapRefB.current;

    if (!mapsInitialized || !mapA || !mapB) return;

    // Remove old layers
    if (layerRefA.current) {
      mapA.removeLayer(layerRefA.current);
      layerRefA.current = null;
    }
    if (layerRefB.current) {
      mapB.removeLayer(layerRefB.current);
      layerRefB.current = null;
    }

    // Helper to extract optimal tile size (512 for high-res cogs/sentinel, else 256)
    const getTileSize = (url: string) => {
      if (url.includes('tilesize=512') || url.includes('512')) {
        return 512;
      }
      return 256;
    };

    // Add layers with specific higher zIndex
    try {
      if (showLayerA) {
        setLogs(prev => [...prev.slice(-99), {
          id: 'la-init-' + Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          type: 'info',
          source: 'map-a',
          message: `Attempting to initialize Layer A: ${leftUrl.slice(0, 60)}...`
        }]);

        const layerA = L.tileLayer(leftUrl, {
          maxZoom: 22,
          tileSize: getTileSize(leftUrl),
          zoomOffset: getTileSize(leftUrl) === 512 ? -1 : 0,
          zIndex: 10
        });

        layerA.on('loading', () => {
          setLayerALoading(true);
          setTileStatsA({ total: 0, loaded: 0, errors: 0 });
          setLogs(prev => [...prev.slice(-99), {
            id: 'la-loading-' + Date.now(),
            timestamp: new Date().toLocaleTimeString(),
            type: 'info',
            source: 'map-a',
            message: `Layer A started requesting tiles from server...`
          }]);
        });

        layerA.on('tileloadstart', () => {
          setTileStatsA(prev => ({ ...prev, total: prev.total + 1 }));
        });

        layerA.on('tileload', (e: L.TileEvent) => {
          setTileStatsA(prev => ({ ...prev, loaded: prev.loaded + 1 }));
          const tileUrl = e.tile.src;
          setLogs(prev => {
            return [...prev.slice(-99), {
              id: 'la-tile-' + Date.now() + Math.random(),
              timestamp: new Date().toLocaleTimeString(),
              type: 'success',
              source: 'map-a',
              message: `Tile request succeeded! Loaded: ${tileUrl.slice(0, 85)}...`
            }];
          });
        });

        layerA.on('tileerror', (e: L.TileEvent) => {
          setTileStatsA(prev => ({ ...prev, loaded: prev.loaded + 1, errors: prev.errors + 1 }));
          const tileUrl = e.tile.src;
          setLogs(prev => [...prev.slice(-99), {
            id: 'la-err-' + Date.now() + Math.random(),
            timestamp: new Date().toLocaleTimeString(),
            type: 'error',
            source: 'map-a',
            message: `Tile request failed: ${tileUrl}. (Hint: CORS configuration issue or server coordinates out of boundaries)`
          }]);
        });

        layerA.on('load', () => {
          setLayerALoading(false);
          setLogs(prev => [...prev.slice(-99), {
            id: 'la-load-complete-' + Date.now(),
            timestamp: new Date().toLocaleTimeString(),
            type: 'success',
            source: 'map-a',
            message: `Layer A complete! Finished loading all tiles for this viewpoint.`
          }]);
        });

        layerRefA.current = layerA.addTo(mapA);
      }

      if (showLayerB) {
        setLogs(prev => [...prev.slice(-99), {
          id: 'lb-init-' + Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          type: 'info',
          source: 'map-b',
          message: `Attempting to initialize Layer B: ${rightUrl.slice(0, 60)}...`
        }]);

        const layerB = L.tileLayer(rightUrl, {
          maxZoom: 22,
          tileSize: getTileSize(rightUrl),
          zoomOffset: getTileSize(rightUrl) === 512 ? -1 : 0,
          zIndex: 10
        });

        layerB.on('loading', () => {
          setLayerBLoading(true);
          setTileStatsB({ total: 0, loaded: 0, errors: 0 });
          setLogs(prev => [...prev.slice(-99), {
            id: 'lb-loading-' + Date.now(),
            timestamp: new Date().toLocaleTimeString(),
            type: 'info',
            source: 'map-b',
            message: `Layer B started requesting tiles from server...`
          }]);
        });

        layerB.on('tileloadstart', () => {
          setTileStatsB(prev => ({ ...prev, total: prev.total + 1 }));
        });

        layerB.on('tileload', (e: L.TileEvent) => {
          setTileStatsB(prev => ({ ...prev, loaded: prev.loaded + 1 }));
          const tileUrl = e.tile.src;
          setLogs(prev => {
            return [...prev.slice(-99), {
              id: 'lb-tile-' + Date.now() + Math.random(),
              timestamp: new Date().toLocaleTimeString(),
              type: 'success',
              source: 'map-b',
              message: `Tile request succeeded! Loaded: ${tileUrl.slice(0, 85)}...`
            }];
          });
        });

        layerB.on('tileerror', (e: L.TileEvent) => {
          setTileStatsB(prev => ({ ...prev, loaded: prev.loaded + 1, errors: prev.errors + 1 }));
          const tileUrl = e.tile.src;
          setLogs(prev => [...prev.slice(-99), {
            id: 'lb-err-' + Date.now() + Math.random(),
            timestamp: new Date().toLocaleTimeString(),
            type: 'error',
            source: 'map-b',
            message: `Tile request failed: ${tileUrl}. (Suggestions: 1. Verify remote TiTiler host is responsive. 2. Verify custom image url is accessible and can be parsed by TiTiler. 3. Check for CORS restriction block details inside browser DevTools Console)`
          }]);
        });

        layerB.on('load', () => {
          setLayerBLoading(false);
          setLogs(prev => [...prev.slice(-99), {
            id: 'lb-load-complete-' + Date.now(),
            timestamp: new Date().toLocaleTimeString(),
            type: 'success',
            source: 'map-b',
            message: `Layer B complete! Finished loading all tiles for this viewpoint.`
          }]);
        });

        layerRefB.current = layerB.addTo(mapB);
      }
    } catch (err) {
      console.error("Leaflet layer mount error: ", err);
      setLogs(prev => [...prev.slice(-99), {
        id: 'layer-mount-err-' + Date.now(),
        timestamp: new Date().toLocaleTimeString(),
        type: 'error',
        source: 'system',
        message: `Failing to initialize layer modules on Leaflet maps: ${(err as Error).message}`
      }]);
    }

  }, [leftUrl, rightUrl, preset.id, showLayerA, showLayerB, mapsInitialized]);

  // Handle underlying basemap layers updates (OSM / Terrain / Off)
  useEffect(() => {
    const mapA = mapRefA.current;
    const mapB = mapRefB.current;
    if (!mapsInitialized || !mapA || !mapB) return;

    // Remove old basemaps first
    if (basemapRefA.current) {
      mapA.removeLayer(basemapRefA.current);
      basemapRefA.current = null;
    }
    if (basemapRefB.current) {
      mapB.removeLayer(basemapRefB.current);
      basemapRefB.current = null;
    }

    if (basemapType === 'none') return;

    // Setup standard OpenStreetMap or OpenTopoMap tile configurations
    const url = basemapType === 'osm'
      ? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
      : 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png';

    const attribution = basemapType === 'osm'
      ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      : '&copy; <a href="https://opentopomap.org font-normal">OpenTopoMap elevation</a> contributors';

    try {
      basemapRefA.current = L.tileLayer(url, {
        maxZoom: 20,
        zIndex: 1, // Stay beneath primary overlays
        attribution: attribution
      }).addTo(mapA);

      basemapRefB.current = L.tileLayer(url, {
        maxZoom: 20,
        zIndex: 1, // Stay beneath primary overlays
        attribution: attribution
      }).addTo(mapB);
    } catch (err) {
      console.error("Leaflet basemap mount error: ", err);
    }
  }, [basemapType, preset.id, mapsInitialized]);

  // Handle Bounding Boxes rendering
  useEffect(() => {
    const mapA = mapRefA.current;
    const mapB = mapRefB.current;

    if (!mapsInitialized || !mapA || !mapB) return;

    // Remove existing Rects on both maps
    if (boundsRectA.current) {
      mapA.removeLayer(boundsRectA.current);
      boundsRectA.current = null;
    }
    if (boundsRectB.current) {
      mapB.removeLayer(boundsRectB.current);
      boundsRectB.current = null;
    }
    if (boundsRectA2.current) {
      mapB.removeLayer(boundsRectA2.current);
      boundsRectA2.current = null;
    }
    if (boundsRectB2.current) {
      mapA.removeLayer(boundsRectB2.current);
      boundsRectB2.current = null;
    }

    if (!showBounds) return;

    // Parse layer A boundary (Blue)
    try {
      const leftParts = customBoundsLeft.split(',').map(Number);
      if (leftParts.length === 4 && !leftParts.some(isNaN)) {
        // [minLng, minLat, maxLng, maxLat] -> [[minLat, minLng], [maxLat, maxLng]]
        const bounds: L.LatLngBoundsExpression = [[leftParts[1], leftParts[0]], [leftParts[3], leftParts[2]]];
        
        // Draw blue boundary representing Layer A on Map A
        boundsRectA.current = L.rectangle(bounds, {
          color: '#3b82f6', // Match Layer A text (Blue-400)
          weight: 2.5,
          fillColor: '#3b82f6',
          fillOpacity: 0.08,
          dashArray: '5, 5'
        }).addTo(mapA);

        // Also draw Layer A boundary on Map B so it's visible on both sides of the slider swipe line
        boundsRectA2.current = L.rectangle(bounds, {
          color: '#3b82f6',
          weight: 2.5,
          fillColor: '#3b82f6',
          fillOpacity: 0.08,
          dashArray: '5, 5'
        }).addTo(mapB);
      }
    } catch (e) {
      console.warn("Invalid left bounds format:", e);
    }

    // Parse layer B boundary (Pink)
    try {
      const rightParts = customBoundsRight.split(',').map(Number);
      if (rightParts.length === 4 && !rightParts.some(isNaN)) {
        const bounds: L.LatLngBoundsExpression = [[rightParts[1], rightParts[0]], [rightParts[3], rightParts[2]]];
        
        // Draw pink boundary representing Layer B on Map B
        boundsRectB.current = L.rectangle(bounds, {
          color: '#ec4899', // Match Layer B text (Pink-400)
          weight: 2.5,
          fillColor: '#ec4899',
          fillOpacity: 0.08,
          dashArray: '5, 5'
        }).addTo(mapB);

        // Also draw Layer B boundary on Map A so it's visible on both sides of the slider swipe line
        boundsRectB2.current = L.rectangle(bounds, {
          color: '#ec4899',
          weight: 2.5,
          fillColor: '#ec4899',
          fillOpacity: 0.08,
          dashArray: '5, 5'
        }).addTo(mapA);
      }
    } catch (e) {
      console.warn("Invalid right bounds format:", e);
    }
  }, [leftUrl, rightUrl, showBounds, customBoundsLeft, customBoundsRight, preset.id, mapsInitialized]);

  // Zoom to Bounds fits viewport
  const handleZoomToBounds = (side: 'left' | 'right') => {
    const map = mapRefA.current; // either fits, they are synced
    if (!map) return;

    const boundsStr = side === 'left' ? customBoundsLeft : customBoundsRight;
    try {
      const parts = boundsStr.split(',').map(Number);
      if (parts.length === 4 && !parts.some(isNaN)) {
        const bounds: L.LatLngBoundsExpression = [[parts[1], parts[0]], [parts[3], parts[2]]];
        map.fitBounds(bounds);
        setBoundsMessage(`Successfully zoomed to ${side} tile bounding box.`);
        setTimeout(() => setBoundsMessage(''), 3000);
      } else {
        setBoundsMessage('Invalid bounding box layout. Provide: minLon, minLat, maxLon, maxLat');
      }
    } catch (e) {
      setBoundsMessage('Error processing coordinates.');
    }
  };

  // Slider dragging operations
  const handleSliderMove = (clientX: number) => {
    if (!sliderContainerRef.current) return;
    const rect = sliderContainerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  };

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
    // Prevent default touch behavior on the slider axis drag only to stop scrolling
    if (e.cancelable) {
      e.stopPropagation();
    }
    setIsDragging(true);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      handleSliderMove(e.clientX);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;
      if (e.touches && e.touches[0]) {
        handleSliderMove(e.touches[0].clientX);
      }
    };

    const handleDragEnd = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleDragEnd);
      window.addEventListener('touchmove', handleTouchMove, { passive: true });
      window.addEventListener('touchend', handleDragEnd);
      window.addEventListener('touchcancel', handleDragEnd);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleDragEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleDragEnd);
      window.removeEventListener('touchcancel', handleDragEnd);
    };
  }, [isDragging]);

  // Preset quick set
  const applyCustomTileUrls = (e: React.FormEvent) => {
    e.preventDefault();
    onCustomUrlsChange(leftTileInput, rightTileInput);
    setBoundsMessage('Tile layers updated successfully.');

    setLogs(prev => [...prev.slice(-99), {
      id: 'custom-submit-' + Date.now(),
      timestamp: new Date().toLocaleTimeString(),
      type: 'info',
      source: 'system',
      message: `Form submitted manually: Reapplying tile layers with updated URLs.`
    }]);

    // Auto-focus the map on the input bounds
    try {
      const leftParts = customBoundsLeft.split(',').map(Number);
      const rightParts = customBoundsRight.split(',').map(Number);
      
      // Build validation log entries
      if (customBoundsLeft) {
        const parts = customBoundsLeft.split(',').map(s => s.trim());
        if (parts.length !== 4) {
          setLogs(prev => [...prev.slice(-99), {
            id: 'val-l-len-' + Date.now(),
            timestamp: new Date().toLocaleTimeString(),
            type: 'warn',
            source: 'system',
            message: `Left/Top bounds warning: expected 4 parameters, got ${parts.length}`
          }]);
        } else if (parts.some(p => isNaN(Number(p)))) {
          setLogs(prev => [...prev.slice(-99), {
            id: 'val-l-nan-' + Date.now(),
            timestamp: new Date().toLocaleTimeString(),
            type: 'warn',
            source: 'system',
            message: "Left/Top bounds warning: Bounding coordinate contains non-numeric strings."
          }]);
        }
      }

      if (customBoundsRight) {
        const parts = customBoundsRight.split(',').map(s => s.trim());
        if (parts.length !== 4) {
          setLogs(prev => [...prev.slice(-99), {
            id: 'val-r-len-' + Date.now(),
            timestamp: new Date().toLocaleTimeString(),
            type: 'warn',
            source: 'system',
            message: `Right/Bottom bounds warning: expected 4 parameters, got ${parts.length}`
          }]);
        } else if (parts.some(p => isNaN(Number(p)))) {
          setLogs(prev => [...prev.slice(-99), {
            id: 'val-r-nan-' + Date.now(),
            timestamp: new Date().toLocaleTimeString(),
            type: 'warn',
            source: 'system',
            message: "Right/Bottom bounds warning: Bounding coordinate contains non-numeric strings."
          }]);
        }
      }

      if (leftParts.length === 4 && !leftParts.some(isNaN) && rightParts.length === 4 && !rightParts.some(isNaN)) {
        const boundsA = L.latLngBounds([[leftParts[1], leftParts[0]], [leftParts[3], leftParts[2]]]);
        const boundsB = L.latLngBounds([[rightParts[1], rightParts[0]], [rightParts[3], rightParts[2]]]);
        const combined = boundsA.extend(boundsB);
        if (mapRefA.current) {
          mapRefA.current.fitBounds(combined);
        }
      } else if (leftParts.length === 4 && !leftParts.some(isNaN)) {
        const bounds: L.LatLngBoundsExpression = [[leftParts[1], leftParts[0]], [leftParts[3], leftParts[2]]];
        if (mapRefA.current) {
          mapRefA.current.fitBounds(bounds);
        }
      } else if (rightParts.length === 4 && !rightParts.some(isNaN)) {
        const bounds: L.LatLngBoundsExpression = [[rightParts[1], rightParts[0]], [rightParts[3], rightParts[2]]];
        if (mapRefA.current) {
          mapRefA.current.fitBounds(bounds);
        }
      }
    } catch (err) {
      console.warn("Could not automatically focus on custom bounds:", err);
    }

    setTimeout(() => setBoundsMessage(''), 3000);
  };

  const getSampleTileUrl = (urlTemplate: string) => {
    return urlTemplate
      .replace('{z}', '10')
      .replace('{x}', '941')
      .replace('{y}', '618');
  };

  return (
    <div className="flex flex-col gap-6" id="map-slider-module">
      {/* Tool Selector Bar */}
      <div className="flex flex-wrap justify-between items-center gap-4 bg-slate-900/50 p-3 rounded-xl border border-slate-800" id="map-tool-bar">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-400 mr-2">Comparison Tool:</span>
          
          <button
            id="map-tool-slider"
            onClick={() => {
              setTool('slider');
              // Trigger simple maps size recache
              setTimeout(() => {
                if (mapRefA.current) mapRefA.current.invalidateSize();
                if (mapRefB.current) mapRefB.current.invalidateSize();
              }, 100);
            }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              tool === 'slider' 
                ? 'bg-blue-600 text-white shadow' 
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Swipe Slider
          </button>

          <button
            id="map-tool-opacity"
            onClick={() => {
              setTool('opacity');
              setTimeout(() => {
                if (mapRefA.current) mapRefA.current.invalidateSize();
                if (mapRefB.current) mapRefB.current.invalidateSize();
              }, 100);
            }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              tool === 'opacity' 
                ? 'bg-blue-600 text-white shadow' 
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" />
            Opacity Blend
          </button>

          <button
            id="map-tool-difference"
            onClick={() => {
              setTool('difference');
              setTimeout(() => {
                if (mapRefA.current) mapRefA.current.invalidateSize();
                if (mapRefB.current) mapRefB.current.invalidateSize();
              }, 100);
            }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              tool === 'difference' 
                ? 'bg-blue-600 text-white shadow' 
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Maximize2 className="h-4 w-4" />
            Difference Blend
          </button>

          <button
            id="map-tool-side-by-side"
            onClick={() => {
              setTool('side-by-side');
              setTimeout(() => {
                if (mapRefA.current) mapRefA.current.invalidateSize();
                if (mapRefB.current) mapRefB.current.invalidateSize();
              }, 150);
            }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              tool === 'side-by-side' 
                ? 'bg-blue-600 text-white shadow' 
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Columns className="h-4 w-4" />
            Side-by-Side Sync
          </button>
        </div>

        {/* Global Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {tool === 'opacity' && (
            <div className="flex items-center gap-2 border-r border-slate-800 pr-3 mr-1">
              <span className="text-xs text-slate-400">Opacity:</span>
              <input 
                id="map-opacity-range"
                type="range" 
                min="0" 
                max="100" 
                value={opacity} 
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-20 accent-blue-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-xs text-white font-mono min-w-8">{opacity}%</span>
            </div>
          )}

          <button
            onClick={() => setShowBounds(!showBounds)}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
              showBounds 
                ? 'bg-blue-950/50 border-blue-800 text-blue-400' 
                : 'bg-slate-900 border-slate-850 text-slate-400 hover:text-white'
            }`}
            title="Toggle Bounding Box Visualization"
          >
            <Eye className="h-3.5 w-3.5" />
            {showBounds ? 'Hide Bounds' : 'Show Bounds'}
          </button>

          {/* Top Layer Toggle */}
          <button
            onClick={() => setShowLayerA(!showLayerA)}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
              showLayerA 
                ? 'bg-blue-950/50 border-blue-800 text-blue-400' 
                : 'bg-slate-900 border-slate-850 text-slate-500 line-through'
            }`}
            title="Toggle Top Layer A Overlay"
          >
            <span className={`w-2 h-2 rounded-full ${showLayerA ? 'bg-blue-400 animate-pulse' : 'bg-slate-600'}`}></span>
            Layer A {showLayerA ? 'On' : 'Off'}
          </button>

          {/* Bottom Layer Toggle */}
          <button
            onClick={() => setShowLayerB(!showLayerB)}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
              showLayerB 
                ? 'bg-pink-950/50 border-pink-800 text-pink-400' 
                : 'bg-slate-900 border-slate-850 text-slate-500 line-through'
            }`}
            title="Toggle Bottom Layer B Overlay"
          >
            <span className={`w-2 h-2 rounded-full ${showLayerB ? 'bg-pink-400 animate-pulse' : 'bg-slate-600'}`}></span>
            Layer B {showLayerB ? 'On' : 'Off'}
          </button>

          <button
            onClick={() => setShowCrosshair(!showCrosshair)}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
              showCrosshair 
                ? 'bg-sky-950/50 border-sky-800 text-sky-400' 
                : 'bg-slate-900 border-slate-850 text-slate-400 hover:text-white'
            }`}
            title="Toggle Center Crosshair"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Crosshair
          </button>

          <button
            onClick={() => setShowDebugConsole(!showDebugConsole)}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
              showDebugConsole 
                ? 'bg-amber-950/40 border-amber-850 text-amber-450 hover:bg-amber-900/10' 
                : 'bg-slate-900 border-slate-850 text-slate-400 hover:text-white'
            }`}
            title="Toggle Real-Time On-Screen Debug Console"
          >
            <Bug className="h-3.5 w-3.5" />
            Debug Console
          </button>

          {/* Reference Basemap Background Controls */}
          <div className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-2.5 py-1" id="basemap-layer-select-container">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Reference Basemap:</span>
            <select
              id="basemap-select-menu"
              value={basemapType}
              onChange={(e) => setBasemapType(e.target.value as 'osm' | 'topo' | 'none')}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded px-1.5 py-0.5 focus:outline-none focus:border-blue-500 font-semibold cursor-pointer"
            >
              <option value="osm">OSM Roads & POIs</option>
              <option value="topo">OpenTopo Terrain</option>
              <option value="none">Basemap Off</option>
            </select>
          </div>

          <div className="flex items-center bg-slate-800 text-white rounded-lg p-0.5" id="nav-controls">
            <button 
              onClick={() => {
                if (mapRefA.current) mapRefA.current.zoomIn();
              }}
              className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-white"
              title="Zoom In"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button 
              onClick={() => {
                if (mapRefA.current) mapRefA.current.zoomOut();
              }}
              className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-white"
              title="Zoom Out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Map Canvas Area */}
      <div 
        ref={sliderContainerRef}
        id="maps-canvas-parent"
        className="relative w-full aspect-[16/10] max-h-[600px] overflow-hidden bg-slate-950 rounded-2xl border border-slate-800 shadow-xl"
      >
        {/* Sync Center Indicator / Crosshair */}
        {showCrosshair && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none z-40 flex items-center justify-center">
            <div className="w-6 h-6 border border-dashed border-white/60 rounded-full flex items-center justify-center">
              <div className="w-1 h-1 bg-red-500 rounded-full"></div>
            </div>
          </div>
        )}

        {/* Central Streaming Progress Status HUD */}
        {(layerALoading || layerBLoading) && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-950/95 border border-blue-500/40 text-white px-3 py-2 rounded-xl backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.5)] z-40 pointer-events-none flex items-center gap-3 animate-pulse max-w-sm">
            <RefreshCw className="h-4 w-4 text-blue-400 animate-spin flex-shrink-0" />
            <div className="flex flex-col">
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Streaming Remote COG Tiles</div>
              <div className="text-xs font-semibold flex items-center gap-2 mt-0.5 whitespace-nowrap">
                {layerALoading ? (
                  <span className="text-blue-400">
                    Layer A: <span className="font-mono">{tileStatsA.loaded}/{tileStatsA.total || 8}</span>
                  </span>
                ) : (
                  <span className="text-slate-500">Layer A: Ready</span>
                )}
                <span className="text-slate-600">|</span>
                {layerBLoading ? (
                  <span className="text-pink-400">
                    Layer B: <span className="font-mono">{tileStatsB.loaded}/{tileStatsB.total || 8}</span>
                  </span>
                ) : (
                  <span className="text-slate-500">Layer B: Ready</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Maps are permanently mounted in this persistent layout, changing classes based on tool mode */}
        <div 
          className={`w-full h-full ${
            tool === 'side-by-side' ? 'flex divide-x divide-slate-800' : 'relative'
          }`}
          id="maps-combined-stage"
        >
          {/* Map wrapper A */}
          <div 
            id="map-a-container" 
            className={`h-full relative overflow-hidden transition-[width] duration-300 ease-in-out ${
              tool === 'side-by-side' 
                ? 'w-1/2' 
                : 'absolute inset-0 w-full z-10'
            }`}
          >
            <div key={`map-a-core-${preset.id}`} id="map-a" className="w-full h-full cursor-grab active:cursor-grabbing" />
            <div className="absolute top-4 left-4 bg-slate-950/85 backdrop-blur px-2.5 py-1.5 rounded-lg border border-slate-800 text-white z-20 pointer-events-none flex flex-col gap-1 items-start shadow-md max-w-xs sm:max-w-md">
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold tracking-wider uppercase mr-2 ${showLayerA ? 'text-blue-400 animate-pulse' : 'text-slate-500'}`}>●</span>
                <span className="text-[10px] font-semibold text-blue-400 tracking-wider uppercase mr-2">
                  {tool === 'side-by-side' ? 'Left Tile Source' : 'Top Source (Layer A)'}:
                </span>
                <span className={`text-xs font-semibold ${showLayerA ? '' : 'text-slate-500 line-through'}`}>{preset.leftName}</span>
                {!showLayerA && (
                  <span className="bg-red-950 border border-red-900/30 text-red-400 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ml-1">
                    HIDDEN
                  </span>
                )}
              </div>
              
              {showLayerA && (
                <div className="w-full mt-1 border-t border-slate-850/60 pt-1 flex flex-col gap-1">
                  <div className="flex justify-between items-center text-[9px] font-semibold font-mono text-slate-400 gap-4">
                    <span>{layerALoading ? '⏳ Loading Tiles...' : '✅ Fully Loaded'}</span>
                    <span>{tileStatsA.loaded}/{tileStatsA.total || 8} tiles</span>
                  </div>
                  <div className="h-[3px] bg-slate-900 rounded-full overflow-hidden w-full relative">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${
                        tileStatsA.errors > 0 ? 'bg-amber-500' : 'bg-blue-400'
                      }`}
                      style={{ 
                        width: `${tileStatsA.total > 0 ? Math.min(100, (tileStatsA.loaded / tileStatsA.total) * 100) : (layerALoading ? 30 : 100)}%` 
                      }}
                    />
                  </div>
                  {tileStatsA.errors > 0 && (
                    <span className="text-[8px] font-mono text-amber-500 leading-none">
                      ⚠ {tileStatsA.errors} tile errors (Check CORS)
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Map wrapper B */}
          <div 
            id="map-b-container" 
            className={`h-full relative overflow-hidden transition-[width] duration-300 ease-in-out ${
              tool === 'side-by-side' 
                ? 'w-1/2' 
                : `absolute inset-0 w-full z-20 ${tool === 'difference' ? 'mix-blend-difference' : ''}`
            }`}
            style={{ 
              clipPath: tool === 'slider' ? `inset(0 0 0 ${sliderPosition}%)` : undefined,
              opacity: tool === 'opacity' ? opacity / 100 : undefined
            }}
          >
            <div key={`map-b-core-${preset.id}`} id="map-b" className="w-full h-full cursor-grab active:cursor-grabbing" />
            <div className="absolute top-4 right-4 bg-slate-950/85 backdrop-blur px-2.5 py-1.5 rounded-lg border border-slate-800 text-white z-20 pointer-events-none text-right flex flex-col gap-1 items-end shadow-md max-w-xs sm:max-w-md">
              <div className="flex items-center gap-2">
                {!showLayerB && (
                  <span className="bg-red-950 border border-red-900/30 text-red-400 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider mr-1">
                    HIDDEN
                  </span>
                )}
                <span className={`text-xs font-semibold ${showLayerB ? '' : 'text-slate-500 line-through'}`}>{preset.rightName}</span>
                <span className="text-[10px] font-semibold text-pink-400 tracking-wider uppercase ml-2">
                  {tool === 'side-by-side' ? 'Right Tile Source' : 'Bottom Source (Layer B)'}:
                </span>
                <span className={`text-[10px] font-bold tracking-wider uppercase ml-2 ${showLayerB ? 'text-pink-400 animate-pulse' : 'text-slate-500'}`}>●</span>
              </div>

              {showLayerB && (
                <div className="w-full mt-1 border-t border-slate-850/60 pt-1 flex flex-col gap-1 items-stretch">
                  <div className="flex justify-between items-center text-[9px] font-semibold font-mono text-slate-400 gap-4">
                    <span>{layerBLoading ? '⏳ Loading Tiles...' : '✅ Fully Loaded'}</span>
                    <span>{tileStatsB.loaded}/{tileStatsB.total || 8} tiles</span>
                  </div>
                  <div className="h-[3px] bg-slate-900 rounded-full overflow-hidden w-full relative">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${
                        tileStatsB.errors > 0 ? 'bg-amber-500' : 'bg-pink-400'
                      }`}
                      style={{ 
                        width: `${tileStatsB.total > 0 ? Math.min(100, (tileStatsB.loaded / tileStatsB.total) * 100) : (layerBLoading ? 30 : 100)}%` 
                      }}
                    />
                  </div>
                  {tileStatsB.errors > 0 && (
                    <span className="text-[8px] font-mono text-amber-500 leading-none text-left w-full">
                      ⚠ {tileStatsB.errors} tile errors (Check CORS)
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Swipe Slider Control line - rendered ONLY in slider tool mode */}
        {tool === 'slider' && (
          <div 
            id="maps-slider-axis"
            className="absolute top-0 bottom-0 w-[3px] bg-white cursor-ew-resize flex items-center justify-center z-30 select-none group"
            style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
            onMouseDown={handleDragStart}
            onTouchStart={handleDragStart}
          >
            <div className="w-10 h-10 rounded-full bg-slate-950 text-white shadow-[0_0_20px_rgba(0,0,0,0.8)] border border-slate-700 flex items-center justify-center font-bold text-sm tracking-tighter select-none group-hover:scale-110 group-hover:bg-blue-600 transition duration-150 pointer-events-none">
              ↔
            </div>
          </div>
        )}
      </div>

      {/* Coordinates Display & GIS Info Readout */}
      <div className="bg-slate-900/40 border border-slate-800/80 p-4 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 items-center" id="high-precision-gis-coordinate-panel">
        
        {/* Map Center Coordinate display */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-950/60 rounded-xl border border-blue-900/40 flex items-center justify-center">
            <Globe className="h-5 w-5 text-blue-400" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider font-mono">Map Center Coordinate</div>
            <div className="font-mono text-[11px] text-slate-100 mt-1 flex flex-col gap-0.5">
              <span>LAT: <span className="text-blue-300 font-semibold">{mapCenter.lat}</span></span>
              <span>LNG: <span className="text-blue-300 font-semibold">{mapCenter.lng}</span></span>
            </div>
          </div>
        </div>

        {/* Cursor tracking Coordinate display */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-pink-950/60 rounded-xl border border-pink-900/40 flex items-center justify-center">
            <Crosshair className="h-5 w-5 text-pink-400 animate-spin" style={{ animationDuration: '6s' }} />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider font-mono">Hover Cursor position</div>
            <div className="font-mono text-[11px] text-slate-100 mt-1">
              {cursorCoords ? (
                <div className="flex flex-col gap-0.5">
                  <span>LAT: <span className="text-pink-300 font-semibold">{cursorCoords.lat}</span></span>
                  <span>LNG: <span className="text-pink-300 font-semibold">{cursorCoords.lng}</span></span>
                </div>
              ) : (
                <span className="text-slate-500 italic text-xs">Hover map to stream coordinates</span>
              )}
            </div>
          </div>
        </div>

        {/* Current Zoom Level and reference status */}
        <div className="flex justify-between items-center bg-slate-950/65 p-3 rounded-xl border border-slate-800 text-slate-200" id="zoom-scale-panel">
          <div className="space-y-0.5">
            <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider font-mono">Interactive Zoom Scale</div>
            <div className="text-xs font-semibold text-slate-300">
              Zoom <span className="text-indigo-400 font-mono text-xs font-bold">{mapZoom}</span> / 22
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const textToCopy = `${mapCenter.lat}, ${mapCenter.lng}`;
              navigator.clipboard.writeText(textToCopy);
              setBoundsMessage('Center coordinates copied!');
              setTimeout(() => setBoundsMessage(''), 2000);
            }}
            className="p-1.5 px-3 bg-slate-900 hover:bg-slate-850 hover:text-white text-slate-300 rounded-lg text-[10px] font-bold tracking-wide transition border border-slate-800 active:scale-95"
          >
            Copy Lat, Lng
          </button>
        </div>

      </div>

      {/* Real-time Diagnostics Terminal */}
      {showDebugConsole && (
        <div id="realtime-diagnostic-console" className="bg-slate-900 border border-slate-800/80 rounded-xl relative overflow-hidden transition-all duration-300 shadow-lg">
          <div className="flex flex-wrap justify-between items-center gap-3 bg-amber-950/10 px-4 py-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse"></div>
              <Terminal className="h-4 w-4 text-amber-500 animate-bounce" />
              <h3 className="text-xs font-bold text-slate-100 uppercase tracking-widest">
                🔬 On-Screen Layer & Tile Diagnostic Console
              </h3>
              <span className="text-[10px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded font-mono font-bold">
                {logs.length} entries
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 font-sans">
              {/* Filter controls */}
              <div className="flex items-center bg-slate-950/80 border border-slate-800 rounded-lg p-0.5 text-[11px] font-semibold text-slate-400">
                <button
                  type="button"
                  onClick={() => setLogFilter('all')}
                  className={`px-2.5 py-1 rounded transition ${logFilter === 'all' ? 'bg-amber-950/40 text-amber-400 font-bold' : 'hover:text-slate-200'}`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setLogFilter('system')}
                  className={`px-2.5 py-1 rounded transition ${logFilter === 'system' ? 'bg-slate-800 text-slate-200 font-bold' : 'hover:text-slate-200'}`}
                >
                  System
                </button>
                <button
                  type="button"
                  onClick={() => setLogFilter('map-a')}
                  className={`px-2.5 py-1 rounded transition ${logFilter === 'map-a' ? 'bg-blue-950/40 text-blue-400 font-bold' : 'hover:text-slate-200'}`}
                >
                  Layer A
                </button>
                <button
                  type="button"
                  onClick={() => setLogFilter('map-b')}
                  className={`px-2.5 py-1 rounded transition ${logFilter === 'map-b' ? 'bg-pink-950/40 text-pink-400 font-bold' : 'hover:text-slate-200'}`}
                >
                  Layer B
                </button>
              </div>

              {/* Text Search input */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-500" />
                <input
                  type="text"
                  placeholder="Filter logs..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-[11px] text-slate-300 rounded px-2.5 py-1 pl-8 w-36 focus:outline-none focus:border-amber-500 font-mono"
                />
                {logSearch && (
                  <button
                    type="button"
                    onClick={() => setLogSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* Action utilities */}
              <button
                type="button"
                onClick={async () => {
                  setLogs(prev => [...prev.slice(-99), {
                    id: 'diag-b-start-' + Date.now(),
                    timestamp: new Date().toLocaleTimeString(),
                    type: 'info',
                    source: 'system',
                    message: "Initiating live tile fetch diagnostics for Layer B..."
                  }]);

                  const testUrl = getSampleTileUrl(rightUrl);
                  try {
                    setLogs(prev => [...prev.slice(-99), {
                      id: 'diag-b-test-' + Date.now(),
                      timestamp: new Date().toLocaleTimeString(),
                      type: 'info',
                      source: 'map-b',
                      message: `Sending HTTP GET request (mode: cors) to: ${testUrl}`
                    }]);

                    const response = await fetch(testUrl, { method: 'GET', mode: 'cors' });
                    if (response.ok) {
                      setLogs(prev => [...prev.slice(-99), {
                        id: 'diag-b-ok-' + Date.now(),
                        timestamp: new Date().toLocaleTimeString(),
                        type: 'success',
                        source: 'map-b',
                        message: `SUCCESS! Remote URL is readable. HTTP ${response.status} (${response.statusText}). Content-Type: ${response.headers.get('content-type')}`
                      }]);
                    } else {
                      setLogs(prev => [...prev.slice(-99), {
                        id: 'diag-b-fail-' + Date.now(),
                        timestamp: new Date().toLocaleTimeString(),
                        type: 'error',
                        source: 'map-b',
                        message: `FAILURE! Remote server responded with error code: ${response.status} (${response.statusText}). Verify coordinate parameter format.`
                      }]);
                    }
                  } catch (err) {
                    console.warn("Tile request diagnostics error:", err);
                    setLogs(prev => [...prev.slice(-99), {
                      id: 'diag-b-err-' + Date.now(),
                      timestamp: new Date().toLocaleTimeString(),
                      type: 'error',
                      source: 'map-b',
                      message: `FAILURE! Request failed completely. This is almost certainly a CORS (Cross-Origin Resource Sharing) block. The image server must contain "Access-Control-Allow-Origin: *" header parameters.`
                    }]);
                  }
                }}
                className="p-1 px-2.5 bg-gradient-to-r from-red-650 to-pink-650 hover:from-red-600 hover:to-pink-600 border border-pink-700 text-white rounded text-[10px] font-extrabold shadow flex items-center gap-1 active:scale-95 transition"
                title="Test Layer B URL via CORS-enabled fetch"
              >
                Test Layer B Connection
              </button>

              <button
                type="button"
                onClick={() => {
                  const markdownText = logs.map(l => `[${l.timestamp}] [${l.type.toUpperCase()}] [${l.source.toUpperCase()}] ${l.message}`).join('\n');
                  navigator.clipboard.writeText(markdownText);
                  setBoundsMessage('Diagnostic logs copied!');
                  setTimeout(() => setBoundsMessage(''), 2000);
                }}
                className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition"
                title="Copy details to clipboard"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setLogs([])}
                className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition"
                title="Reset diagnostic console logs"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowDebugConsole(false)}
                className="p-1 text-slate-500 hover:text-white hover:bg-slate-800 rounded transition"
                title="Close log console"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Logs Output list */}
          <div className="p-4 space-y-1 font-mono text-[11px] overflow-y-auto max-h-56 bg-slate-950 flex flex-col divide-y divide-slate-900/30 font-semibold" style={{ minHeight: '110px' }}>
            {[...logs]
              .filter(l => logFilter === 'all' || l.source === logFilter)
              .filter(l => !logSearch || l.message.toLowerCase().includes(logSearch.toLowerCase()))
              .reverse() // show latest logs at top
              .map((l) => (
                <div key={l.id} className="py-1 cursor-text select-text flex items-start gap-2.5 hover:bg-slate-900/40 leading-relaxed font-semibold transition" style={{ direction: 'ltr' }}>
                  {/* Timestamp */}
                  <span className="text-[10px] text-slate-500 select-none flex-shrink-0 mt-0.5">{l.timestamp}</span>
                  
                  {/* Type marker */}
                  <span className={`text-[10px] uppercase tracking-wider font-extrabold flex-shrink-0 select-none mt-0.5 ${
                    l.type === 'error' ? 'text-rose-500' :
                    l.type === 'warn' ? 'text-amber-500' :
                    l.type === 'success' ? 'text-emerald-500' :
                    'text-blue-400'
                  }`}>
                    {l.type === 'error' ? '[ERR]' :
                     l.type === 'warn' ? '[WARN]' :
                     l.type === 'success' ? '[SUCCESS]' :
                     '[INFO]'}
                  </span>

                  {/* Source */}
                  <span className={`text-[9px] uppercase font-bold tracking-tight rounded px-1 select-none flex-shrink-0 mt-0.5 ${
                    l.source === 'map-a' ? 'bg-blue-950 text-blue-400 border border-blue-900/30' :
                    l.source === 'map-b' ? 'bg-pink-950 text-pink-400 border border-pink-900/30' :
                    l.source === 'preset' ? 'bg-purple-950 text-purple-400 border border-purple-900/30' :
                    'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}>
                    {l.source === 'map-a' ? 'Layer A' :
                     l.source === 'map-b' ? 'Layer B' :
                     l.source === 'preset' ? 'Preset' :
                     'System'}
                  </span>

                  {/* Message body */}
                  <span className={`break-all select-text font-medium flex-grow ${
                    l.type === 'error' ? 'text-rose-200' :
                    l.type === 'warn' ? 'text-amber-200' :
                    l.type === 'success' ? 'text-emerald-100' :
                    'text-slate-300'
                  }`}>
                    {l.message}
                  </span>
                </div>
              ))}

            {logs.filter(l => logFilter === 'all' || l.source === logFilter).filter(l => !logSearch || l.message.toLowerCase().includes(logSearch.toLowerCase())).length === 0 && (
              <div className="text-center py-6 text-slate-600 font-semibold italic">
                No diagnostic entries match your current filters.
              </div>
            )}
          </div>

          <div className="bg-slate-900/80 px-4 py-2 border-t border-slate-950 text-[10px] text-slate-400 flex justify-between items-center select-none font-sans">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="inline-block h-1.5 w-1.5 bg-amber-500 rounded-full animate-bounce"></span>
              Real-time Leaflet proxy logging transactions. Try moving or zooming to trigger tile transactions!
            </span>
            <span className="text-slate-500 text-[10px] font-mono select-none">
              Toggle on/off using the "Debug Console" button in the toolbar
            </span>
          </div>
        </div>
      )}

      {/* Manual Coordinates & Custom Tile Setup panel */}
      <div className="bg-slate-900/30 p-6 rounded-2xl border border-slate-800" id="maps-interactive-deck">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6 border-b border-slate-800/60 pb-4">
          <div>
            <h3 className="text-md font-semibold text-white flex items-center gap-2">
              <Globe className="h-4 w-4 text-blue-500" />
              Configure Remote WebMercator tile sources
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Supports standard map tiles using the <code className="text-blue-400 text-[11px] font-mono bg-slate-950/60 px-1 rounded">{"{z}/{x}/{y}"}</code> system coordinates.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => handleZoomToBounds('left')}
              className="px-3 py-1.5 bg-blue-950 hover:bg-blue-900 text-blue-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition border border-blue-900/40"
            >
              <MapPin className="h-3.5 w-3.5 text-blue-400" />
              Zoom to Top Layer Bounds
            </button>
            <button
              onClick={() => handleZoomToBounds('right')}
              className="px-3 py-1.5 bg-pink-950 hover:bg-pink-900 text-pink-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition border border-pink-900/40"
            >
              <MapPin className="h-3.5 w-3.5 text-pink-400" />
              Zoom to Bottom Layer Bounds
            </button>
          </div>
        </div>

        <form onSubmit={applyCustomTileUrls} className="space-y-4">
          <div className="flex flex-col gap-4 relative">
            
            {/* Top Source Card */}
            <div className="space-y-3 p-4 bg-slate-900/30 rounded-xl border border-blue-950/60 relative shadow-sm shadow-blue-950/20">
              <div className="flex justify-between items-center bg-blue-950/25 px-2.5 py-1 rounded border border-blue-900/20">
                <span className="text-[10px] font-extrabold text-blue-400 tracking-wider uppercase flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-450 animate-pulse">●</span>
                  Top Layer Source (Layer A)
                </span>
                {preset.bounds && (
                  <span className="text-[9px] text-blue-400/70 font-mono tracking-wider">Raster bounding boxes parsed</span>
                )}
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-[11px] text-slate-400 font-medium">Tile Server Layer URL:</label>
                  <textarea 
                    rows={2}
                    value={leftTileInput}
                    onChange={(e) => setLeftTileInput(e.target.value)}
                    placeholder="https://titiler.xyz/cog/tiles/WebMercatorQuad/{z}/{x}/{y}?url=..."
                    className="w-full bg-slate-950 border border-blue-950/75 rounded-lg px-3 py-1.5 text-xs text-blue-200 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] text-slate-400 font-medium">Bounding Box (minLon, minLat, maxLon, maxLat):</label>
                  <input 
                    type="text"
                    value={customBoundsLeft}
                    onChange={(e) => setCustomBoundsLeft(e.target.value)}
                    className="w-full bg-slate-950 border border-blue-950/75 rounded-lg px-3 py-1.5 text-xs text-blue-200 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Switch / Flip Button layered inbetween */}
            <div className="flex justify-center -my-2.5 z-20">
              <button
                type="button"
                onClick={() => {
                  const tUrl = leftTileInput;
                  setLeftTileInput(rightTileInput);
                  setRightTileInput(tUrl);

                  const tBounds = customBoundsLeft;
                  setCustomBoundsLeft(customBoundsRight);
                  setCustomBoundsRight(tBounds);

                  onCustomUrlsChange(rightTileInput, leftTileInput);
                  setBoundsMessage('Flipped Top and Bottom tile coordinates and URL parameters!');
                  setTimeout(() => setBoundsMessage(''), 3000);
                }}
                className="px-4 py-1.5 bg-slate-850 hover:bg-blue-600 border border-slate-705 hover:border-blue-500 rounded-full text-xs font-extrabold text-slate-202 hover:text-white flex items-center gap-2 transition-all shadow-lg active:scale-95 group"
                title="Swap Layer A & Layer B inputs"
              >
                <RefreshCw className="h-3.5 w-3.5 text-blue-400 group-hover:text-white group-hover:rotate-180 transition-all duration-500" />
                Flip Top & Bottom Sources
              </button>
            </div>

            {/* Bottom Source Card */}
            <div className="space-y-3 p-4 bg-slate-900/30 rounded-xl border border-pink-952/50 relative shadow-sm shadow-pink-950/10">
              <div className="flex justify-between items-center bg-pink-950/20 px-2.5 py-1 rounded border border-pink-900/20">
                <span className="text-[10px] font-extrabold text-pink-400 tracking-wider uppercase flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-pink-450 animate-pulse">●</span>
                  Bottom Layer Source (Layer B)
                </span>
                {preset.bounds && (
                  <span className="text-[9px] text-pink-400/70 font-mono tracking-wider">Underlay baseline tile reference</span>
                )}
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-[11px] text-slate-400 font-medium">Tile Server Layer URL:</label>
                  <textarea 
                    rows={2}
                    value={rightTileInput}
                    onChange={(e) => setRightTileInput(e.target.value)}
                    placeholder="https://titiler.xyz/cog/tiles/WebMercatorQuad/{z}/{x}/{y}?url=..."
                    className="w-full bg-slate-950 border border-pink-952/60 rounded-lg px-3 py-1.5 text-xs text-pink-200 focus:outline-none focus:border-pink-500 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] text-slate-400 font-medium">Bounding Box (minLon, minLat, maxLon, maxLat):</label>
                  <input 
                    type="text"
                    value={customBoundsRight}
                    onChange={(e) => setCustomBoundsRight(e.target.value)}
                    className="w-full bg-slate-950 border border-pink-952/60 rounded-lg px-3 py-1.5 text-xs text-pink-200 focus:outline-none focus:border-pink-500 font-mono"
                  />
                </div>
              </div>
            </div>

          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              {boundsMessage && (
                <div className="text-xs text-sky-400 font-medium bg-sky-950/40 px-3 py-1 rounded border border-sky-900/20">
                  {boundsMessage}
                </div>
              )}
            </div>

            <div className="flex gap-2 font-sans">
              <button
                type="button"
                onClick={() => {
                  setLeftTileInput(preset.leftUrl);
                  setRightTileInput(preset.rightUrl);
                  if (preset.id === 'user-sentinel') {
                    setCustomBoundsLeft('150.8240, -34.4210, 151.9737, -33.4204');
                    setCustomBoundsRight('150.8240, -34.4209, 151.9627, -33.4204');
                  } else if (preset.id === 'newcastle-sentinel') {
                    setCustomBoundsLeft('150.8240, -33.4210, 151.9737, -32.4204');
                    setCustomBoundsRight('150.8240, -33.4209, 151.9627, -32.4204');
                  }
                  onCustomUrlsChange('', '');
                }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition"
              >
                Reset To Preset Layer
              </button>
              
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition shadow-md shadow-blue-900/30"
              >
                Apply Tile Sources
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
