import React from 'react';

export function Button({ children, variant = 'primary', size = 'md', disabled = false, className = '', ...props }) {
  const baseClass = 'transition-all duration-200 font-medium rounded-xl inline-flex items-center justify-center';
  
  const variantStyles = {
    primary: {
      background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
      boxShadow: '0 4px 14px 0 rgba(249, 115, 22, 0.35)',
      color: 'white',
    },
    secondary: {},
    danger: {
      background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      boxShadow: '0 4px 14px 0 rgba(239, 68, 68, 0.35)',
      color: 'white',
    },
    ghost: {},
  };

  const variantClass = {
    primary: 'text-white hover:opacity-90 disabled:opacity-50',
    secondary: 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 disabled:bg-slate-100',
    danger: 'text-white hover:opacity-90 disabled:opacity-50',
    ghost: 'bg-transparent text-slate-600 hover:bg-slate-100',
  };

  const sizeClass = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      className={`${baseClass} ${variantClass[variant]} ${sizeClass[size]} disabled:cursor-not-allowed ${className}`}
      style={variantStyles[variant]}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
