import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar';
import BottomNavigation from './components/BottomNavigation';
import ZoomControls from './components/ZoomControls';
import { RefreshProvider } from './context/RefreshContext';
import { ZoomProvider, useZoom } from './context/ZoomContext';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Settings,
  FileText,
} from 'lucide-react';

import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import OrderRequest from './pages/OrderRequest';
import Delivery from './pages/Delivery';
import Assets from './pages/Assets';
import StockLog from './pages/StockLog';

// Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-red-50 p-8">
          <div className="text-red-600 text-2xl font-bold mb-4">⚠️ Something went wrong</div>
          <div className="text-gray-600 mb-4 max-w-lg text-center">
            {this.state.error?.message || 'An unexpected error occurred'}
          </div>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

function AppContent() {
  const [activeNavItem, setActiveNavItem] = useState('dashboard');
  const [pageFilter, setPageFilter] = useState(null); // Filter to pass to pages
  const [windowSize, setWindowSize] = useState(() => {
    return { width: window.innerWidth, height: window.innerHeight };
  });
  const { zoom } = useZoom();

  // Navigation handler that can pass filters
  const handleNavigate = (page, filter = null) => {
    setPageFilter(filter);
    setActiveNavItem(page);
  };

  // Clear filter when navigating via sidebar/bottom nav
  const handleNavItemClick = (navItem) => {
    setPageFilter(null);
    setActiveNavItem(navItem);
  };

  React.useEffect(() => {
    const handleResize = () =>
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isCompactScreen = windowSize.width < 768;
  const zoomScale = zoom / 100;

  const navigation = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={24} /> },
    { id: 'inventory', label: 'Inventory', icon: <Package size={24} /> },
    { id: 'order-request', label: 'Orders', icon: <ShoppingCart size={24} /> },
    { id: 'delivery', label: 'Delivery', icon: <Truck size={24} /> },
    { id: 'assets', label: 'Assets', icon: <Settings size={24} /> },
    { id: 'stock-log', label: 'Stock Log', icon: <FileText size={24} /> },
  ];

  const renderPage = () => {
    switch (activeNavItem) {
      case 'dashboard':
        return <Dashboard onNavigate={handleNavigate} />;
      case 'inventory':
        return <Inventory initialFilter={pageFilter} />;
      case 'order-request':
        return <OrderRequest initialFilter={pageFilter} />;
      case 'delivery':
        return <Delivery initialFilter={pageFilter} />;
      case 'assets':
        return <Assets />;
      case 'stock-log':
        return <StockLog />;
      default:
        return <Dashboard onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className={isCompactScreen ? 'pb-24 flex h-screen overflow-hidden' : 'flex h-screen overflow-hidden'} style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)' }}>
      <Toaster 
        position="top-right"
        toastOptions={{
              style: {
                borderRadius: '12px',
                background: '#fff',
                color: '#334155',
                boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
              },
              success: {
                iconTheme: {
                  primary: '#22c55e',
                  secondary: '#fff',
                },
              },
              error: {
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />

          {!isCompactScreen && (
            <Sidebar
              navigation={navigation}
              activeNavItem={activeNavItem}
              onNavItemClick={handleNavItemClick}
            />
          )}

          <main className={isCompactScreen ? 'w-full min-w-0 overflow-y-auto flex-1' : 'flex-1 min-w-0 overflow-y-auto'}>
            <div 
              className="p-3 sm:p-4 md:p-5 lg:p-6 w-full max-w-full lg:max-w-[1600px] lg:mx-auto transition-transform duration-200 ease-out"
              style={{ 
                transform: `scale(${zoomScale})`,
                transformOrigin: 'top left',
                width: `${100 / zoomScale}%`,
              }}
            >
              {renderPage()}
            </div>
          </main>

          {isCompactScreen && (
            <BottomNavigation
              navigation={navigation}
              activeNavItem={activeNavItem}
              onNavItemClick={handleNavItemClick}
            />
          )}

          <ZoomControls />
        </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ZoomProvider>
        <RefreshProvider>
          <AppContent />
        </RefreshProvider>
      </ZoomProvider>
    </ErrorBoundary>
  );
}

export default App;
