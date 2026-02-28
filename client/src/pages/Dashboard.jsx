import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { AlertCircle, TrendingUp, TrendingDown, Download, Printer, ArrowUpRight, ArrowDownLeft, Package, ShoppingCart, Truck, Activity } from 'lucide-react';
import { dashboardAPI } from '../api/client';
import { useRefresh } from '../context/RefreshContext';
import PrintOptionsModal from '../components/PrintOptionsModal';

function Dashboard({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [showPrintModal, setShowPrintModal] = useState(false);
  const { refreshTrigger } = useRefresh();
  const dashboardRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    fetchDashboardData();
    
    // Set up auto-refresh every 30 seconds
    const interval = setInterval(() => {
      fetchDashboardData();
    }, 30000);

    return () => clearInterval(interval);
  }, [refreshTrigger]); // Re-run when refresh is triggered

  const fetchDashboardData = async () => {
    try {
      setError(null);
      const response = await dashboardAPI.getDashboardData();
      console.log('Dashboard API response:', response);
      setData(response.data.data);
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Dashboard error:', err);
      const msg = err.response?.data?.message || err.message || 'Failed to load data';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    if (!dashboardRef.current) return;
    
    const printWindow = window.open('', '', 'height=800,width=1200');
    const content = dashboardRef.current.innerHTML;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Dashboard Report</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: Arial, sans-serif; 
            padding: 20px; 
            background: white;
            color: #333;
          }
          h1 { text-align: center; color: #1f2937; margin-bottom: 10px; }
          .timestamp { text-align: center; color: #6b7280; font-size: 12px; margin-bottom: 20px; }
          .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 20px; }
          .card { 
            border: 1px solid #e5e7eb; 
            padding: 15px; 
            border-radius: 8px;
            background: #f9fafb;
            page-break-inside: avoid;
          }
          .card p { margin: 5px 0; }
          .card .label { color: #6b7280; font-size: 14px; }
          .card .value { font-size: 28px; font-weight: bold; color: #1f2937; margin-top: 5px; }
          .card .value.high { color: #dc2626; }
          .card .value.warning { color: #f59e0b; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th { 
            background-color: #4f46e5; 
            color: white; 
            padding: 10px; 
            text-align: left;
            font-weight: bold;
          }
          td { 
            border: 1px solid #e5e7eb; 
            padding: 10px;
          }
          tr:nth-child(even) { background-color: #f3f4f6; }
          .badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: bold;
          }
          .badge-green { background-color: #d1fae5; color: #065f46; }
          .badge-yellow { background-color: #fef3c7; color: #92400e; }
          .badge-red { background-color: #fee2e2; color: #991b1b; }
          .badge-blue { background-color: #dbeafe; color: #1e40af; }
          h2 { color: #1f2937; margin-top: 25px; margin-bottom: 15px; font-size: 18px; }
          .chart-container { margin: 20px 0; page-break-inside: avoid; }
          @media print {
            body { padding: 10px; }
            .card { page-break-inside: avoid; }
            table { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <h1>Hotel Engineering System - Dashboard Report</h1>
        <div class="timestamp">Generated on ${new Date().toLocaleString()}</div>
        ${content}
      </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 250);
  };

  const handleDownloadPDF = () => {
    if (!dashboardRef.current) return;
    
    const html2pdf = window.html2pdf;
    if (!html2pdf) {
      toast.error('PDF library not loaded');
      return;
    }

    const element = dashboardRef.current;
    const options = {
      margin: 10,
      filename: `dashboard-${new Date().getTime()}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, allowTaint: true },
      jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4' },
    };

    html2pdf().set(options).from(element).save().catch(err => {
      console.error('PDF generation error:', err);
      toast.error('Failed to generate PDF');
    });
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-white rounded-2xl p-8 border border-slate-100">
        <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
          <AlertCircle size={32} className="text-red-500" />
        </div>
        <h3 className="text-lg font-semibold text-slate-800 mb-2">Something went wrong</h3>
        <p className="text-slate-500 mb-6 text-center text-sm">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="btn btn-primary"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{
            background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
            animation: 'pulse 2s infinite'
          }}>
            <Activity className="text-white" size={24} />
          </div>
          <p className="text-slate-500 font-medium">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="text-center py-12 text-slate-500">No data available</div>;
  }

  // Calculate health percentage
  const totalItems = data.summary?.totalItems || 0;
  const lowStockCount = data.summary?.lowStockCount || 0;
  const healthPercent = totalItems > 0 ? Math.round(((totalItems - lowStockCount) / totalItems) * 100) : 100;

  // Category distribution data
  const categoryData = data.categoryDistribution || [];
  const COLORS = ['#f97316', '#6366f1', '#22c55e', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start flex-col sm:flex-row gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">Hello Admin!</h1>
          <p className="text-slate-500 text-sm mt-1">
            Monitor your hotel engineering stocks and performance
          </p>
        </div>
        <div className="flex gap-2 flex-wrap w-full sm:w-auto">
          <button
            onClick={fetchDashboardData}
            className="btn btn-secondary flex items-center justify-center gap-2 w-full sm:w-auto"
          >
            <Activity size={16} />
            Refresh
          </button>
          <button
            onClick={handlePrint}
            className="btn btn-secondary flex items-center justify-center gap-2 w-full sm:w-auto"
          >
            <Printer size={16} />
            Print
          </button>
          <button
            onClick={handleDownloadPDF}
            className="btn btn-primary flex items-center justify-center gap-2 w-full sm:w-auto"
          >
            <Download size={16} />
            Download PDF
          </button>
        </div>
      </div>

      {/* Overview Label */}
      <div>
        <h2 className="text-lg font-semibold text-slate-700">Overview</h2>
      </div>

      <div ref={dashboardRef} className="space-y-6">

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* Total Items */}
        <div 
          onClick={() => onNavigate && onNavigate('inventory', { type: 'all' })}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-lg transition-all cursor-pointer hover:scale-[1.02]"
        >
          <div className="flex items-center gap-4">
            <div className="stat-icon stat-icon-orange">
              <ArrowUpRight className="text-white" size={22} />
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-800">{data.summary?.totalItems || 0}</p>
              <p className="text-slate-500 text-sm">Total Items</p>
            </div>
          </div>
        </div>

        {/* Low Stock */}
        <div 
          onClick={() => onNavigate && onNavigate('inventory', { type: 'low-stock' })}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-lg transition-all cursor-pointer hover:scale-[1.02]"
        >
          <div className="flex items-center gap-4">
            <div className="stat-icon stat-icon-red">
              <ArrowDownLeft className="text-white" size={22} />
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-800">{data.summary?.lowStockCount || 0}</p>
              <p className="text-slate-500 text-sm">Low Stock</p>
            </div>
          </div>
        </div>

        {/* Out of Stock */}
        <div 
          onClick={() => onNavigate && onNavigate('inventory', { type: 'out-of-stock' })}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-lg transition-all cursor-pointer hover:scale-[1.02]"
        >
          <div className="flex items-center gap-4">
            <div className="stat-icon stat-icon-purple">
              <TrendingDown className="text-white" size={22} />
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-800">{data.summary?.outOfStockCount || 0}</p>
              <p className="text-slate-500 text-sm">Out of Stock</p>
            </div>
          </div>
        </div>

        {/* Pending Orders */}
        <div 
          onClick={() => onNavigate && onNavigate('order-request', { type: 'pending' })}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-lg transition-all cursor-pointer hover:scale-[1.02]"
        >
          <div className="flex items-center gap-4">
            <div className="stat-icon stat-icon-green">
              <ShoppingCart className="text-white" size={22} />
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-800">{data.summary?.pendingOrders || 0}</p>
              <p className="text-slate-500 text-sm">Pending Orders</p>
            </div>
          </div>
        </div>

        {/* Deliveries */}
        <div 
          onClick={() => onNavigate && onNavigate('delivery', { type: 'all' })}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-lg transition-all cursor-pointer hover:scale-[1.02]"
        >
          <div className="flex items-center gap-4">
            <div className="stat-icon stat-icon-blue">
              <Truck className="text-white" size={22} />
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-800">{data.summary?.recentDeliveries || 0}</p>
              <p className="text-slate-500 text-sm">Deliveries</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stock Trend Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-6 border border-slate-100 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-800">Stock Movement</h3>
              <p className="text-sm text-slate-500">Daily stock in (delivered) vs stock out (used) - last 15 days</p>
            </div>
          </div>
          {data.stockTrendData?.length > 0 ? (
            <div className="h-[240px] sm:h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.stockTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={{ stroke: '#e2e8f0' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={{ stroke: '#e2e8f0' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: 'none', 
                    borderRadius: '12px', 
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)' 
                  }}
                  formatter={(value, name) => [value, name === 'delivered' ? 'Delivered' : 'Used']}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="delivered" 
                  name="Delivered"
                  stroke="#f97316" 
                  strokeWidth={3}
                  dot={{ fill: '#f97316', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, fill: '#f97316' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="used" 
                  name="Used"
                  stroke="#6366f1" 
                  strokeWidth={3}
                  dot={{ fill: '#6366f1', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, fill: '#6366f1' }}
                />
              </LineChart>
            </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[240px] sm:h-64 text-slate-400">
              <p>No trend data available</p>
            </div>
          )}
        </div>

        {/* Stock Health Gauge */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-800">Stock Health</h3>
            <button className="p-2 hover:bg-slate-50 rounded-lg transition-colors">
              <Download className="text-slate-400" size={18} />
            </button>
          </div>
          <div className="flex flex-col items-center justify-center py-4">
            <div className="relative w-32 h-32 sm:w-40 sm:h-40">
              <svg viewBox="0 0 100 100" className="transform -rotate-90 w-full h-full">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#f1f5f9" strokeWidth="12" />
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  fill="none" 
                  stroke="url(#healthGradient)" 
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${healthPercent * 2.51} 251`}
                />
                <defs>
                  <linearGradient id="healthGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#fb923c" />
                    <stop offset="100%" stopColor="#f97316" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <TrendingUp className="text-orange-500 mb-1" size={24} />
                <p className="text-2xl sm:text-3xl font-bold text-slate-800">{healthPercent}%</p>
              </div>
            </div>
            <p className="text-slate-500 mt-4 text-sm">Stock Health Index</p>
            <div className="w-full mt-4 flex items-center gap-2">
              <span className="text-xs text-slate-400">0%</span>
              <div className="flex-1 progress-bar">
                <div className="progress-fill" style={{ width: `${healthPercent}%`, background: 'linear-gradient(90deg, #fb923c, #f97316)' }}></div>
              </div>
              <span className="text-xs text-slate-400">100%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Second Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Distribution */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-800">Items by Category</h3>
              <p className="text-sm text-slate-500">Stock distribution per category</p>
            </div>
            <button className="p-2 hover:bg-slate-50 rounded-lg transition-colors">
              <Download className="text-slate-400" size={18} />
            </button>
          </div>
          <div className="space-y-4">
            {data.categoryDistribution?.slice(0, 7).map((cat, index) => {
              const maxQty = Math.max(...(data.categoryDistribution?.map(c => c.totalQuantity) || [1]));
              const percent = Math.round((cat.totalQuantity / maxQty) * 100);
              return (
                <div key={cat.category || index}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-sm font-medium text-slate-700 truncate max-w-[130px] sm:max-w-[180px]">{cat.category}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">{cat.itemCount} items</span>
                      <span className="text-sm font-semibold text-slate-800">{cat.totalQuantity}</span>
                    </div>
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ 
                        width: `${percent}%`,
                        backgroundColor: COLORS[index % COLORS.length]
                      }}
                    ></div>
                  </div>
                </div>
              );
            })}
            {(!data.categoryDistribution || data.categoryDistribution.length === 0) && (
              <div className="text-center py-8 text-slate-400">
                <p>No category data available</p>
              </div>
            )}
          </div>
        </div>

        {/* Top Items Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-6 border border-slate-100 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-800">Top Items by Stock Level</h3>
              <p className="text-sm text-slate-500">Items with highest quantities in inventory</p>
            </div>
            <button className="p-2 hover:bg-slate-50 rounded-lg transition-colors">
              <Download className="text-slate-400" size={18} />
            </button>
          </div>
          {data.highestToLowestStock?.length > 0 ? (
            <div className="h-[240px] sm:h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.highestToLowestStock?.slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={true} vertical={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={{ stroke: '#e2e8f0' }} />
                <YAxis 
                  type="category"
                  dataKey="itemName" 
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  width={100}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickFormatter={(value) => value.length > 12 ? value.substring(0, 12) + '...' : value}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: 'none', 
                    borderRadius: '12px', 
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)' 
                  }}
                  formatter={(value, name, props) => [`${value} units`, 'Stock']}
                  labelFormatter={(label, payload) => {
                    const item = payload?.[0]?.payload;
                    return `${item?.itemName} (${item?.itemCode})`;
                  }}
                />
                <Bar 
                  dataKey="quantity" 
                  fill="url(#barGradient)"
                  radius={[0, 6, 6, 0]}
                />
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#fb923c" />
                    <stop offset="100%" stopColor="#f97316" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[240px] sm:h-64 text-slate-400">
              <p>No data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Low Stock Alert */}
      {data.lowStockItems?.length > 0 && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-2xl p-4 sm:p-6 border border-red-100">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertCircle className="text-red-500" size={24} />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-red-800 mb-2">Low Stock Alert</h3>
              <p className="text-red-600 text-sm mb-4">
                {data.lowStockItems.length} items are below their reorder level and need attention.
              </p>
              <div className="flex flex-wrap gap-2">
                {data.lowStockItems.slice(0, 6).map((item) => (
                  <span 
                    key={item.id} 
                    className="px-3 py-1.5 bg-white rounded-lg text-sm font-medium text-red-700 border border-red-200"
                  >
                    {item.itemName} ({item.actualQuantity}/{item.reorderLevel})
                  </span>
                ))}
                {data.lowStockItems.length > 6 && (
                  <span className="px-3 py-1.5 bg-red-100 rounded-lg text-sm font-medium text-red-700">
                    +{data.lowStockItems.length - 6} more
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Deliveries Table */}
      {data.deliveryHistory?.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100">
            <h2 className="text-lg font-semibold text-slate-800">Recent Deliveries</h2>
            <p className="text-sm text-slate-500">Latest stock arrivals</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] md:min-w-0">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 sm:px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Code</th>
                  <th className="px-3 sm:px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Item</th>
                  <th className="px-3 sm:px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Qty</th>
                  <th className="px-3 sm:px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.deliveryHistory.slice(0, 8).map((d) => (
                  <tr key={d.id} className="border-t border-slate-100 hover:bg-orange-50/50 transition-colors">
                    <td className="px-3 sm:px-6 py-4 text-sm font-medium text-slate-800">{d.item?.itemCode}</td>
                    <td className="px-3 sm:px-6 py-4 text-sm text-slate-600">{d.item?.itemName}</td>
                    <td className="px-3 sm:px-6 py-4 text-sm">
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-medium">
                        +{d.quantityDelivered}
                      </span>
                    </td>
                    <td className="px-3 sm:px-6 py-4 text-sm text-slate-500">{new Date(d.date).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Log Table */}
      {data.stockLog?.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100">
            <h2 className="text-lg font-semibold text-slate-800">Stock Log</h2>
            <p className="text-sm text-slate-500">Recent stock transactions</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] md:min-w-0">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 sm:px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Code</th>
                  <th className="px-3 sm:px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                  <th className="px-3 sm:px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Qty</th>
                  <th className="px-3 sm:px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                  <th className="px-3 sm:px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {data.stockLog.slice(0, 8).map((t) => (
                  <tr key={t.id} className="border-t border-slate-100 hover:bg-orange-50/50 transition-colors">
                    <td className="px-3 sm:px-6 py-4 text-sm font-medium text-slate-800">{t.item?.itemCode}</td>
                    <td className="px-3 sm:px-6 py-4 text-sm">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                        t.type === 'IN'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}>
                        {t.type}
                      </span>
                    </td>
                    <td className="px-3 sm:px-6 py-4 text-sm text-slate-700">{t.quantity}</td>
                    <td className="px-3 sm:px-6 py-4 text-sm text-slate-500">{new Date(t.date).toLocaleDateString()}</td>
                    <td className="px-3 sm:px-6 py-4 text-sm text-slate-500">{t.remarks || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>
      
      <PrintOptionsModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        title="Dashboard"
        onPrint={() => handlePrint()}
        onDownloadPDF={() => handleDownloadPDF()}
        filterOptions={{}}
      />
    </div>
  );
}

export default Dashboard;
