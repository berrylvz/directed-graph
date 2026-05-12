import React, { useEffect } from 'react';
import { useUiStore } from '../store/uiStore';

const Toast: React.FC = () => {
  const toastMessage = useUiStore((s) => s.toastMessage);
  const hideToast = useUiStore((s) => s.hideToast);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(hideToast, 2500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage, hideToast]);

  if (!toastMessage) return null;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 40,
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(0,0,0,0.8)',
        color: '#fff',
        padding: '10px 24px',
        borderRadius: 8,
        fontSize: 14,
        pointerEvents: 'none',
        zIndex: 1000,
        transition: 'opacity 0.3s',
      }}
    >
      {toastMessage}
    </div>
  );
};

export default Toast;
