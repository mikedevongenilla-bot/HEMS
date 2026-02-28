import React, { useState } from 'react';
import Modal from './Modal';
import Button from './Button';
import Input from './Input';
import Select from './Select';
import { Download, Printer, FileText } from 'lucide-react';

export function PrintOptionsModal({
  isOpen,
  onClose,
  title,
  onPrint,
  onDownloadPDF,
  filterOptions = {},
  categories = [],
}) {
  const [filters, setFilters] = useState({});
  const [sortBy, setSortBy] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  const handlePrint = () => {
    const exportFilters = {
      ...filters,
      sortBy,
      dateFrom: sortBy === 'date-range' ? dateFrom : '',
      dateTo: sortBy === 'date-range' ? dateTo : '',
      category: filterCategory,
    };
    onPrint(exportFilters);
    resetFilters();
    onClose();
  };

  const handleDownloadPDF = () => {
    const exportFilters = {
      ...filters,
      sortBy,
      dateFrom: sortBy === 'date-range' ? dateFrom : '',
      dateTo: sortBy === 'date-range' ? dateTo : '',
      category: filterCategory,
    };
    onDownloadPDF(exportFilters);
    resetFilters();
    onClose();
  };

  const resetFilters = () => {
    setFilters({});
    setSortBy('');
    setDateFrom('');
    setDateTo('');
    setFilterCategory('');
  };

  const handleClose = () => {
    resetFilters();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={`Export ${title}`}>
      <div className="space-y-5">
        <div className="flex items-center gap-3 p-4 bg-orange-50 rounded-xl border border-orange-100">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{
            background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)'
          }}>
            <FileText className="text-white" size={18} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-800">Generate Report</p>
            <p className="text-xs text-slate-500">Select options for your report</p>
          </div>
        </div>

        {/* Category Filter */}
        {categories.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Category</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="input w-full"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        )}

        {/* Sort By - with Date Range option */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Sort by</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="input w-full"
          >
            <option value="">Select an option</option>
            <option value="name">Name (A-Z)</option>
            <option value="name-desc">Name (Z-A)</option>
            <option value="date-desc">Latest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="quantity-high">Quantity (High to Low)</option>
            <option value="quantity-low">Quantity (Low to High)</option>
            <option value="date-range">Date Range (Custom)</option>
          </select>
        </div>

        {/* Date Range Inputs - shown when "Date Range" is selected */}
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

        {/* Dynamic Filter Options from parent */}
        {Object.entries(filterOptions).map(([key, options]) => {
          if (options.type === 'select') {
            return (
              <Select
                key={key}
                label={options.label}
                value={filters[key] || ''}
                onChange={(e) =>
                  setFilters({ ...filters, [key]: e.target.value })
                }
                options={[
                  { value: '', label: 'All' },
                  ...options.items,
                ]}
              />
            );
          } else if (options.type === 'date') {
            return (
              <Input
                key={key}
                label={options.label}
                type="date"
                value={filters[key] || ''}
                onChange={(e) =>
                  setFilters({ ...filters, [key]: e.target.value })
                }
              />
            );
          } else if (options.type === 'daterange') {
            return (
              <div key={key} className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  {options.label}
                </label>
                <div className="flex gap-2">
                  <Input
                    type="date"
                    value={filters[`${key}_from`] || ''}
                    onChange={(e) =>
                      setFilters({ ...filters, [`${key}_from`]: e.target.value })
                    }
                    placeholder="From"
                  />
                  <Input
                    type="date"
                    value={filters[`${key}_to`] || ''}
                    onChange={(e) =>
                      setFilters({ ...filters, [`${key}_to`]: e.target.value })
                    }
                    placeholder="To"
                  />
                </div>
              </div>
            );
          }
          return null;
        })}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-4">
          <Button
            variant="primary"
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2"
          >
            <Printer size={16} />
            Print
          </Button>
          <Button
            variant="primary"
            onClick={handleDownloadPDF}
            className="flex-1 flex items-center justify-center gap-2"
          >
            <Download size={16} />
            PDF
          </Button>
          <Button variant="secondary" onClick={handleClose} className="flex-1">
            Cancel
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default PrintOptionsModal;
