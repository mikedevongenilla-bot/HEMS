import React from 'react';
import { ChevronDown } from 'lucide-react';

export function Select({ label, value, onChange, options, error, required = false, className = '', ...props }) {
  return (
    <div className="mb-4">
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-2">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          value={value}
          onChange={onChange}
          className={`w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm
            focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 transition-all
            appearance-none cursor-pointer pr-10
            ${error ? 'border-red-400 focus:ring-red-500/20 focus:border-red-400' : ''}
            ${className}`}
          {...props}
        >
          <option value="">Select an option</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
      </div>
      {error && <p className="mt-1.5 text-sm text-red-500">{error}</p>}
    </div>
  );
}

export default Select;
