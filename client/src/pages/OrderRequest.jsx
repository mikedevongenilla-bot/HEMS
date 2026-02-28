import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle, Printer, Download } from 'lucide-react';
import Modal from '../components/Modal';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import PrintOptionsModal from '../components/PrintOptionsModal';
import { orderRequestAPI } from '../api/client';
import { useRefresh } from '../context/RefreshContext';

function OrderRequest({ initialFilter }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [highlightedItemId, setHighlightedItemId] = useState(null);
  const { triggerRefresh } = useRefresh();
  const tableRef = useRef(null);

  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deliveryData, setDeliveryData] = useState({
    quantityDelivered: 0,
    supplierRemarks: '',
  });
  const [deliveryDocument, setDeliveryDocument] = useState(null);
  const [showEditOrderModal, setShowEditOrderModal] = useState(false);
  const [editOrderData, setEditOrderData] = useState({ quantityRequested: 0 });

  // Apply initial filter from dashboard navigation
  useEffect(() => {
    if (initialFilter?.type === 'pending') {
      setFilterStatus('Pending');
    }
  }, [initialFilter]);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await orderRequestAPI.getAll();
      setOrders(Array.isArray(response.data.data) ? response.data.data : []);
    } catch (error) {
      toast.error('Failed to fetch orders');
      console.error(error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeliver = async () => {
    if (!deliveryData.quantityDelivered || deliveryData.quantityDelivered <= 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    try {
      if (deliveryDocument) {
        const formData = new FormData();
        formData.append('quantityDelivered', deliveryData.quantityDelivered);
        formData.append('supplierRemarks', deliveryData.supplierRemarks || '');
        formData.append('document', deliveryDocument);

        await orderRequestAPI.deliverWithDocument(selectedOrder.id, formData);
      } else {
        await orderRequestAPI.deliver(selectedOrder.id, {
          quantityDelivered: deliveryData.quantityDelivered,
          supplierRemarks: deliveryData.supplierRemarks,
        });
      }
      toast.success('Delivery recorded successfully');
      const deliveredId = selectedOrder.id;
      setShowDeliveryModal(false);
      setDeliveryData({ quantityDelivered: 0, supplierRemarks: '' });
      setDeliveryDocument(null);
      setSelectedOrder(null);
      await fetchOrders();
      triggerRefresh(); // Refresh dashboard
      // Highlight the delivered order
      setHighlightedItemId(deliveredId);
      setTimeout(() => setHighlightedItemId(null), 5000);
    } catch (error) {
      console.error('Deliver error:', error);
      const serverMessage = error?.response?.data?.message;
      toast.error(serverMessage || 'Failed to record delivery');
    }
  };

  const handlePrint = (filters = {}) => {
    if (!tableRef.current) return;
    const printWindow = window.open('', '', 'height=800,width=1200');
    const content = tableRef.current.innerHTML;
    printWindow.document.write(`<!DOCTYPE html><html><head><title>Order Requests Report</title><style>
      body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
      h1 { text-align: center; margin-bottom: 10px; }
      .timestamp { text-align: center; color: #666; font-size: 12px; margin-bottom: 20px; }
      table { width: 100%; border-collapse: collapse; }
      th { background-color: #4f46e5; color: white; padding: 12px; text-align: left; }
      td { border: 1px solid #ddd; padding: 10px; }
      tr:nth-child(even) { background-color: #f9f9f9; }
      .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
    </style></head><body>
      <h1>Order Requests Report</h1>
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
    const options = { margin: 10, filename: `orders-${new Date().getTime()}.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4' } };
    html2pdf().set(options).from(tableRef.current).save().catch(err => toast.error('Failed to generate PDF'));
  };

  let displayOrders = [...orders];

  if (search) {
    displayOrders = displayOrders.filter(
      (order) =>
        order.item.itemName.toLowerCase().includes(search.toLowerCase()) ||
        order.item.itemCode.toLowerCase().includes(search.toLowerCase())
    );
  }

  if (filterStatus) {
    displayOrders = displayOrders.filter((order) => order.status === filterStatus);
  }

  // Sorting
  if (sortBy === 'date-desc') {
    displayOrders.sort((a, b) => new Date(b.dateRequested) - new Date(a.dateRequested));
  } else if (sortBy === 'date-asc') {
    displayOrders.sort((a, b) => new Date(a.dateRequested) - new Date(b.dateRequested));
  } else if (sortBy === 'date-range') {
    // Filter by date range
    if (dateFrom) {
      displayOrders = displayOrders.filter(o => new Date(o.dateRequested) >= new Date(dateFrom));
    }
    if (dateTo) {
      displayOrders = displayOrders.filter(o => new Date(o.dateRequested) <= new Date(dateTo + 'T23:59:59'));
    }
    displayOrders.sort((a, b) => new Date(b.dateRequested) - new Date(a.dateRequested));
  } else if (sortBy === 'item-name') {
    displayOrders.sort((a, b) => a.item.itemName.localeCompare(b.item.itemName));
  } else if (sortBy === 'quantity-high') {
    displayOrders.sort((a, b) => b.quantityRequested - a.quantityRequested);
  } else if (sortBy === 'quantity-low') {
    displayOrders.sort((a, b) => a.quantityRequested - b.quantityRequested);
  }
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-col sm:flex-row gap-4">
        <h1 className="text-3xl font-bold text-gray-900">Order Requests</h1>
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
          placeholder="Search by item name or code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input"
          >
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Partial">Partial</option>
            <option value="Completed">Completed</option>
          </select>
          <Select
            label="Sort by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            options={[
              { value: 'date-desc', label: 'Latest First' },
              { value: 'date-asc', label: 'Oldest First' },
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

      {/* Orders Table */}
      <div className="card overflow-x-auto" ref={tableRef}>
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : displayOrders.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No orders found</div>
        ) : (
          <table className="w-full text-xs sm:text-sm min-w-[760px] md:min-w-[980px]">
            <thead className="bg-gray-100 border-b border-gray-200">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Code</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Name</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Requested</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Delivered</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Status</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Date Requested</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Action</th>
              </tr>
            </thead>
            <tbody>
              {displayOrders.map((order) => (
                <tr key={order.id} className={`table-row border-b border-gray-200 transition-all duration-500 ${highlightedItemId === order.id ? 'bg-yellow-100 ring-2 ring-yellow-400' : ''}`}>
                  <td className="px-3 sm:px-6 py-4 font-medium">{order.item.itemCode}</td>
                  <td className="px-3 sm:px-6 py-4">{order.item.itemName}</td>
                  <td className="px-3 sm:px-6 py-4">{order.quantityRequested}</td>
                  <td className="px-3 sm:px-6 py-4 font-bold">{order.quantityDelivered}</td>
                  <td className="px-3 sm:px-6 py-4">
                    <span className={`status-badge ${
                      order.status === 'Completed'
                        ? 'status-completed'
                        : order.status === 'Partial'
                        ? 'status-partial'
                        : 'status-pending'
                    }`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-3 sm:px-6 py-4">{new Date(order.dateRequested).toLocaleDateString()}</td>
                  <td className="px-3 sm:px-6 py-4">
                    <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center flex-wrap">
                      {order.status !== 'Completed' && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            setSelectedOrder(order);
                            setShowDeliveryModal(true);
                          }}
                        >
                          <CheckCircle size={14} className="inline mr-1" />
                          Deliver
                        </Button>
                      )}
                      {(order.status === 'Pending' || order.status === 'Partial') && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setSelectedOrder(order);
                              setEditOrderData({ quantityRequested: order.quantityRequested });
                              setShowEditOrderModal(true);
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={async () => {
                              if (!window.confirm('Delete this order?')) return;
                              try {
                                await orderRequestAPI.delete(order.id);
                                toast.success('Order deleted');
                                fetchOrders();
                                triggerRefresh();
                              } catch (err) {
                                toast.error('Failed to delete order');
                              }
                            }}
                          >
                            Delete
                          </Button>
                          <input
                            type="checkbox"
                            title="Being processed in finance"
                            checked={!!order.financeProcessing}
                            onChange={async (e) => {
                              try {
                                await orderRequestAPI.update(order.id, { financeProcessing: e.target.checked });
                                toast.success('Finance status updated');
                                fetchOrders();
                                triggerRefresh();
                              } catch (err) {
                                toast.error('Failed to update finance status');
                              }
                            }}
                            className="cursor-pointer w-4 h-4"
                          />
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Delivery Modal */}
      <Modal
        isOpen={showDeliveryModal}
        onClose={() => {
          setShowDeliveryModal(false);
          setSelectedOrder(null);
        }}
        title={`Deliver Order - ${selectedOrder?.item.itemCode}`}
      >
        <div className="space-y-4">
          <div className="bg-blue-50 p-3 rounded">
            <p className="text-sm text-gray-700">
              Remaining: <span className="font-bold text-blue-600">
                {selectedOrder && selectedOrder.quantityRequested - selectedOrder.quantityDelivered}
              </span>
            </p>
          </div>
          <Input
            label="Quantity to Deliver"
            type="number"
            value={deliveryData.quantityDelivered}
            onChange={(e) =>
              setDeliveryData({
                ...deliveryData,
                quantityDelivered: parseInt(e.target.value) || 0,
              })
            }
            required
          />
          <Input
            label="Supplier Remarks"
            placeholder="Enter supplier remarks..."
            value={deliveryData.supplierRemarks}
            onChange={(e) =>
              setDeliveryData({ ...deliveryData, supplierRemarks: e.target.value })
            }
          />
          <div>
            <label className="block text-sm font-medium text-gray-700">Scan / Document (optional)</label>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setDeliveryDocument(e.target.files?.[0] || null)}
              className="mt-2"
            />
            {deliveryDocument && <p className="text-xs text-gray-600 mt-1">Selected: {deliveryDocument.name}</p>}
          </div>
          <div className="flex gap-2 pt-4">
            <Button variant="primary" onClick={handleDeliver} className="flex-1">
              Record Delivery
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeliveryModal(false);
                setSelectedOrder(null);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
      {/* Edit Order Modal */}
      <Modal
        isOpen={showEditOrderModal}
        onClose={() => {
          setShowEditOrderModal(false);
          setSelectedOrder(null);
        }}
        title={`Edit Order ${selectedOrder?.item?.itemCode || ''}`}
      >
        <div className="space-y-4">
          <Input
            label="Quantity Requested"
            type="number"
            value={editOrderData.quantityRequested}
            onChange={(e) => setEditOrderData({ quantityRequested: parseInt(e.target.value) || 0 })}
          />
          <div className="flex gap-2 pt-4">
            <Button
              variant="primary"
              onClick={async () => {
                if (!selectedOrder) return;
                try {
                  const editedId = selectedOrder.id;
                  await orderRequestAPI.update(selectedOrder.id, editOrderData);
                  toast.success('Order updated');
                  setShowEditOrderModal(false);
                  setSelectedOrder(null);
                  await fetchOrders();
                  triggerRefresh();
                  // Highlight the edited order
                  setHighlightedItemId(editedId);
                  setTimeout(() => setHighlightedItemId(null), 5000);
                } catch (err) {
                  toast.error('Failed to update order');
                }
              }}
            >
              Save
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowEditOrderModal(false);
                setSelectedOrder(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      <PrintOptionsModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        title="Order Requests"
        onPrint={(filters) => {
          handlePrint(filters);
          setShowPrintModal(false);
        }}
        onDownloadPDF={(filters) => {
          handleDownloadPDF(filters);
          setShowPrintModal(false);
        }}
        filterOptions={{}}
      />
    </div>
  );
}

export default OrderRequest;
