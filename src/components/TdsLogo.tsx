import React from 'react';

interface TdsLogoProps {
  variant?: 'light' | 'dark';
  showFullLabel?: boolean;
}

export const TdsLogo: React.FC<TdsLogoProps> = ({
  variant = 'light',
  showFullLabel = false,
}) => {
  const textColor = variant === 'dark' ? 'text-white' : 'text-[#0B1E3D]';
  const shieldFill = variant === 'dark' ? '#0EA5E9' : '#0B1E3D';
  const accentFill = variant === 'dark' ? '#FFFFFF' : '#0EA5E9';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="32" height="32" rx="8" fill={shieldFill} />
        <path
          d="M9 12H27M18 12V25"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M11 21.5C11 19.567 12.567 18 14.5 18H21.5C23.433 18 25 19.567 25 21.5V25"
          stroke={accentFill}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span className={`font-display text-xl font-bold tracking-tight ${textColor}`}>
        {showFullLabel ? 'Школа TDS' : 'TDS'}
      </span>
    </span>
  );
};
