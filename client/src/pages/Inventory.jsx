import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Plus, X, Edit2, Download, Printer } from 'lucide-react';
import Modal from '../components/Modal';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import PrintOptionsModal from '../components/PrintOptionsModal';
import { inventoryAPI, transactionAPI, orderRequestAPI, withAuthToken } from '../api/client';
import { useRefresh } from '../context/RefreshContext';

const CATEGORIES = [
  'Electro Mech',
  'AC Tech',
  'Kitchen Tech',
  'AV Tech',
  'Plant Tech',
  'Plumber',
  'Painter',
];

function Inventory({ initialFilter }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // 'all', 'low-stock', 'out-of-stock'
  const [sortBy, setSortBy] = useState('date-desc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [highlightedItemId, setHighlightedItemId] = useState(null);
  const { triggerRefresh } = useRefresh();
  const tableRef = useRef(null);

  // Apply initial filter from dashboard navigation
  useEffect(() => {
    if (initialFilter?.type) {
      setStockFilter(initialFilter.type);
    }
  }, [initialFilter]);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Form states
  const [addFormData, setAddFormData] = useState({
    itemCode: '',
    itemName: '',
    category: '',
    quantityDelivered: 0,
    reorderLevel: 10,
    photoUrl: '',
    date: new Date().toISOString().split('T')[0],
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [editPhotoFile, setEditPhotoFile] = useState(null);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoToShow, setPhotoToShow] = useState(null);

  const openPhoto = (photoUrl) => {
    if (!photoUrl) return;
    setPhotoToShow(photoUrl);
    setShowPhotoModal(true);
  };

  const [transactionData, setTransactionData] = useState({
    type: 'IN',
    quantity: 0,
    remarks: '',
    requestedBy: '',
  });

  const [orderData, setOrderData] = useState({
    quantityRequested: 0,
    dateRequested: new Date().toISOString().split('T')[0],
  });

  const [editFormData, setEditFormData] = useState({
    itemName: '',
    category: '',
    reorderLevel: 10,
    photoUrl: '',
    actualQuantity: 0,
    financeProcessing: false,
  });

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const response = await inventoryAPI.getAll();
      setItems(Array.isArray(response.data.data) ? response.data.data : []);
    } catch (error) {
      toast.error('Failed to fetch inventory');
      console.error(error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  // Auto-generate item code based on category
  const generateItemCode = (category) => {
    const categoryMap = {
      'Electro Mech': 'EM',
      'AC Tech': 'AC',
      'Kitchen Tech': 'KT',
      'AV Tech': 'AV',
      'Plant Tech': 'PT',
      'Plumber': 'PL',
      'Painter': 'PA',
    };

    const prefix = categoryMap[category] || 'XX';
    
    // Get items with same category prefix
    const itemsWithPrefix = items.filter((item) => item.itemCode.startsWith(prefix));
    
    // Extract numbers and find the highest
    const numbers = itemsWithPrefix
      .map((item) => {
        const num = parseInt(item.itemCode.substring(3)); // Skip "XX-"
        return isNaN(num) ? 0 : num;
      })
      .sort((a, b) => b - a);
    
    const nextNumber = (numbers[0] || 0) + 1;
    return `${prefix}-${String(nextNumber).padStart(3, '0')}`;
  };

  // Handle category change - auto-generate code
  const handleCategoryChange = (e) => {
    const value = e.target.value;
    console.log('Category changed to:', value);
    setAddFormData({
      ...addFormData,
      category: value,
      itemCode: generateItemCode(value),
    });
  };

  const handleAddItem = async () => {
    if (!addFormData.itemCode || !addFormData.itemName || !addFormData.category) {
      toast.error('Please fill all required fields (Item Code, Name, Category)');
      return;
    }
    
    if (addFormData.reorderLevel <= 0) {
      toast.error('Reorder Level must be greater than 0');
      return;
    }

    try {
      let response;
      if (photoFile) {
        const form = new FormData();
        form.append('itemCode', addFormData.itemCode);
        form.append('itemName', addFormData.itemName);
        form.append('category', addFormData.category);
        form.append('quantityDelivered', String(addFormData.quantityDelivered));
        form.append('reorderLevel', String(addFormData.reorderLevel));
        form.append('date', addFormData.date);
        form.append('photo', photoFile);
        response = await inventoryAPI.createWithPhoto(form);
      } else {
        console.log('Sending to API:', addFormData);
        response = await inventoryAPI.create(addFormData);
      }
      console.log('API response:', response);
      toast.success('Inventory item added successfully');
      const newItemId = response?.data?.data?.id;
      setShowAddModal(false);
      setAddFormData({
        itemCode: '',
        itemName: '',
        category: '',
        quantityDelivered: 0,
        reorderLevel: 10,
        photoUrl: '',
        date: new Date().toISOString().split('T')[0],
      });
      setPhotoFile(null);
      await fetchItems();
      triggerRefresh(); // Refresh dashboard
      // Highlight the newly added item
      if (newItemId) {
        setHighlightedItemId(newItemId);
        setTimeout(() => setHighlightedItemId(null), 5000);
      }
    } catch (error) {
      console.error('Add item error:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to add item';
      console.error('Error details:', error.response?.data);
      toast.error(errorMsg);
    }
  };

  const handleDeleteItem = async (itemId, itemName) => {
    if (window.confirm(`Are you sure you want to delete "${itemName}"? This cannot be undone.`)) {
      try {
        await inventoryAPI.delete(itemId);
        toast.success(`Item "${itemName}" deleted successfully`);
        fetchItems();
        triggerRefresh(); // Refresh dashboard
      } catch (error) {
        console.error('Delete item error:', error);
        const errorMsg = error.response?.data?.message || error.message || 'Failed to delete item';
        toast.error(errorMsg);
      }
    }
  };

  const handleTransaction = async () => {
    if (!selectedItem || !transactionData.quantity || !transactionData.requestedBy) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      await transactionAPI.create({
        itemId: selectedItem.id,
        ...transactionData,
        date: new Date(),
      });
      toast.success(`Transaction ${transactionData.type} completed`);
      setShowTransactionModal(false);
      setTransactionData({ type: 'IN', quantity: 0, remarks: '', requestedBy: '' });
      setSelectedItem(null);
      fetchItems();
      triggerRefresh(); // Refresh dashboard
    } catch (error) {
      toast.error('Failed to process transaction');
    }
  };

  const handleOrderRequest = async () => {
    if (!selectedItem || !orderData.quantityRequested) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      await orderRequestAPI.create({
        itemId: selectedItem.id,
        ...orderData,
      });
      toast.success('Order request created');
      setShowOrderModal(false);
      setOrderData({ quantityRequested: 0, dateRequested: new Date().toISOString().split('T')[0] });
      setSelectedItem(null);
      fetchItems();
      triggerRefresh(); // Refresh dashboard
    } catch (error) {
      toast.error('Failed to create order request');
    }
  };

  const handlePrint = (filters = {}) => {
    if (!tableRef.current) return;
    
    const printWindow = window.open('', '', 'height=800,width=1200');
    const content = tableRef.current.innerHTML;
    
    const filterText = Object.entries(filters)
      .filter(([, v]) => v)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ') || 'None';
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Inventory Report</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: Arial, sans-serif; 
            padding: 20px; 
            background: white;
            color: #333;
          }
          h1 { text-align: center; color: #1f2937; margin-bottom: 10px; }
          .timestamp { text-align: center; color: #6b7280; font-size: 12px; margin-bottom: 10px; }
          .filters { text-align: center; color: #6b7280; font-size: 12px; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th { 
            background-color: #4f46e5; 
            color: white; 
            padding: 12px; 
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
          @media print {
            body { padding: 10px; }
            table { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <h1>Inventory Report</h1>
        <div class="timestamp">Generated on ${new Date().toLocaleString()}</div>
        <div class="filters">Filters: ${filterText}</div>
        ${content}
      </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 250);
  };

  const handleDownloadPDF = (filters = {}) => {
    if (!tableRef.current) return;
    
    const html2pdf = window.html2pdf;
    if (!html2pdf) {
      toast.error('PDF library not loaded');
      return;
    }

    const element = tableRef.current;
    const options = {
      margin: 10,
      filename: `inventory-${new Date().getTime()}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, allowTaint: true },
      jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4' },
    };

    html2pdf().set(options).from(element).save().catch(err => {
      console.error('PDF generation error:', err);
      toast.error('Failed to generate PDF');
    });
  };

  let displayItems = [...items];

  if (search) {
    displayItems = displayItems.filter(
      (item) =>
        item.itemName.toLowerCase().includes(search.toLowerCase()) ||
        item.itemCode.toLowerCase().includes(search.toLowerCase())
    );
  }

  if (filterCategory) {
    displayItems = displayItems.filter((item) => item.category === filterCategory);
  }

  // Stock status filter
  if (stockFilter === 'low-stock') {
    displayItems = displayItems.filter((item) => item.actualQuantity > 0 && item.actualQuantity <= item.reorderLevel);
  } else if (stockFilter === 'out-of-stock') {
    displayItems = displayItems.filter((item) => item.actualQuantity === 0);
  }

  if (sortBy === 'date-desc') {
    displayItems.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
  } else if (sortBy === 'date-asc') {
    displayItems.sort((a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date));
  } else if (sortBy === 'date-range') {
    // Filter by date range
    if (dateFrom) {
      displayItems = displayItems.filter(item => new Date(item.createdAt || item.date) >= new Date(dateFrom));
    }
    if (dateTo) {
      displayItems = displayItems.filter(item => new Date(item.createdAt || item.date) <= new Date(dateTo + 'T23:59:59'));
    }
    // Sort by newest first within range
    displayItems.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
  } else if (sortBy === 'name') {
    displayItems.sort((a, b) => a.itemName.localeCompare(b.itemName));
  } else if (sortBy === 'quantity') {
    displayItems.sort((a, b) => b.actualQuantity - a.actualQuantity);
  } else if (sortBy === 'quantity-asc') {
    displayItems.sort((a, b) => a.actualQuantity - b.actualQuantity);
  } else if (sortBy === 'code') {
    displayItems.sort((a, b) => a.itemCode.localeCompare(b.itemCode));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start md:items-center flex-col md:flex-row gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Inventory</h1>
        <div className="flex gap-2 flex-wrap w-full md:w-auto md:justify-end">
          <Button variant="primary" onClick={() => setShowAddModal(true)} className="w-full sm:w-auto">
            <Plus size={18} className="inline mr-2" />
            Add Item
          </Button>
          <Button variant="secondary" onClick={() => {
            setSelectedItem(null);
            setShowTransactionModal(true);
          }} className="w-full sm:w-auto">
            <Plus size={18} className="inline mr-2" />
            New Transaction
          </Button>
          <Button variant="secondary" onClick={() => {
            setSelectedItem(null);
            setShowOrderModal(true);
          }} className="w-full sm:w-auto">
            <Plus size={18} className="inline mr-2" />
            Order Request
          </Button>
          <Button variant="primary" onClick={() => setShowPrintModal(true)} className="w-full sm:w-auto">
            <Printer size={18} className="inline mr-2" />
            Print
          </Button>
          <Button variant="primary" onClick={() => setShowPrintModal(true)} className="w-full sm:w-auto">
            <Download size={18} className="inline mr-2" />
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Select
            label="Filter by Category"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            options={CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
          />
          <Select
            label="Stock Status"
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Items' },
              { value: 'low-stock', label: 'Low Stock' },
              { value: 'out-of-stock', label: 'Out of Stock' },
            ]}
          />
          <Select
            label="Sort by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            options={[
              { value: 'date-desc', label: 'Newest First' },
              { value: 'date-asc', label: 'Oldest First' },
              { value: 'date-range', label: 'Date Range (Custom)' },
              { value: 'name', label: 'Name' },
              { value: 'quantity', label: 'Quantity (High to Low)' },
              { value: 'quantity-asc', label: 'Quantity (Low to High)' },
              { value: 'code', label: 'Code' },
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

      {/* Inventory Table */}
      <div className="card overflow-x-auto" ref={tableRef}>
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : displayItems.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No items found</div>
        ) : (
          <table className="w-full text-xs sm:text-sm min-w-[760px] md:min-w-[980px]">
            <thead className="bg-gray-100 border-b border-gray-200">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Code</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Photo</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Name</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Category</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Quantity</th>
                  <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Reorder Level</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Finance</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Status</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayItems.map((item) => {
                let statusColor = '';
                let statusText = '';
                if (item.actualQuantity === 0) {
                  statusColor = 'bg-red-100 text-red-800';
                  statusText = 'Out of Stock';
                } else if (item.actualQuantity <= item.reorderLevel / 2) {
                  statusColor = 'bg-orange-100 text-orange-800';
                  statusText = 'Critical';
                } else if (item.actualQuantity <= item.reorderLevel) {
                  statusColor = 'bg-yellow-100 text-yellow-800';
                  statusText = 'Low';
                } else {
                  statusColor = 'bg-green-100 text-green-800';
                  statusText = 'Adequate';
                }

                return (
                  <tr key={item.id} className={`table-row border-b border-gray-200 transition-all duration-500 ${highlightedItemId === item.id ? 'bg-yellow-100 ring-2 ring-yellow-400' : ''}`}>
                    <td className="px-3 sm:px-6 py-4 font-medium">{item.itemCode}</td>
                    <td className="px-3 sm:px-6 py-4">
                      {item.photoUrl ? (
                        <img
                          src={withAuthToken(item.photoUrl)}
                          alt={item.itemName}
                          className="h-12 w-12 object-cover rounded cursor-pointer"
                          onClick={() => openPhoto(item.photoUrl)}
                        />
                      ) : (
                        <div className="h-12 w-12 bg-gray-100 rounded flex items-center justify-center text-xs text-gray-500">No Photo</div>
                      )}
                    </td>
                    <td className="px-3 sm:px-6 py-4">{item.itemName}</td>
                    <td className="px-3 sm:px-6 py-4">{item.category}</td>
                    <td className="px-3 sm:px-6 py-4 font-bold">{item.actualQuantity}</td>
                    <td className="px-3 sm:px-6 py-4">{item.reorderLevel}</td>
                    <td className="px-3 sm:px-6 py-4">
                      <input
                        type="checkbox"
                        checked={!!item.financeProcessing}
                        onChange={async (e) => {
                          try {
                            await inventoryAPI.update(item.id, { financeProcessing: e.target.checked });
                            toast.success('Updated');
                            fetchItems();
                            triggerRefresh();
                          } catch (err) {
                            toast.error('Failed to update finance status');
                          }
                        }}
                      />
                    </td>
                    <td className="px-6 py-4">
                      <span className={`status-badge ${statusColor}`}>{statusText}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setSelectedItem(item);
                          setShowTransactionModal(true);
                        }}
                      >
                        Transaction
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setSelectedItem(item);
                          setEditFormData({
                            itemName: item.itemName || '',
                            category: item.category || '',
                            reorderLevel: item.reorderLevel || 10,
                            photoUrl: item.photoUrl || '',
                            actualQuantity: item.actualQuantity || 0,
                            financeProcessing: !!item.financeProcessing,
                          });
                          setEditPhotoFile(null);
                          setShowEditModal(true);
                        }}
                      >
                        <Edit2 size={14} />
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleDeleteItem(item.id, item.itemName)}
                      >
                        Delete
                      </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Item Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Inventory Item"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Item Code</label>
            <input
              type="text"
              value={addFormData.itemCode}
              disabled
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
              placeholder="Auto-generated"
            />
            <p className="text-xs text-gray-500 mt-1">Automatically generated based on category</p>
          </div>
          <Input
            label="Item Name"
            placeholder="Enter item name"
            value={addFormData.itemName}
            onChange={(e) => setAddFormData({ ...addFormData, itemName: e.target.value })}
            required
          />
          <Select
            label="Category"
            value={addFormData.category}
            onChange={handleCategoryChange}
            options={CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
            required
          />
          <Input
            label="Initial Quantity Delivered"
            type="number"
            value={addFormData.quantityDelivered}
            onChange={(e) => setAddFormData({ ...addFormData, quantityDelivered: parseInt(e.target.value) || 0 })}
          />
          <Input
            label="Reorder Level"
            type="number"
            value={addFormData.reorderLevel}
            onChange={(e) => setAddFormData({ ...addFormData, reorderLevel: parseInt(e.target.value) || 0 })}
            required
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Photo</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files[0] || null)}
              className="w-full"
            />
            {photoFile && (
              <div className="mt-2">
                <img src={URL.createObjectURL(photoFile)} alt="preview" className="h-20 object-cover rounded" />
              </div>
            )}
          </div>
          <Input
            label="Date"
            type="date"
            value={addFormData.date}
            onChange={(e) => setAddFormData({ ...addFormData, date: e.target.value })}
          />
          <div className="flex gap-2 pt-4">
            <Button variant="primary" onClick={handleAddItem} className="flex-1">
              Add Item
            </Button>
            <Button variant="secondary" onClick={() => setShowAddModal(false)} className="flex-1">
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
      {/* Photo Viewer Modal */}
      <Modal
        isOpen={showPhotoModal}
        onClose={() => {
          setShowPhotoModal(false);
          setPhotoToShow(null);
        }}
        title="Item Photo"
      >
        <div className="py-4">
          {photoToShow ? (
            <img
              src={withAuthToken(photoToShow)}
              alt="Item Full"
              className="block mx-auto"
              style={{
                maxWidth: 'calc(100vw - 6rem)',
                maxHeight: 'calc(100vh - 8rem)',
                width: 'auto',
                height: 'auto',
              }}
            />
          ) : (
            <div className="text-center text-gray-500">No photo to display</div>
          )}
        </div>
      </Modal>

      {/* Transaction Modal */}
      <Modal
        isOpen={showTransactionModal}
        onClose={() => {
          setShowTransactionModal(false);
          setSelectedItem(null);
        }}
        title="New Transaction"
      >
        <div className="space-y-4">
          <Select
            label="Select Item"
            value={selectedItem?.id || ''}
            onChange={(e) => {
              const item = items.find((i) => i.id === e.target.value);
              setSelectedItem(item);
            }}
            options={items.map((item) => ({
              value: item.id,
              label: `${item.itemCode} - ${item.itemName}`,
            }))}
            required
          />
          <Select
            label="Transaction Type"
            value={transactionData.type}
            onChange={(e) => setTransactionData({ ...transactionData, type: e.target.value })}
            options={[
              { value: 'IN', label: 'IN (Delivery)' },
              { value: 'OUT', label: 'OUT (Dispatch)' },
            ]}
          />
          <Input
            label="Quantity"
            type="number"
            value={transactionData.quantity}
            onChange={(e) => setTransactionData({ ...transactionData, quantity: parseInt(e.target.value) || 0 })}
            required
          />
          <Input
            label="Requested By"
            placeholder="Enter name"
            value={transactionData.requestedBy}
            onChange={(e) => setTransactionData({ ...transactionData, requestedBy: e.target.value })}
            required
          />
          <Input
            label="Remarks"
            placeholder="Enter remarks"
            value={transactionData.remarks}
            onChange={(e) => setTransactionData({ ...transactionData, remarks: e.target.value })}
          />
          <div className="flex gap-2 pt-4">
            <Button variant="primary" onClick={handleTransaction} className="flex-1">
              Complete
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowTransactionModal(false);
                setSelectedItem(null);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Order Request Modal */}
      <Modal
        isOpen={showOrderModal}
        onClose={() => {
          setShowOrderModal(false);
          setSelectedItem(null);
        }}
        title="Create Order Request"
      >
        <div className="space-y-4">
          <Select
            label="Select Item"
            value={selectedItem?.id || ''}
            onChange={(e) => {
              const item = items.find((i) => i.id === e.target.value);
              setSelectedItem(item);
            }}
            options={items.map((item) => ({
              value: item.id,
              label: `${item.itemCode} - ${item.itemName}`,
            }))}
            required
          />
          <Input
            label="Quantity Requested"
            type="number"
            value={orderData.quantityRequested}
            onChange={(e) => setOrderData({ ...orderData, quantityRequested: parseInt(e.target.value) || 0 })}
            required
          />
          <Input
            label="Date Requested"
            type="date"
            value={orderData.dateRequested}
            onChange={(e) => setOrderData({ ...orderData, dateRequested: e.target.value })}
          />
          <div className="flex gap-2 pt-4">
            <Button variant="primary" onClick={handleOrderRequest} className="flex-1">
              Create Order
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowOrderModal(false);
                setSelectedItem(null);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
      {/* Edit Item Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedItem(null);
        }}
        title={`Edit Item ${selectedItem?.itemCode || ''}`}
      >
        <div className="space-y-4">
          <Input
            label="Item Name"
            value={editFormData.itemName}
            onChange={(e) => setEditFormData({ ...editFormData, itemName: e.target.value })}
          />
          <Select
            label="Category"
            value={editFormData.category}
            onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
            options={CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
          />
          <Input
            label="Reorder Level"
            type="number"
            value={editFormData.reorderLevel}
            onChange={(e) => setEditFormData({ ...editFormData, reorderLevel: parseInt(e.target.value) || 0 })}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Photo</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setEditPhotoFile(e.target.files[0] || null)}
              className="w-full"
            />
            {editPhotoFile ? (
              <div className="mt-2">
                <img src={URL.createObjectURL(editPhotoFile)} alt="preview" className="h-20 object-cover rounded" />
              </div>
            ) : editFormData.photoUrl ? (
              <div className="mt-2">
                <img src={withAuthToken(editFormData.photoUrl)} alt="current" className="h-20 object-cover rounded" />
              </div>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <input
              id="financeProcessing"
              type="checkbox"
              checked={!!editFormData.financeProcessing}
              onChange={(e) => setEditFormData({ ...editFormData, financeProcessing: e.target.checked })}
            />
            <label htmlFor="financeProcessing">Being processed in finance</label>
          </div>
          <div className="flex gap-2 pt-4">
            <Button
              variant="primary"
              onClick={async () => {
                try {
                  if (!selectedItem) return;
                  let response;
                  if (editPhotoFile) {
                    const form = new FormData();
                    form.append('itemName', editFormData.itemName);
                    form.append('category', editFormData.category);
                    form.append('reorderLevel', String(editFormData.reorderLevel));
                    form.append('financeProcessing', String(editFormData.financeProcessing));
                    form.append('actualQuantity', String(editFormData.actualQuantity || 0));
                    form.append('photo', editPhotoFile);
                    response = await inventoryAPI.updateWithPhoto(selectedItem.id, form);
                  } else {
                    response = await inventoryAPI.update(selectedItem.id, editFormData);
                  }
                  toast.success('Item updated');
                  const editedItemId = selectedItem.id;
                  setShowEditModal(false);
                  setSelectedItem(null);
                  await fetchItems();
                  triggerRefresh();
                  // Highlight the edited item
                  setHighlightedItemId(editedItemId);
                  setTimeout(() => setHighlightedItemId(null), 5000);
                } catch (err) {
                  console.error('Update error', err);
                  toast.error('Failed to update item');
                }
              }}
            >
              Save
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowEditModal(false);
                setSelectedItem(null);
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
        title="Inventory"
        onPrint={(filters) => {
          handlePrint(filters);
          setShowPrintModal(false);
        }}
        onDownloadPDF={(filters) => {
          handleDownloadPDF(filters);
          setShowPrintModal(false);
        }}
        categories={CATEGORIES}
        filterOptions={{}}
      />
    </div>
  );
}

export default Inventory;
