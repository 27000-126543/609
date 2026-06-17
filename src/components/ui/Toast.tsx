import { useEffect, ReactNode } from 'react';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  type?: ToastType;
  message: string;
  description?: string;
  isOpen: boolean;
  onClose: () => void;
  duration?: number;
}

const toastConfig: Record<ToastType, { icon: ReactNode; bgColor: string; borderColor: string }> = {
  success: {
    icon: <CheckCircle size={20} className="text-green-500" />,
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
  },
  error: {
    icon: <XCircle size={20} className="text-red-500" />,
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
  },
  warning: {
    icon: <AlertCircle size={20} className="text-yellow-500" />,
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
  },
  info: {
    icon: <Info size={20} className="text-blue-500" />,
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
  },
};

export function Toast({
  type = 'info',
  message,
  description,
  isOpen,
  onClose,
  duration = 3000,
}: ToastProps) {
  useEffect(() => {
    if (isOpen && duration > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [isOpen, duration, onClose]);

  if (!isOpen) return null;

  const config = toastConfig[type];

  return (
    <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-300">
      <div
        className={cn(
          'flex items-start gap-3 p-4 rounded-lg border shadow-lg min-w-[320px]',
          config.bgColor,
          config.borderColor
        )}
      >
        {config.icon}
        <div className="flex-1">
          <p className="font-medium text-gray-900">{message}</p>
          {description && <p className="text-sm text-gray-600 mt-1">{description}</p>}
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
