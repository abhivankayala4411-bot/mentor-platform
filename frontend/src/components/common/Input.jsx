export default function Input({ label, type = "text", placeholder, value, onChange, error, required, ...props }) {
  return (
    <div className="mb-4">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <input
        type={type}
        placeholder={placeholder}
        value={value || ""}
        onChange={onChange}
        className={`block w-full px-3 py-2 text-sm border rounded-md shadow-sm ${error ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-gray-300 text-gray-900 focus:ring-brand-500 focus:border-brand-500"} placeholder-gray-500`}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
