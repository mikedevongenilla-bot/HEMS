import React from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { useZoom } from '../context/ZoomContext';

function ZoomControls() {
  const { zoom, zoomIn, zoomOut, resetZoom, canZoomIn, canZoomOut } = useZoom();

  return (
    <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 flex flex-col items-center gap-2 bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200 p-2">
      {/* Zoom In Button */}
      <button
        onClick={zoomIn}
        disabled={!canZoomIn}
        className={`p-2 rounded-xl transition-all duration-200 ${
          canZoomIn
            ? 'bg-blue-50 hover:bg-blue-100 text-blue-600 hover:scale-105 active:scale-95'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }`}
        title="Zoom In"
        aria-label="Zoom In"
      >
        <ZoomIn size={20} />
      </button>

      {/* Zoom Level Display */}
      <button
        onClick={resetZoom}
        className="px-2 py-1 text-xs font-semibold text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200 min-w-[48px]"
        title="Reset to 100%"
        aria-label="Reset Zoom"
      >
        {zoom}%
      </button>

      {/* Zoom Out Button */}
      <button
        onClick={zoomOut}
        disabled={!canZoomOut}
        className={`p-2 rounded-xl transition-all duration-200 ${
          canZoomOut
            ? 'bg-blue-50 hover:bg-blue-100 text-blue-600 hover:scale-105 active:scale-95'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }`}
        title="Zoom Out"
        aria-label="Zoom Out"
      >
        <ZoomOut size={20} />
      </button>

      {/* Reset Button (visible only when not at 100%) */}
      {zoom !== 100 && (
        <button
          onClick={resetZoom}
          className="p-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-gray-800 transition-all duration-200 hover:scale-105 active:scale-95"
          title="Reset Zoom"
          aria-label="Reset Zoom to 100%"
        >
          <RotateCcw size={16} />
        </button>
      )}
    </div>
  );
}

export default ZoomControls;
