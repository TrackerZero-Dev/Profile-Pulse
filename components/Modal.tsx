import React, { ReactNode } from 'react';
import { CloseIcon } from './Icons';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  hideCloseButton?: boolean;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, hideCloseButton }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={hideCloseButton ? undefined : onClose}></div>
      <div className="bg-white dark:bg-anilist-gray w-full max-w-md rounded-2xl shadow-2xl p-6 relative z-10 border border-gray-200 dark:border-anilist-highlight animate-fade-in-up">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white">{title}</h3>
          {!hideCloseButton && (
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
              <CloseIcon />
            </button>
          )}
        </div>
        <div>
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;