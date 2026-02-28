import React from 'react';

export function Input({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  error,
  required = false,
  className = '',
  ...props
}) {
  return (
    <div className="mb-4">
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-2">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm
          focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 transition-all
          placeholder:text-slate-400
          ${error ? 'border-red-400 focus:ring-red-500/20 focus:border-red-400' : ''}
          ${className}`}
        {...props}
      />
      {error && <p className="mt-1.5 text-sm text-red-500">{error}</p>}
    </div>
  );
}

export default Input;
