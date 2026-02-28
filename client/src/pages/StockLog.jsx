import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Printer, Download } from 'lucide-react';
import Modal from '../components/Modal';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import PrintOptionsModal from '../components/PrintOptionsModal';
import { transactionAPI } from '../api/client';
import { useRefresh } from '../context/RefreshContext';

function StockLog() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const { triggerRefresh } = useRefresh();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [highlightedItemId, setHighlightedItemId] = useState(null);
  const tableRef = useRef(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [editData, setEditData] = useState({
    remarks: '',
    quantity: 0,
  });

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const response = await transactionAPI.getAll();
      setTransactions(Array.isArray(response.data.data) ? response.data.data : []);
    } catch (error) {
      toast.error('Failed to fetch stock log');
      console.error(error);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEditTransaction = async () => {
    try {
      const editedId = selectedTransaction.id;
      await transactionAPI.update(selectedTransaction.id, editData);
      toast.success('Transaction updated successfully');
      setShowEditModal(false);
      setSelectedTransaction(null);
      await fetchTransactions();
      triggerRefresh(); // Refresh dashboard
      // Highlight the edited item
      setHighlightedItemId(editedId);
      setTimeout(() => setHighlightedItemId(null), 5000);
    } catch (error) {
      toast.error('Failed to update transaction');
    }
  };

  const handleDeleteTransaction = async (id) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      try {
        await transactionAPI.delete(id);
        toast.success('Transaction deleted successfully');
        fetchTransactions();
        triggerRefresh(); // Refresh dashboard
      } catch (error) {
        toast.error('Failed to delete transaction');
      }
    }
  };

  let displayTransactions = [...transactions];

  if (search) {
    displayTransactions = displayTransactions.filter(
      (transaction) =>
        transaction.item.itemName.toLowerCase().includes(search.toLowerCase()) ||
        transaction.item.itemCode.toLowerCase().includes(search.toLowerCase()) ||
        (transaction.remarks && transaction.remarks.toLowerCase().includes(search.toLowerCase()))
    );
  }

  if (filterType) {
    displayTransactions = displayTransactions.filter((transaction) => transaction.type === filterType);
  }

  // Sorting
  if (sortBy === 'date-desc') {
    displayTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
  } else if (sortBy === 'date-asc') {
    displayTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));
  } else if (sortBy === 'date-range') {
    // Filter by date range
    if (dateFrom) {
      displayTransactions = displayTransactions.filter(t => new Date(t.date) >= new Date(dateFrom));
    }
    if (dateTo) {
      displayTransactions = displayTransactions.filter(t => new Date(t.date) <= new Date(dateTo + 'T23:59:59'));
    }
    displayTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
  } else if (sortBy === 'item-name') {
    displayTransactions.sort((a, b) => a.item.itemName.localeCompare(b.item.itemName));
  } else if (sortBy === 'quantity-high') {
    displayTransactions.sort((a, b) => b.quantity - a.quantity);
  } else if (sortBy === 'quantity-low') {
    displayTransactions.sort((a, b) => a.quantity - b.quantity);
  }

  const handlePrint = (filters = {}) => {
    if (!tableRef.current) return;
    const printWindow = window.open('', '', 'height=800,width=1200');
    const content = tableRef.current.innerHTML;
    printWindow.document.write(`<!DOCTYPE html><html><head><title>Stock Log Report</title><style>
      body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
      h1 { text-align: center; margin-bottom: 10px; }
      .timestamp { text-align: center; color: #666; font-size: 12px; margin-bottom: 20px; }
      table { width: 100%; border-collapse: collapse; }
      th { background-color: #4f46e5; color: white; padding: 12px; text-align: left; }
      td { border: 1px solid #ddd; padding: 10px; }
      tr:nth-child(even) { background-color: #f9f9f9; }
      .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
      .badge-green { background-color: #d1fae5; color: #065f46; }
      .badge-red { background-color: #fee2e2; color: #991b1b; }
    </style></head><body>
      <h1>Stock Log Report</h1>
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
    const options = { margin: 10, filename: `stocklog-${new Date().getTime()}.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4' } };
    html2pdf().set(options).from(tableRef.current).save().catch(err => toast.error('Failed to generate PDF'));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-col sm:flex-row gap-4">
        <h1 className="text-3xl font-bold text-gray-900">Stock Log</h1>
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
          placeholder="Search by item name, code, or remarks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="input"
          >
            <option value="">All Transactions</option>
            <option value="IN">IN (Inbound)</option>
            <option value="OUT">OUT (Outbound)</option>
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

      {/* Stock Log Table */}
      <div className="card overflow-x-auto" ref={tableRef}>
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : displayTransactions.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No transactions found</div>
        ) : (
          <table className="w-full text-xs sm:text-sm min-w-[760px] md:min-w-[980px]">
            <thead className="bg-gray-100 border-b border-gray-200">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Code</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Item Name</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Type</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Quantity</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Date</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Requested By</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Remarks</th>
                <th className="px-3 sm:px-6 py-3 text-left font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayTransactions.map((transaction) => (
                <tr key={transaction.id} className={`table-row border-b border-gray-200 transition-all duration-500 ${highlightedItemId === transaction.id ? 'bg-yellow-100 ring-2 ring-yellow-400' : ''}`}>
                  <td className="px-3 sm:px-6 py-4 font-medium">{transaction.item.itemCode}</td>
                  <td className="px-3 sm:px-6 py-4">{transaction.item.itemName}</td>
                  <td className="px-3 sm:px-6 py-4">
                    <span className={`status-badge ${
                      transaction.type === 'IN'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {transaction.type}
                    </span>
                  </td>
                  <td className="px-3 sm:px-6 py-4">{transaction.quantity}</td>
                  <td className="px-3 sm:px-6 py-4">{new Date(transaction.date).toLocaleDateString()}</td>
                  <td className="px-3 sm:px-6 py-4">{transaction.requestedBy}</td>
                  <td className="px-3 sm:px-6 py-4">{transaction.remarks || '-'}</td>
                  <td className="px-3 sm:px-6 py-4 flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setSelectedTransaction(transaction);
                        setEditData({ 
                          remarks: transaction.remarks || '',
                          quantity: transaction.quantity,
                        });
                        setShowEditModal(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDeleteTransaction(transaction.id)}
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
          setSelectedTransaction(null);
        }}
        title={`Edit Transaction - ${selectedTransaction?.item.itemCode}`}
      >
        <div className="space-y-4">
          <div className="bg-gray-100 p-3 rounded">
            <p className="text-sm text-gray-700">
              Type: <span className="font-bold">{selectedTransaction?.type}</span>
            </p>
          </div>
          <Input
            label="Quantity"
            type="number"
            placeholder="Enter quantity..."
            value={editData.quantity}
            onChange={(e) => setEditData({ ...editData, quantity: parseInt(e.target.value) || 0 })}
            required
          />
          <Input
            label="Remarks"
            placeholder="Enter remarks..."
            value={editData.remarks}
            onChange={(e) => setEditData({ ...editData, remarks: e.target.value })}
          />
          <div className="flex gap-2 pt-4">
            <Button variant="primary" onClick={handleEditTransaction} className="flex-1">
              Save Changes
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowEditModal(false);
                setSelectedTransaction(null);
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
        title="Stock Log"
        onPrint={(filters) => {
          handlePrint(filters);
          setShowPrintModal(false);
        }}
        onDownloadPDF={(filters) => {
          handleDownloadPDF(filters);
          setShowPrintModal(false);
        }}
        filterOptions={{
          type: {
            type: 'select',
            label: 'Filter by Type',
            items: [
              { value: '', label: 'All' },
              { value: 'IN', label: 'IN (Inbound)' },
              { value: 'OUT', label: 'OUT (Outbound)' }
            ]
          }
        }}
      />
    </div>
  );
}

export default StockLog;
