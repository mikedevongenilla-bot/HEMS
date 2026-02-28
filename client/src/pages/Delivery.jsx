import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import PrintOptionsModal from '../components/PrintOptionsModal';
import { Printer, Download } from 'lucide-react';
import { deliveryAPI, withAuthToken } from '../api/client';
import { useRefresh } from '../context/RefreshContext';

function Delivery({ initialFilter }) {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [filterCategory, setFilterCategory] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [highlightedItemId, setHighlightedItemId] = useState(null);
  const { triggerRefresh } = useRefresh();
  const tableRef = useRef(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [editData, setEditData] = useState({
    quantityDelivered: 0,
    supplierRemarks: '',
  });

  useEffect(() => {
    fetchDeliveries();
  }, []);

  const fetchDeliveries = async () => {
    try {
      setLoading(true);
      const response = await deliveryAPI.getAll({ skipDateFilter: true });
      setDeliveries(Array.isArray(response.data.data) ? response.data.data : []);
    } catch (error) {
      toast.error('Failed to fetch deliveries');
      console.error(error);
      setDeliveries([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEditDelivery = async () => {
    try {
      const editedId = selectedDelivery.id;
      await deliveryAPI.update(selectedDelivery.id, editData);
      toast.success('Delivery updated successfully');
      setShowEditModal(false);
      setSelectedDelivery(null);
      await fetchDeliveries();
      triggerRefresh(); // Refresh dashboard
      // Highlight the edited delivery
      setHighlightedItemId(editedId);
      setTimeout(() => setHighlightedItemId(null), 5000);
    } catch (error) {
      toast.error('Failed to update delivery');
    }
  };

  const handleDeleteDelivery = async (id) => {
    if (window.confirm('Are you sure you want to delete this delivery record?')) {
      try {
        await deliveryAPI.delete(id);
        toast.success('Delivery deleted successfully');
        fetchDeliveries();
        triggerRefresh(); // Refresh dashboard
      } catch (error) {
        toast.error('Failed to delete delivery');
      }
    }
  };

  let displayDeliveries = [...deliveries];

  if (search) {
    displayDeliveries = displayDeliveries.filter(
      (delivery) =>
        delivery.item.itemName.toLowerCase().includes(search.toLowerCase()) ||
        delivery.item.itemCode.toLowerCase().includes(search.toLowerCase()) ||
        (delivery.supplierRemarks && delivery.supplierRemarks.toLowerCase().includes(search.toLowerCase()))
    );
  }

  if (filterCategory) {
    displayDeliveries = displayDeliveries.filter((delivery) => delivery.item.category === filterCategory);
  }

  if (sortBy === 'date-desc') {
    displayDeliveries.sort((a, b) => new Date(b.date) - new Date(a.date));
  } else if (sortBy === 'date-asc') {
    displayDeliveries.sort((a, b) => new Date(a.date) - new Date(b.date));
  } else if (sortBy === 'date-range') {
    // Filter by date range
    if (dateFrom) {
      displayDeliveries = displayDeliveries.filter(d => new Date(d.date) >= new Date(dateFrom));
    }
    if (dateTo) {
      displayDeliveries = displayDeliveries.filter(d => new Date(d.date) <= new Date(dateTo + 'T23:59:59'));
    }
    displayDeliveries.sort((a, b) => new Date(b.date) - new Date(a.date));
  } else if (sortBy === 'item-name') {
    displayDeliveries.sort((a, b) => a.item.itemName.localeCompare(b.item.itemName));
  } else if (sortBy === 'quantity-high') {
    displayDeliveries.sort((a, b) => b.quantityDelivered - a.quantityDelivered);
  } else if (sortBy === 'quantity-low') {
    displayDeliveries.sort((a, b) => a.quantityDelivered - b.quantityDelivered);
  }

  const handlePrint = (filters = {}) => {
    if (!tableRef.current) return;
    const printWindow = window.open('', '', 'height=800,width=1200');
    const content = tableRef.current.innerHTML;
    printWindow.document.write(`<!DOCTYPE html><html><head><title>Deliveries Report</title><style>
      body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
      h1 { text-align: center; margin-bottom: 10px; }
      .timestamp { text-align: center; color: #666; font-size: 12px; margin-bottom: 20px; }
      table { width: 100%; border-collapse: collapse; }
      th { background-color: #4f46e5; color: white; padding: 12px; text-align: left; }
      td { border: 1px solid #ddd; padding: 10px; }
      tr:nth-child(even) { background-color: #f9f9f9; }
    </style></head><body>
      <h1>Deliveries Report</h1>
      <div class="timestamp">Generated on ${new Date().toLocaleString()}</div>
      ${content}
    </body></html>`);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 250);
  };

  const handleDownloadPDF = (filters = {}) => {
    if (!tableRef.current) return;
    const html2pdf = window.html2pdf;
    if (!html2pdf) { toast.error('PDF library not loaded'); return; }
    const options = { margin: 10, filename: `deliveries-${new Date().getTime()}.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4' } };
    html2pdf().set(options).from(tableRef.current).save().catch(err => toast.error('Failed to generate PDF'));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-col sm:flex-row gap-4">
        <h1 className="text-3xl font-bold text-gray-900">Deliveries</h1>
        <div className="flex gap-2">
          <Button variant="primary" onClick={() => setShowPrintModal(true)}>
            <Printer size={16} className="inline mr-2" />
            Print
          </Button>
          <Button variant="primary" onClick={() => setShowPrintModal(true)}>
            <Download size={16} className="inline mr-2" />
            PDF
          </Button>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="card space-y-4">
        <Input
          placeholder="Search by item name, code, or supplier remarks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Filter by Category"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            options={[
              { value: '', label: 'All Categories' },
              { value: 'Electro Mech', label: 'Electro Mech' },
              { value: 'AC Tech', label: 'AC Tech' },
              { value: 'Kitchen Tech', label: 'Kitchen Tech' },
              { value: 'AV Tech', label: 'AV Tech' },
              { value: 'Plant Tech', label: 'Plant Tech' },
              { value: 'Plumber', label: 'Plumber' },
              { value: 'Painter', label: 'Painter' },
            ]}
          />
          <Select
            label="Sort by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            options={[
              { value: 'date-desc', label: 'Latest Deliveries' },
              { value: 'date-asc', label: 'Oldest Deliveries' },
              { value: 'date-range', label: 'Date Range (Custom)' },
              { value: 'item-name', label: 'Item Name' },
              { value: 'quantity-high', label: 'Quantity (High to Low)' },
              { value: 'quantity-low', label: 'Quantity (Low to High)' },
            ]}
          />
        </div>
        {/* Date Range Inputs */}
        {sortBy === 'date-range' && (
          <div className="space-y-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <p className="text-sm font-medium text-slate-700">Select Date Range</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">From Date</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">To Date</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="input w-full"
                />
              </div>
            </div>
            {dateFrom && dateTo && (
              <p className="text-xs text-slate-500">
                Showing records from {new Date(dateFrom).toLocaleDateString()} to {new Date(dateTo).toLocaleDateString()}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Deliveries Table */}
      <div className="card overflow-x-auto" ref={tableRef}>
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : displayDeliveries.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No deliveries found</div>
        ) : (
          <table className="w-full text-xs sm:text-sm min-w-[760px] md:min-w-[980px]">
            <thead className="bg-gray-100 border-b border-gray-200">
                <tr>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Code</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Name</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Quantity</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Date</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Attachment</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Supplier Remarks</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayDeliveries.map((delivery) => (
                <tr key={delivery.id} className={`table-row border-b border-gray-200 transition-all duration-500 ${highlightedItemId === delivery.id ? 'bg-yellow-100 ring-2 ring-yellow-400' : ''}`}>
                  <td className="px-3 sm:px-6 py-4 font-medium">{delivery.item.itemCode}</td>
                  <td className="px-3 sm:px-6 py-4">{delivery.item.itemName}</td>
                  <td className="px-3 sm:px-6 py-4">{delivery.quantityDelivered}</td>
                  <td className="px-3 sm:px-6 py-4">{new Date(delivery.date).toLocaleDateString()}</td>
                  <td className="px-3 sm:px-6 py-4">
                    {delivery.documentUrl ? (
                      (() => {
                        try {
                          const parts = delivery.documentUrl.split('/');
                          const raw = parts[parts.length - 1] || delivery.documentUrl;
                          const fullName = decodeURIComponent(raw.replace(/^[0-9\-]+\-/, ''));
                          const displayName = fullName.length > 25 ? fullName.substring(0, 25) + '...' : fullName;
                          const fullUrl = withAuthToken(delivery.documentUrl);
                          return (
                            <a
                              href={fullUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                              title={fullName}
                            >
                              <span aria-hidden>📎</span>
                              <span>{displayName}</span>
                            </a>
                          );
                        } catch (e) {
                          const fullUrl = withAuthToken(delivery.documentUrl);
                          return (
                            <a
                              href={fullUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-blue-600 hover:underline"
                              title="Open attached document"
                            >
                              Attachment
                            </a>
                          );
                        }
                      })()
                    ) : (
                      <span className="text-gray-500">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4">{delivery.supplierRemarks || '-'}</td>
                  <td className="px-6 py-4 flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setSelectedDelivery(delivery);
                        setEditData({
                          quantityDelivered: delivery.quantityDelivered,
                          supplierRemarks: delivery.supplierRemarks || '',
                        });
                        setShowEditModal(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDeleteDelivery(delivery.id)}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedDelivery(null);
        }}
        title={`Edit Delivery - ${selectedDelivery?.item.itemCode}`}
      >
        <div className="space-y-4">
          <Input
            label="Quantity Delivered"
            type="number"
            value={editData.quantityDelivered}
            onChange={(e) =>
              setEditData({ ...editData, quantityDelivered: parseInt(e.target.value) || 0 })
            }
          />
          <Input
            label="Supplier Remarks"
            placeholder="Enter supplier remarks..."
            value={editData.supplierRemarks}
            onChange={(e) => setEditData({ ...editData, supplierRemarks: e.target.value })}
          />
          <div className="flex gap-2 pt-4">
            <Button variant="primary" onClick={handleEditDelivery} className="flex-1">
              Save Changes
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowEditModal(false);
                setSelectedDelivery(null);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      <PrintOptionsModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        title="Deliveries"
        onPrint={(filters) => {
          handlePrint(filters);
          setShowPrintModal(false);
        }}
        onDownloadPDF={(filters) => {
          handleDownloadPDF(filters);
          setShowPrintModal(false);
        }}
        categories={[
          'Electro Mech',
          'AC Tech',
          'Kitchen Tech',
          'AV Tech',
          'Plant Tech',
          'Plumber',
          'Painter',
        ]}
        filterOptions={{}}
      />
    </div>
  );
}

export default Delivery;
