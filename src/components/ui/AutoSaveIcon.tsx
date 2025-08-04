import React from 'react';
import AutoSaveIcon from '@/../public/images/icons/autoSave.svg';
import Image from 'next/image';

interface AutoSaveIconProps {
  isActive: boolean;
  className?: string;
}

export const AutoSaveIconComponent: React.FC<AutoSaveIconProps> = ({ isActive, className = '' }) => {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <Image
        src={AutoSaveIcon}
        alt="Auto Save"
        className={`w-5 h-5 transition-all duration-300 ${
          isActive ? 'animate-pulse text-primary opacity-100' : 'opacity-50'
        }`}
        style={{
          filter: isActive ? 'brightness(1.2) saturate(1.2)' : 'none',
          animation: isActive ? 'blink 1.5s ease-in-out infinite' : 'none',
        }}
      />
      <style jsx>{`
        @keyframes blink {
          0%,
          100% {
            opacity: 1;
            transform: scale(1);
            filter: brightness(1) saturate(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(1.1);
            filter: brightness(1.3) saturate(1.3);
          }
        }
      `}</style>
    </div>
  );
};
