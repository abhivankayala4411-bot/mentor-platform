import { cn } from '@/utils/cn';

export default function Button({ children, className = "", variant = "primary", disabled = false, onClick, type = "button", ...props }) {
  const base = "inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md shadow-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2";
  const variants = {
    primary: "bg-brand-600 text-white border border-transparent hover:bg-brand-700 focus:ring-brand-500",
    secondary: "bg-gray-100 text-gray-900 border border-transparent hover:bg-gray-200 focus:ring-gray-500",
    outline: "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-brand-500",
    danger: "bg-red-600 text-white border border-transparent hover:bg-red-700 focus:ring-red-500",
    ghost: "bg-transparent text-gray-600 hover:bg-gray-100 focus:ring-gray-500",
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={cn(base, variants[variant], className)} {...props}>
      {children}
    </button>
  );
}
