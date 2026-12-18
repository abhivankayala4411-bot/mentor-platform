export default function Card({ children, className = "" }) {
  return (
    <div className={`bg-white overflow-hidden shadow-sm rounded-xl border border-gray-200 ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ children, className = "" }) {
  return <div className={`px-6 py-4 border-b border-gray-200 ${className}`}>{children}</div>;
}

export function CardBody({ children, className = "" }) {
  return <div className={`px-6 py-4 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = "" }) {
  return <div className={`px-6 py-3 border-t border-gray-200 bg-gray-50 ${className}`}>{children}</div>;
}
