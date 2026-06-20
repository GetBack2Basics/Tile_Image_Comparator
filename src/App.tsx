import React, { useState, useEffect } from 'react';
import { 
  ComparisonMode, 
  MAP_PRESETS, 
  IMAGE_PRESETS, 
  MapPreset, 
  ImagePreset 
} from './types';
import MapSlider from './components/MapSlider';
import ImageSlider from './components/ImageSlider';
import { 
  Compass, 
  Layers, 
  Image as ImageIcon, 
  Map as MapIcon, 
  Info, 
  FileCheck, 
  Github, 
  Sparkles, 
  Maximize2, 
  SlidersHorizontal, 
  Columns, 
  Search,
  Share2,
  Copy,
  Check
} from 'lucide-react';

export default function App() {
  // Main states
  const [mode, setMode] = useState<ComparisonMode>('map');
  const [selectedMapPreset, setSelectedMapPreset] = useState<MapPreset>(MAP_PRESETS[0]);
  const [selectedImagePreset, setSelectedImagePreset] = useState<ImagePreset>(IMAGE_PRESETS[0]);

  // Custom URLs (Shared across sessions or inputs)
  const [customLeftMap, setCustomLeftMap] = useState<string>('');
  const [customRightMap, setCustomRightMap] = useState<string>('');
  
  const [customLeftImg, setCustomLeftImg] = useState<string>('');
  const [customRightImg, setCustomRightImg] = useState<string>('');

  // Share URL state
  const [copied, setCopied] = useState(false);

  // Parse shareable URL queries on load
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlMode = params.get('mode');
      const left = params.get('left');
      const right = params.get('right');

      if (urlMode === 'map' || urlMode === 'image') {
        setMode(urlMode);
      }

      if (left && right) {
        if (urlMode === 'map' || (!urlMode && left.includes('{z}'))) {
          setMode('map');
          setCustomLeftMap(decodeURIComponent(left));
          setCustomRightMap(decodeURIComponent(right));
          
          // Match matching preset or make a custom template
          const mockPreset: MapPreset = {
            id: 'custom-share',
            name: 'Shared Map Tile Comparison',
            description: 'Custom sharing layers provided via URL parameters.',
            leftUrl: decodeURIComponent(left),
            rightUrl: decodeURIComponent(right),
            leftName: 'Custom Layer Left',
            rightName: 'Custom Layer Right',
            center: [-33.91, 150.85],
            zoom: 9
          };
          setSelectedMapPreset(mockPreset);
        } else {
          setMode('image');
          setCustomLeftImg(decodeURIComponent(left));
          setCustomRightImg(decodeURIComponent(right));

          const mockPreset: ImagePreset = {
            id: 'custom-share',
            name: 'Shared Image Comparison',
            description: 'Custom images loaded from shared link.',
            leftUrl: decodeURIComponent(left),
            rightUrl: decodeURIComponent(right),
            leftLabel: 'Shared Source A',
            rightLabel: 'Shared Source B'
          };
          setSelectedImagePreset(mockPreset);
        }
      }
    } catch (e) {
      console.warn("Could not load query state:", e);
    }
  }, []);

  // Generate shareable link
  const handleShareLink = () => {
    try {
      const baseUrl = window.location.origin + window.location.pathname;
      const leftUrlStr = mode === 'map' 
        ? (customLeftMap || selectedMapPreset.leftUrl)
        : (customLeftImg || selectedImagePreset.leftUrl);
      const rightUrlStr = mode === 'map' 
        ? (customRightMap || selectedMapPreset.rightUrl)
        : (customRightImg || selectedImagePreset.rightUrl);

      const params = new URLSearchParams();
      params.set('mode', mode);
      params.set('left', encodeURIComponent(leftUrlStr));
      params.set('right', encodeURIComponent(rightUrlStr));

      const shareUrl = `${baseUrl}?${params.toString()}`;
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy share link:", err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white" id="main-scaffold">
      
      {/* Header */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur sticky top-0 z-50 px-6 py-4" id="app-header">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-pink-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Compass className="h-6 w-6 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-black bg-gradient-to-r from-blue-400 via-indigo-200 to-pink-400 bg-clip-text text-transparent tracking-tight">
                Map Tile & Image Comparator
              </h1>
              <p className="text-xs text-slate-400 font-medium tracking-wide">
                Interactive spatial verification and raster slider workbench
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Share link button */}
            <button
              onClick={handleShareLink}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-850 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-2 border border-slate-800 transition"
              title="Copy link with current inputs to clipboard"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5 text-blue-400" />}
              {copied ? 'Copied Link!' : 'Share Current Configuration'}
            </button>

            {/* Mode Switcher */}
            <div className="bg-slate-900 p-1 rounded-xl border border-slate-800 flex" id="mode-switcher-toggle">
              <button
                id="toggle-map-mode"
                onClick={() => setMode('map')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold tracking-wide uppercase transition ${
                  mode === 'map'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-900/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                🛰️ Map Tiles
              </button>
              <button
                id="toggle-image-mode"
                onClick={() => setMode('image')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold tracking-wide uppercase transition ${
                  mode === 'image'
                    ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-lg shadow-rose-900/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                📷 Static Images
              </button>
            </div>
          </div>

        </div>
      </header>

      {/* Hero Preset Drawer */}
      <section className="bg-slate-900/40 border-b border-slate-900/60 py-6 px-6" id="preset-selector-section">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-yellow-500" />
              Toggle Preset Layers & Case Studies
            </h2>
            <span className="text-xs text-slate-500 italic">Select any preset below to load sample maps or coordinates</span>
          </div>

          {mode === 'map' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="map-presets-grid">
              {MAP_PRESETS.map((presetItem) => (
                <button
                  key={presetItem.id}
                  onClick={() => {
                    setSelectedMapPreset(presetItem);
                    // Clear custom maps if returning to normal presets
                    setCustomLeftMap('');
                    setCustomRightMap('');
                  }}
                  className={`text-left p-4 rounded-xl border transition-all duration-205 flex flex-col justify-between h-full ${
                    selectedMapPreset.id === presetItem.id && !customLeftMap
                      ? 'bg-blue-950/20 border-blue-500/80 shadow-md shadow-blue-950/50'
                      : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div>
                    <h3 className="text-xs font-extrabold text-white mb-1 tracking-tight flex items-center justify-between">
                      {presetItem.name}
                      {selectedMapPreset.id === presetItem.id && !customLeftMap && (
                        <span className="text-[9px] font-bold bg-blue-500 text-white px-2 py-0.5 rounded-full uppercase tracking-wider">Active</span>
                      )}
                    </h3>
                    <p className="text-[11px] text-slate-400 leading-relaxed mb-3">{presetItem.description}</p>
                  </div>
                  
                  <div className="border-t border-slate-800/50 pt-2 mt-auto w-full flex justify-between items-center text-[10px] text-slate-500 font-mono">
                    <span className="truncate max-w-[140px]">Left: {presetItem.leftName}</span>
                    <span className="truncate max-w-[140px]">Right: {presetItem.rightName}</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="image-presets-grid">
              {IMAGE_PRESETS.map((presetItem) => (
                <button
                  key={presetItem.id}
                  onClick={() => {
                    setSelectedImagePreset(presetItem);
                    setCustomLeftImg('');
                    setCustomRightImg('');
                  }}
                  className={`text-left p-4 rounded-xl border transition-all duration-205 flex flex-col justify-between h-full ${
                    selectedImagePreset.id === presetItem.id && !customLeftImg
                      ? 'bg-pink-950/20 border-pink-500/80 shadow-md shadow-rose-950/50'
                      : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div>
                    <h3 className="text-xs font-extrabold text-white mb-1 tracking-tight flex items-center justify-between">
                      {presetItem.name}
                      {selectedImagePreset.id === presetItem.id && !customLeftImg && (
                        <span className="text-[9px] font-bold bg-pink-500 text-white px-2 py-0.5 rounded-full uppercase tracking-wider">Active</span>
                      )}
                    </h3>
                    <p className="text-[11px] text-slate-400 leading-relaxed mb-3">{presetItem.description}</p>
                  </div>

                  <div className="border-t border-slate-800/50 pt-2 mt-auto w-full flex justify-between items-center text-[10px] text-slate-500">
                    <span className="truncate max-w-[140px]">A: {presetItem.leftLabel}</span>
                    <span className="truncate max-w-[140px]">B: {presetItem.rightLabel}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Workspace Frame */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-6 flex flex-col gap-8" id="primary-workspace">
        {mode === 'map' ? (
          <MapSlider 
            preset={selectedMapPreset}
            customLeftUrl={customLeftMap}
            customRightUrl={customRightMap}
            onCustomUrlsChange={(left, right) => {
              setCustomLeftMap(left);
              setCustomRightMap(right);
            }}
          />
        ) : (
          <ImageSlider 
            preset={selectedImagePreset}
            customLeftUrl={customLeftImg}
            customRightUrl={customRightImg}
            onCustomUrlsChange={(left, right) => {
              setCustomLeftImg(left);
              setCustomRightImg(right);
            }}
          />
        )}

        {/* Feature Guides Instruction Deck */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-900/20 p-6 rounded-2xl border border-slate-900" id="feature-explainers">
          
          <div className="space-y-2">
            <div className="h-8 w-8 rounded-lg bg-blue-950 text-blue-400 flex items-center justify-center font-bold text-xs border border-blue-900/30">
              01
            </div>
            <h4 className="text-xs font-black text-white uppercase tracking-wider">Choose Analysis Mode</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Use **Map Tiles** to sync standard `xyz` WMTS grids over an interactive satellite map, or use **Static Images** to compare two normal flat file uploads or URL assets.
            </p>
          </div>

          <div className="space-y-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-950 text-indigo-400 flex items-center justify-center font-bold text-xs border border-indigo-900/30">
              02
            </div>
            <h4 className="text-xs font-black text-white uppercase tracking-wider font-sans">Leverage Slider Tools</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Drag the **Swipe Divider** left or right to wipe layers, toggle **Opacity Crossfade** for alpha-blended transparency checks, or use **Difference Blending** to isolate pixel modifications.
            </p>
          </div>

          <div className="space-y-2">
            <div className="h-8 w-8 rounded-lg bg-pink-950 text-pink-400 flex items-center justify-center font-bold text-xs border border-pink-900/30">
              03
            </div>
            <h4 className="text-xs font-black text-white uppercase tracking-wider">Spatial Coordinate Bounds</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Easily focus satellite grids! Click **Zoom to Bounds** to automatically center coordinates on Australian crop files, or input your own spatial coordinate bounding box array.
            </p>
          </div>

        </section>

        {/* Bottom Help Note info details */}
        <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 flex gap-3 items-start" id="disclaimer-info-card">
          <Info className="h-5 w-5 text-indigo-400 flex-shrink-0 mt-0.5" />
          <div className="text-[11px] text-slate-400 leading-relaxed">
            <span className="font-semibold text-slate-200">Tip on WebMercatorQuad satellite tiles representation:</span> Cog links like TiTiler server structures handle spatial mapping on-the-fly. If you see blank grids, confirm your coordinate zoom matches the resolution limits (bounds are highlighted dynamically on the map when you toggle `Show Bounds`). You can click the **Zoom to Bounds** button on either preset layer to fly directly to where tiles exist.
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500" id="app-footer-bar">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2026 Map Tile & Image Comparator. Standardized raster/spatial inspection workbench.</p>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="text-slate-400">Environment: <code className="bg-slate-900 px-1.5 py-0.5 rounded text-indigo-300">Vite + Leaflet</code></span>
            <span>|</span>
            <span className="text-slate-400">Sydney local time checked: <code className="bg-slate-900 px-1.5 py-0.5 rounded text-pink-300">GMT+10</code></span>
          </div>
        </div>
      </footer>

    </div>
  );
}
