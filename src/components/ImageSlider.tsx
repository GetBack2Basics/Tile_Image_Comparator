import React, { useState, useRef, useEffect } from 'react';
import { ImagePreset, CompareTool } from '../types';
import { 
  SlidersHorizontal, 
  Layers, 
  Columns, 
  Search, 
  Maximize2, 
  MousePointerClick, 
  Upload, 
  Link as LinkIcon, 
  AlertCircle 
} from 'lucide-react';

interface ImageSliderProps {
  preset: ImagePreset;
  customLeftUrl: string;
  customRightUrl: string;
  onCustomUrlsChange: (left: string, right: string) => void;
}

export default function ImageSlider({ 
  preset, 
  customLeftUrl, 
  customRightUrl, 
  onCustomUrlsChange 
}: ImageSliderProps) {
  const [tool, setTool] = useState<CompareTool>('slider');
  const [sliderPosition, setSliderPosition] = useState<number>(50); // 0 to 100
  const [opacity, setOpacity] = useState<number>(50); // 0 to 100
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Spyglass State
  const [spyglassPos, setSpyglassPos] = useState({ x: 50, y: 50 });
  const [showSpyglass, setShowSpyglass] = useState(false);

  // Custom URLs inputs
  const [leftInput, setLeftInput] = useState(customLeftUrl || preset.leftUrl);
  const [rightInput, setRightInput] = useState(customRightUrl || preset.rightUrl);
  const [urlMessage, setUrlMessage] = useState('');

  useEffect(() => {
    setLeftInput(customLeftUrl || preset.leftUrl);
    setRightInput(customRightUrl || preset.rightUrl);
  }, [preset, customLeftUrl, customRightUrl]);

  // Current images to display
  const leftImg = customLeftUrl || preset.leftUrl;
  const rightImg = customRightUrl || preset.rightUrl;

  const handleApplyUrls = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leftInput || !rightInput) {
      setUrlMessage('Please provide both URL values.');
      return;
    }
    onCustomUrlsChange(leftInput, rightInput);
    setUrlMessage('URLs successfully applied!');
    setTimeout(() => setUrlMessage(''), 3000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, position: 'left' | 'right') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result && typeof event.target.result === 'string') {
          if (position === 'left') {
            setLeftInput(event.target.result);
            onCustomUrlsChange(event.target.result, rightImg);
          } else {
            setRightInput(event.target.result);
            onCustomUrlsChange(leftImg, event.target.result);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Drag and Drop support
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, position: 'left' | 'right') => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result && typeof event.target.result === 'string') {
          if (position === 'left') {
            setLeftInput(event.target.result);
            onCustomUrlsChange(event.target.result, rightImg);
          } else {
            setRightInput(event.target.result);
            onCustomUrlsChange(leftImg, event.target.result);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Slider controls dragging of partition
  const handleSliderMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  };

  const handleMouseDown = () => setIsDragging(true);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      handleSliderMove(e.clientX);
    };

    const handleMouseUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches && e.touches[0]) {
      handleSliderMove(e.touches[0].clientX);
    }
  };

  // Spyglass movement calculation
  const handleMouseMoveSpyglass = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpyglassPos({ x, y });
  };

  return (
    <div className="flex flex-col gap-6" id="image-slider-section">
      {/* Tool Selector bar */}
      <div className="flex flex-wrap justify-between items-center gap-4 bg-slate-900/50 p-3 rounded-xl border border-slate-800" id="tool-bar">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-400 mr-2">Analysis Tool:</span>
          
          <button
            id="tool-swipe"
            onClick={() => setTool('slider')}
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
            id="tool-opacity"
            onClick={() => setTool('opacity')}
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
            id="tool-difference"
            onClick={() => setTool('difference')}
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
            id="tool-side-by-side"
            onClick={() => setTool('side-by-side')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              tool === 'side-by-side' 
                ? 'bg-blue-600 text-white shadow' 
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Columns className="h-4 w-4" />
            Side by Side
          </button>

          <button
            id="tool-spyglass"
            onClick={() => setTool('spyglass')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              tool === 'spyglass' 
                ? 'bg-blue-600 text-white shadow' 
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Search className="h-4 w-4" />
            Spyglass Lens
          </button>
        </div>

        {/* Dynamic description or dynamic parameter inside tool bar */}
        <div className="flex-grow max-w-xs justify-end text-right">
          {tool === 'opacity' && (
            <div className="flex items-center gap-2 justify-end">
              <span className="text-xs text-slate-400">Opacity:</span>
              <input 
                id="opacity-input"
                type="range" 
                min="0" 
                max="100" 
                value={opacity} 
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-24 accent-blue-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-xs text-white font-mono min-w-8">{opacity}%</span>
            </div>
          )}
          {tool === 'slider' && (
            <span className="text-xs text-slate-400 italic">Drag the slider handle to wipe between layers</span>
          )}
          {tool === 'difference' && (
            <span className="text-xs text-amber-400 font-medium bg-amber-950/40 px-2 py-1 rounded border border-amber-900/30">Highlights absolute changes</span>
          )}
          {tool === 'spyglass' && (
            <span className="text-xs text-slate-400 italic">Hover details over baseline view</span>
          )}
        </div>
      </div>

      {/* Main viewport frame */}
      <div 
        ref={containerRef}
        id="image-viewport-container"
        className="relative w-full aspect-[16/10] max-h-[600px] overflow-hidden bg-slate-950 rounded-2xl border border-slate-800 shadow-xl select-none"
        onMouseMove={tool === 'spyglass' ? handleMouseMoveSpyglass : undefined}
        onMouseEnter={tool === 'spyglass' ? () => setShowSpyglass(true) : undefined}
        onMouseLeave={tool === 'spyglass' ? () => setShowSpyglass(false) : undefined}
      >
        {/* Tool: 1. Swipe Slider */}
        {tool === 'slider' && (
          <div className="w-full h-full relative" id="swipe-mode-render">
            {/* Left Image (Bottom layer) */}
            <div className="absolute inset-0 w-full h-full">
              <img 
                src={leftImg} 
                alt="Left view"
                className="w-full h-full object-cover pointer-events-none"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1590212151175-e58edd96185b?auto=format&fit=crop&q=80&w=1200';
                }}
              />
              <div className="absolute top-4 left-4 bg-slate-900/85 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-800 pointer-events-none">
                <span className="text-xs font-semibold tracking-wide text-white uppercase">{preset.leftLabel || 'Baseline (Left)'}</span>
              </div>
            </div>

            {/* Right Image (Top layer, clipped) */}
            <div 
              className="absolute inset-0 w-full h-full overflow-hidden" 
              style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}
            >
              <img 
                src={rightImg} 
                alt="Right view"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                style={{ width: containerRef.current?.getBoundingClientRect().width, height: containerRef.current?.getBoundingClientRect().height }}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&q=80&w=1200';
                }}
              />
              <div className="absolute top-4 right-4 bg-slate-900/85 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-800 pointer-events-none">
                <span className="text-xs font-semibold tracking-wide text-white uppercase">{preset.rightLabel || 'Comparison (Right)'}</span>
              </div>
            </div>

            {/* Draggable Divider Handle */}
            <div 
              id="slider-handle"
              className="absolute top-0 bottom-0 w-1 bg-white cursor-ew-resize flex items-center justify-center z-10 select-none group"
              style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
              onMouseDown={handleMouseDown}
              onTouchMove={handleTouchMove}
            >
              <div className="w-10 h-10 rounded-full bg-white text-slate-800 shadow-2xl border border-slate-300 flex items-center justify-center font-bold text-xs select-none group-hover:scale-110 transition pointer-events-none">
                ↔
              </div>
            </div>
          </div>
        )}

        {/* Tool: 2. Opacity Crossfade */}
        {tool === 'opacity' && (
          <div className="w-full h-full relative" id="opacity-mode-render">
            {/* Left Image (Base) */}
            <img 
              src={leftImg} 
              alt="Baseline Left" 
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
            {/* Right Image (Top with Opacity slider adjusting) */}
            <img 
              src={rightImg} 
              alt="Comparison Right" 
              className="absolute inset-0 w-full h-full object-cover pointer-events-none transition-all duration-75"
              style={{ opacity: opacity / 100 }}
            />
            
            {/* Comparison Labels */}
            <div className="absolute top-4 left-4 bg-slate-900/85 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-800 pointer-events-none">
              <span className="text-xs font-semibold tracking-wide text-white uppercase">{preset.leftLabel} (Base)</span>
            </div>
            
            <div className="absolute top-4 right-4 bg-slate-900/85 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-800 pointer-events-none">
              <span className="text-xs font-semibold tracking-wide text-white uppercase">{preset.rightLabel} (Overlay: {opacity}%)</span>
            </div>
          </div>
        )}

        {/* Tool: 3. Difference Blending */}
        {tool === 'difference' && (
          <div className="w-full h-full relative" id="difference-mode-render">
            {/* Left Layer */}
            <img 
              src={leftImg} 
              alt="Left Image" 
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
            {/* Right Layer (Blended with difference) */}
            <img 
              src={rightImg} 
              alt="Right Image" 
              className="absolute inset-0 w-full h-full object-cover mix-blend-difference pointer-events-none"
            />

            <div className="absolute bottom-4 left-4 right-4 bg-slate-900/90 backdrop-blur p-3 rounded-lg border border-slate-800 pointer-events-none text-center">
              <p className="text-xs font-medium text-slate-300">
                Identical pixels appear black. Color artifacts indicate differences. Drag and select custom sources below to analyze changes.
              </p>
            </div>
          </div>
        )}

        {/* Tool: 4. Side by Side */}
        {tool === 'side-by-side' && (
          <div className="w-full h-full flex divide-x divide-slate-800" id="side-by-side-mode-render">
            <div className="w-1/2 h-full relative overflow-hidden group">
              <img 
                src={leftImg} 
                alt="Left view"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 left-3 bg-slate-900/85 backdrop-blur px-2.5 py-1 rounded border border-slate-800 pointer-events-none">
                <span className="text-[10px] uppercase font-bold text-slate-300">{preset.leftLabel}</span>
              </div>
            </div>
            <div className="w-1/2 h-full relative overflow-hidden group">
              <img 
                src={rightImg} 
                alt="Right view"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 right-3 bg-slate-900/85 backdrop-blur px-2.5 py-1 rounded border border-slate-800 pointer-events-none">
                <span className="text-[10px] uppercase font-bold text-slate-300">{preset.rightLabel}</span>
              </div>
            </div>
          </div>
        )}

        {/* Tool: 5. Spyglass */}
        {tool === 'spyglass' && (
          <div className="w-full h-full relative" id="spyglass-mode-render">
            {/* Base layer (Left Image) */}
            <img 
              src={leftImg} 
              alt="Baseline view"
              className="w-full h-full object-cover pointer-events-none"
            />

            {/* Floating spyglass display */}
            {showSpyglass && (
              <div
                id="spyglass-lens"
                className="absolute shadow-[0_0_0_4px_rgba(255,255,255,0.7),0_15px_30px_rgba(0,0,0,0.5)] border-2 border-slate-900 rounded-full cursor-none pointer-events-none overflow-hidden"
                style={{
                  width: '180px',
                  height: '180px',
                  left: `${spyglassPos.x}%`,
                  top: `${spyglassPos.y}%`,
                  transform: 'translate(-50%, -50%)',
                  backgroundImage: `url(${rightImg})`,
                  backgroundPosition: `${spyglassPos.x}% ${spyglassPos.y}%`,
                  backgroundSize: `${containerRef.current?.getBoundingClientRect().width}px ${containerRef.current?.getBoundingClientRect().height}px`,
                  backgroundRepeat: 'no-repeat'
                }}
              />
            )}

            <div className="absolute top-4 left-4 bg-slate-900/85 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-800 pointer-events-none">
              <span className="text-xs font-semibold tracking-wide text-white uppercase">{preset.leftLabel}</span>
            </div>

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-950/90 backdrop-blur px-4 py-2 rounded-full border border-slate-800 pointer-events-none flex items-center gap-2">
              <MousePointerClick className="h-4 w-4 text-sky-400" />
              <span className="text-xs text-slate-300 font-medium">Hover lens cursor to view {preset.rightLabel}</span>
            </div>
          </div>
        )}
      </div>

      {/* Manual Upload & Custom Source URL controls */}
      <div className="bg-slate-900/30 p-6 rounded-2xl border border-slate-800" id="custom-inputs-deck">
        <h3 className="text-md font-semibold text-white mb-4 flex items-center gap-2">
          <Upload className="h-4 w-4 text-blue-500" />
          Load Custom Image Comparison Sources
        </h3>

        <form onSubmit={handleApplyUrls} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Source */}
            <div 
              className="space-y-2 border border-slate-800 rounded-xl p-4 bg-slate-900/40 relative"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, 'left')}
            >
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">{preset.leftLabel || 'Left Source'}</label>
                <div className="flex gap-2">
                  <label className="cursor-pointer text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-white px-2 py-1 rounded transition flex items-center gap-1">
                    <Upload className="h-3 w-3" />
                    Upload File
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*" 
                      onChange={(e) => handleFileUpload(e, 'left')} 
                    />
                  </label>
                </div>
              </div>
              
              <div className="flex gap-1.5">
                <span className="bg-slate-800 p-2 text-slate-400 rounded-lg flex items-center">
                  <LinkIcon className="h-3.5 w-3.5" />
                </span>
                <input 
                  type="text" 
                  value={leftInput}
                  onChange={(e) => setLeftInput(e.target.value)}
                  placeholder="Paste URL (PNG, JPG, SVG, WebP)..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
                />
              </div>
              <p className="text-[10px] text-slate-500 italic mt-1">Accepts raw image links, remote maps, or Drag-and-Drop files here.</p>
            </div>

            {/* Right Source */}
            <div 
              className="space-y-2 border border-slate-800 rounded-xl p-4 bg-slate-900/40 relative"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, 'right')}
            >
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">{preset.rightLabel || 'Right Source'}</label>
                <div className="flex gap-2">
                  <label className="cursor-pointer text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-white px-2 py-1 rounded transition flex items-center gap-1">
                    <Upload className="h-3 w-3" />
                    Upload File
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*" 
                      onChange={(e) => handleFileUpload(e, 'right')} 
                    />
                  </label>
                </div>
              </div>

              <div className="flex gap-1.5">
                <span className="bg-slate-800 p-2 text-slate-400 rounded-lg flex items-center">
                  <LinkIcon className="h-3.5 w-3.5" />
                </span>
                <input 
                  type="text" 
                  value={rightInput}
                  onChange={(e) => setRightInput(e.target.value)}
                  placeholder="Paste URL (PNG, JPG, SVG, WebP)..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
                />
              </div>
              <p className="text-[10px] text-slate-500 italic mt-1">Accepts raw image links, remote maps, or Drag-and-Drop files here.</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              {urlMessage && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                  <AlertCircle className="h-4 w-4" />
                  {urlMessage}
                </div>
              )}
            </div>
            
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setLeftInput(preset.leftUrl);
                  setRightInput(preset.rightUrl);
                  onCustomUrlsChange('', '');
                }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition"
              >
                Reset to Preset
              </button>
              
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition shadow-md shadow-blue-900/30"
              >
                Apply Custom Sources
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
