import React, { createContext, useContext, useState, useEffect } from 'react';

const ZoomContext = createContext();

const MIN_ZOOM = 50;
const MAX_ZOOM = 150;
const ZOOM_STEP = 10;
const DEFAULT_ZOOM = 100;

export function ZoomProvider({ children }) {
  const [zoom, setZoom] = useState(() => {
    const saved = localStorage.getItem('app-zoom-level');
    return saved ? Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, parseInt(saved, 10))) : DEFAULT_ZOOM;
  });

  useEffect(() => {
    localStorage.setItem('app-zoom-level', zoom.toString());
  }, [zoom]);

  const zoomIn = () => {
    setZoom((prev) => Math.min(MAX_ZOOM, prev + ZOOM_STEP));
  };

  const zoomOut = () => {
    setZoom((prev) => Math.max(MIN_ZOOM, prev - ZOOM_STEP));
  };

  const resetZoom = () => {
    setZoom(DEFAULT_ZOOM);
  };

  const setZoomLevel = (level) => {
    setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, level)));
  };

  return (
    <ZoomContext.Provider
      value={{
        zoom,
        zoomIn,
        zoomOut,
        resetZoom,
        setZoomLevel,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
        canZoomIn: zoom < MAX_ZOOM,
        canZoomOut: zoom > MIN_ZOOM,
      }}
    >
      {children}
    </ZoomContext.Provider>
  );
}

export function useZoom() {
  const context = useContext(ZoomContext);
  if (!context) {
    throw new Error('useZoom must be used within a ZoomProvider');
  }
  return context;
}
