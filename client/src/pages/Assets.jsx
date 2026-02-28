import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Printer, Download } from 'lucide-react';
import Modal from '../components/Modal';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import PrintOptionsModal from '../components/PrintOptionsModal';
import { assetBorrowedAPI, inventoryAPI, assetsAPI } from '../api/client';
import { useRefresh } from '../context/RefreshContext';

function Assets() {
  const [assets, setAssets] = useState([]); // borrowed assets
  const [assetMasters, setAssetMasters] = useState([]); // master asset list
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

  const [showAddAssetModal, setShowAddAssetModal] = useState(false);
  const [showBorrowModal, setShowBorrowModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showEditAssetModal, setShowEditAssetModal] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [inventoryItems, setInventoryItems] = useState([]);

  const [addAssetData, setAddAssetData] = useState({
    itemCode: '',
    itemName: '',
    quantity: 0,
  });

  const [editAssetData, setEditAssetData] = useState({
    itemCode: '',
    itemName: '',
    quantity: 0,
  });

  const [borrowData, setBorrowData] = useState({
    assetId: '',
    quantity: 0,
    timeBorrowed: '',
    borrowerName: '',
    departmentName: '',
  });

  const [returnData, setReturnData] = useState({
    dateReturned: new Date().toISOString().split('T')[0],
    timeReturned: '',
    returnedBy: '',
  });

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      setLoading(true);
      const [borrowedResponse, mastersResponse] = await Promise.all([
        assetBorrowedAPI.getAll(),
        assetsAPI.getAll(),
      ]);
      setAssets(Array.isArray(borrowedResponse.data.data) ? borrowedResponse.data.data : []);
      const masters = Array.isArray(mastersResponse.data.data) ? mastersResponse.data.data : [];
      setAssetMasters(masters);
      setInventoryItems(masters);
    } catch (error) {
      toast.error('Failed to fetch assets');
      console.error(error);
      setAssets([]);
      setInventoryItems([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBorrowAsset = async () => {
    if (!borrowData.assetId || borrowData.quantity <= 0 || !borrowData.borrowerName) {
      toast.error('Please select an asset and fill in all required fields');
      return;
    }

    try {
      // Get the selected asset details from master list
      const asset = assetMasters.find(a => a.id === borrowData.assetId || a.id === parseInt(borrowData.assetId));
      if (!asset) {
        toast.error('Asset not found');
        return;
      }

      // Create borrow record with asset details
      await assetBorrowedAPI.create({
        itemCode: asset.itemCode,
        itemName: asset.itemName,
        quantity: borrowData.quantity,
        timeBorrowed: borrowData.timeBorrowed,
        borrowerName: borrowData.borrowerName,
        departmentName: borrowData.departmentName,
      });
      toast.success('Asset borrowed successfully');
      setShowBorrowModal(false);
      setBorrowData({
        assetId: '',
        quantity: 0,
        timeBorrowed: '',
        borrowerName: '',
        departmentName: '',
      });
      await fetchAssets();
      triggerRefresh(); // Refresh dashboard
      // Highlight the newly borrowed asset (most recent)
      const response = await assetBorrowedAPI.getAll();
      const borrowedAssets = Array.isArray(response.data.data) ? response.data.data : [];
      if (borrowedAssets.length > 0) {
        const newestBorrow = borrowedAssets.sort((a, b) => new Date(b.dateBorrowed) - new Date(a.dateBorrowed))[0];
        setHighlightedItemId(newestBorrow.id);
        setTimeout(() => setHighlightedItemId(null), 5000);
      }
    } catch (error) {
      toast.error('Failed to borrow asset');
    }
  };

  const handleReturnAsset = async () => {
    if (!returnData.timeReturned || !returnData.returnedBy) {
      toast.error('Please enter return time and who returned the asset');
      return;
    }

    try {
      const returnedId = selectedAsset.id;
      await assetBorrowedAPI.return(selectedAsset.id, returnData);
      toast.success('Asset returned successfully');
      setShowReturnModal(false);
      setSelectedAsset(null);
      setReturnData({
        dateReturned: new Date().toISOString().split('T')[0],
        timeReturned: '',
        returnedBy: '',
      });
      await fetchAssets();
      triggerRefresh(); // Refresh dashboard
      // Highlight the returned asset
      setHighlightedItemId(returnedId);
      setTimeout(() => setHighlightedItemId(null), 5000);
    } catch (error) {
      toast.error('Failed to return asset');
    }
  };

  const handleAddAsset = async () => {
    if (!addAssetData.itemCode || !addAssetData.itemName || addAssetData.quantity <= 0) {
      toast.error('Please fill in all fields with valid data');
      return;
    }

    try {
      const response = await assetsAPI.create({
          itemCode: addAssetData.itemCode,
          itemName: addAssetData.itemName,
          quantity: addAssetData.quantity,
        });

        if (response.data.success) {
          toast.success('Asset added successfully');
          const newAssetId = response.data.data?.id;
          setShowAddAssetModal(false);
          setAddAssetData({ itemCode: '', itemName: '', quantity: 0 });
          await fetchAssets();
          triggerRefresh();
          // Highlight the newly added asset
          if (newAssetId) {
            setHighlightedItemId(newAssetId);
            setTimeout(() => setHighlightedItemId(null), 5000);
          }
        }
    } catch (error) {
      toast.error('Failed to add asset: ' + (error.response?.data?.message || error.message));
    }
  };

  const openAddAssetModal = () => {
    // Auto-generate asset code
    const maxCode = assetMasters
      .filter(a => a.itemCode && a.itemCode.startsWith('AST'))
      .map(a => parseInt(a.itemCode.replace('AST', '')))
      .reduce((max, num) => Math.max(max, num), 0);
    const newCode = `AST${String(maxCode + 1).padStart(3, '0')}`;
    
    setAddAssetData({ itemCode: newCode, itemName: '', quantity: 0 });
    setShowAddAssetModal(true);
  };

  const openEditAssetModal = (item) => {
    setEditAssetData({
      id: item.id,
      itemCode: item.itemCode || '',
      itemName: item.itemName || '',
      quantity: item.quantity || 0,
    });
    setSelectedAsset(item);
    setShowEditAssetModal(true);
  };

  const handleUpdateAsset = async () => {
    if (!editAssetData.itemName || editAssetData.quantity < 0) {
      toast.error('Please provide valid name and quantity');
      return;
    }

    try {
      const payload = {
        itemName: editAssetData.itemName,
        quantity: editAssetData.quantity,
      };
      const editedId = editAssetData.id;
      await assetsAPI.update(editAssetData.id, payload);
      toast.success('Asset updated');
      setShowEditAssetModal(false);
      setSelectedAsset(null);
      setEditAssetData({ itemCode: '', itemName: '', quantity: 0 });
      await fetchAssets();
      triggerRefresh();
      // Highlight the edited asset
      setHighlightedItemId(editedId);
      setTimeout(() => setHighlightedItemId(null), 5000);
    } catch (error) {
      toast.error('Failed to update asset');
      console.error(error);
    }
  };

  const handleDeleteAsset = async (id) => {
    if (!window.confirm('Delete this asset? This action cannot be undone.')) return;
    try {
      await assetsAPI.delete(id);
      toast.success('Asset deleted');
      fetchAssets();
      triggerRefresh();
    } catch (error) {
      toast.error('Failed to delete asset');
      console.error(error);
    }
  };

  let displayAssets = [...assets];

  if (search) {
    displayAssets = displayAssets.filter(
      (asset) =>
        asset.itemName.toLowerCase().includes(search.toLowerCase()) ||
        asset.itemCode.toLowerCase().includes(search.toLowerCase()) ||
        asset.borrowerName.toLowerCase().includes(search.toLowerCase())
    );
  }

  if (filterStatus) {
    displayAssets = displayAssets.filter((asset) => asset.returnedStatus === filterStatus);
  }

  // Sorting
  if (sortBy === 'date-desc') {
    displayAssets.sort((a, b) => new Date(b.dateBorrowed) - new Date(a.dateBorrowed));
  } else if (sortBy === 'date-asc') {
    displayAssets.sort((a, b) => new Date(a.dateBorrowed) - new Date(b.dateBorrowed));
  } else if (sortBy === 'date-range') {
    // Filter by date range
    if (dateFrom) {
      displayAssets = displayAssets.filter(a => new Date(a.dateBorrowed) >= new Date(dateFrom));
    }
    if (dateTo) {
      displayAssets = displayAssets.filter(a => new Date(a.dateBorrowed) <= new Date(dateTo + 'T23:59:59'));
    }
    displayAssets.sort((a, b) => new Date(b.dateBorrowed) - new Date(a.dateBorrowed));
  } else if (sortBy === 'item-name') {
    displayAssets.sort((a, b) => a.itemName.localeCompare(b.itemName));
  } else if (sortBy === 'quantity-high') {
    displayAssets.sort((a, b) => b.quantity - a.quantity);
  } else if (sortBy === 'quantity-low') {
    displayAssets.sort((a, b) => a.quantity - b.quantity);
  }

  const handlePrint = (filters = {}) => {
    if (!tableRef.current) return;
    const printWindow = window.open('', '', 'height=800,width=1200');
    const content = tableRef.current.innerHTML;
    printWindow.document.write(`<!DOCTYPE html><html><head><title>Assets Report</title><style>
      body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
      h1 { text-align: center; margin-bottom: 10px; }
      .timestamp { text-align: center; color: #666; font-size: 12px; margin-bottom: 20px; }
      table { width: 100%; border-collapse: collapse; }
      th { background-color: #4f46e5; color: white; padding: 12px; text-align: left; }
      td { border: 1px solid #ddd; padding: 10px; }
      tr:nth-child(even) { background-color: #f9f9f9; }
      .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
    </style></head><body>
      <h1>Assets Report</h1>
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
    const options = { margin: 10, filename: `assets-${new Date().getTime()}.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4' } };
    html2pdf().set(options).from(tableRef.current).save().catch(err => toast.error('Failed to generate PDF'));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-col sm:flex-row gap-4">
        <h1 className="text-3xl font-bold text-gray-900">Asset Management</h1>
        <div className="flex gap-2 flex-wrap">
          <Button variant="primary" onClick={openAddAssetModal}>
            <Plus size={18} className="inline mr-2" />
            Add Asset
          </Button>
          <Button variant="primary" onClick={() => setShowBorrowModal(true)}>
            <Plus size={18} className="inline mr-2" />
            Borrow Asset
          </Button>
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
          placeholder="Search by item name, code, or borrower..."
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
            <option value="Pending">Pending (Not Returned)</option>
            <option value="Returned">Returned</option>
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

      {/* Inventory (All Assets) Table */}
      <div className="card overflow-x-auto mb-6">
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : inventoryItems.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No inventory assets found</div>
        ) : (
          <table className="w-full text-xs sm:text-sm min-w-[620px] md:min-w-[700px]">
            <thead className="bg-gray-100 border-b border-gray-200">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Code</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Name</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Quantity</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Reorder Level</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Action</th>
              </tr>
            </thead>
            <tbody>
              {inventoryItems.map((item) => (
                <tr key={item.id} className={`table-row border-b border-gray-200 transition-all duration-500 ${highlightedItemId === item.id ? 'bg-yellow-100 ring-2 ring-yellow-400' : ''}`}>
                  <td className="px-3 sm:px-6 py-4 font-medium">{item.itemCode}</td>
                  <td className="px-3 sm:px-6 py-4">{item.itemName}</td>
                  <td className="px-3 sm:px-6 py-4">{item.quantity}</td>
                  <td className="px-3 sm:px-6 py-4">{item.reorderLevel ?? '-'}</td>
                  <td className="px-3 sm:px-6 py-4">
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => openEditAssetModal(item)}>
                        <Edit2 size={16} />
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => handleDeleteAsset(item.id)}>
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Assets Table */}
      <div className="card overflow-x-auto" ref={tableRef}>
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : displayAssets.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No assets found</div>
        ) : (
          <table className="w-full text-xs sm:text-sm min-w-[760px] md:min-w-[1100px]">
            <thead className="bg-gray-100 border-b border-gray-200">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Code</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Name</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Quantity</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Borrower</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Department</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Borrowed Date</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Status</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Returned By</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Action</th>
              </tr>
            </thead>
            <tbody>
              {displayAssets.map((asset) => (
                <tr key={asset.id} className={`table-row border-b border-gray-200 transition-all duration-500 ${highlightedItemId === asset.id ? 'bg-yellow-100 ring-2 ring-yellow-400' : ''}`}>
                  <td className="px-3 sm:px-6 py-4 font-medium">{asset.itemCode}</td>
                  <td className="px-3 sm:px-6 py-4">{asset.itemName}</td>
                  <td className="px-3 sm:px-6 py-4">{asset.quantity}</td>
                  <td className="px-3 sm:px-6 py-4">{asset.borrowerName}</td>
                  <td className="px-3 sm:px-6 py-4">{asset.departmentName}</td>
                  <td className="px-3 sm:px-6 py-4">{new Date(asset.dateBorrowed).toLocaleDateString()}</td>
                  <td className="px-3 sm:px-6 py-4">
                    <span className={`status-badge ${
                      asset.returnedStatus === 'Returned'
                        ? 'status-completed'
                        : 'status-pending'
                    }`}>
                      {asset.returnedStatus}
                    </span>
                  </td>
                  <td className="px-3 sm:px-6 py-4">{asset.returnedBy || '-'}</td>
                  <td className="px-6 py-4">
                    {asset.returnedStatus === 'Pending' && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setSelectedAsset(asset);
                          setShowReturnModal(true);
                        }}
                      >
                        Return
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Asset Modal */}
      <Modal
        isOpen={showAddAssetModal}
        onClose={() => setShowAddAssetModal(false)}
        title="Add New Asset"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Item Code <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={addAssetData.itemCode}
                disabled
                className="input bg-gray-100 flex-1"
                placeholder="Auto-generated"
              />
              <Button
                variant="secondary"
                onClick={() => {
                  const maxCode = assets
                    .filter(a => a.itemCode && a.itemCode.startsWith('AST'))
                    .map(a => parseInt(a.itemCode.replace('AST', '')))
                    .reduce((max, num) => Math.max(max, num), 0);
                  const newCode = `AST${String(maxCode + 1).padStart(3, '0')}`;
                  setAddAssetData({ ...addAssetData, itemCode: newCode });
                }}
                size="sm"
              >
                Regenerate
              </Button>
            </div>
          </div>
          <Input
            label="Item Name"
            placeholder="Enter asset name"
            value={addAssetData.itemName}
            onChange={(e) => setAddAssetData({ ...addAssetData, itemName: e.target.value })}
            required
          />
          <Input
            label="Quantity"
            type="number"
            value={addAssetData.quantity}
            onChange={(e) => setAddAssetData({ ...addAssetData, quantity: parseInt(e.target.value) || 0 })}
            required
          />
          <div className="flex gap-2 pt-4">
            <Button variant="primary" onClick={handleAddAsset} className="flex-1">
              Add Asset
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowAddAssetModal(false)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Asset Modal */}
      <Modal
        isOpen={showEditAssetModal}
        onClose={() => {
          setShowEditAssetModal(false);
          setSelectedAsset(null);
        }}
        title={`Edit Asset - ${editAssetData.itemCode}`}
      >
        <div className="space-y-4">
          <Input
            label="Item Code"
            value={editAssetData.itemCode}
            disabled
          />
          <Input
            label="Item Name"
            value={editAssetData.itemName}
            onChange={(e) => setEditAssetData({ ...editAssetData, itemName: e.target.value })}
            required
          />
          <Input
            label="Quantity"
            type="number"
            value={editAssetData.quantity}
            onChange={(e) => setEditAssetData({ ...editAssetData, quantity: parseInt(e.target.value) || 0 })}
            required
          />
          <div className="flex gap-2 pt-4">
            <Button variant="primary" onClick={handleUpdateAsset} className="flex-1">
              Save Changes
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowEditAssetModal(false);
                setSelectedAsset(null);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Borrow Modal */}
      <Modal
        isOpen={showBorrowModal}
        onClose={() => setShowBorrowModal(false)}
        title="Borrow Asset"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select Asset <span className="text-red-500">*</span>
            </label>
            <select
              value={borrowData.assetId}
              onChange={(e) => setBorrowData({ ...borrowData, assetId: e.target.value })}
              className="input w-full"
              required
            >
              <option value="">Choose an asset...</option>
              {assetMasters.map(asset => (
                  <option key={asset.id} value={asset.id}>
                    {asset.itemCode} - {asset.itemName}
                  </option>
                ))}
            </select>
          </div>
          <Input
            label="Quantity"
            type="number"
            value={borrowData.quantity}
            onChange={(e) => setBorrowData({ ...borrowData, quantity: parseInt(e.target.value) || 0 })}
            required
          />
          <Input
            label="Time Borrowed"
            type="time"
            value={borrowData.timeBorrowed}
            onChange={(e) => setBorrowData({ ...borrowData, timeBorrowed: e.target.value })}
            required
          />
          <Input
            label="Borrower Name"
            placeholder="Enter borrower name"
            value={borrowData.borrowerName}
            onChange={(e) => setBorrowData({ ...borrowData, borrowerName: e.target.value })}
            required
          />
          <Input
            label="Department Name"
            placeholder="Enter department name"
            value={borrowData.departmentName}
            onChange={(e) => setBorrowData({ ...borrowData, departmentName: e.target.value })}
          />
          <div className="flex gap-2 pt-4">
            <Button variant="primary" onClick={handleBorrowAsset} className="flex-1">
              Record Borrow
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowBorrowModal(false)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Return Modal */}
      <Modal
        isOpen={showReturnModal}
        onClose={() => {
          setShowReturnModal(false);
          setSelectedAsset(null);
        }}
        title={`Return Asset - ${selectedAsset?.itemCode}`}
      >
        <div className="space-y-4">
          <div className="bg-blue-50 p-3 rounded">
            <p className="text-sm text-gray-700">
              Borrowed on: <span className="font-bold">
                {selectedAsset && new Date(selectedAsset.dateBorrowed).toLocaleDateString()}
              </span>
            </p>
          </div>
          <Input
            label="Return Date"
            type="date"
            value={returnData.dateReturned}
            onChange={(e) => setReturnData({ ...returnData, dateReturned: e.target.value })}
          />
          <Input
            label="Return Time"
            type="time"
            value={returnData.timeReturned}
            onChange={(e) => setReturnData({ ...returnData, timeReturned: e.target.value })}
            required
          />
          <Input
            label="Returned By"
            placeholder="Enter name of person returning the asset"
            value={returnData.returnedBy}
            onChange={(e) => setReturnData({ ...returnData, returnedBy: e.target.value })}
            required
          />
          <div className="flex gap-2 pt-4">
            <Button variant="primary" onClick={handleReturnAsset} className="flex-1">
              Confirm Return
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowReturnModal(false);
                setSelectedAsset(null);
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
        title="Assets"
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

export default Assets;
