import React from 'react';

interface BrandLogoProps {
  className?: string;
  variant?: 'default' | 'light' | 'dark';
  showMark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  variant = 'default',
  showMark = true,
  size = 'md',
}) => {
  const iconSizes = {
    sm: 'w-5 h-5',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  const textSizes = {
    sm: 'text-[16px]',
    md: 'text-[19px]',
    lg: 'text-[24px]',
  };

  const textColor =
    variant === 'light'
      ? 'text-[#FCFBF8]'
      : variant === 'dark'
        ? 'text-[#2B2118]'
        : 'text-[#2B2118] dark:text-[#F3EFE8]';

  const strokeColor =
    variant === 'light'
      ? '#FCFBF8'
      : variant === 'dark'
        ? '#2B2118'
        : 'currentColor';

  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none ${textColor} ${className}`}>
      {showMark && (
        <svg
          className={`${iconSizes[size]} shrink-0`}
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
        >
          {/* Spoked pilot wheel inspired by classic engraved transit emblems */}
          <circle cx="14" cy="14" r="10.5" stroke={strokeColor} strokeWidth="1.6" />
          <circle cx="14" cy="14" r="2.8" fill="#7256E8" />
          <path d="M14 3.5V11.2M14 16.8V24.5M3.5 14H11.2M16.8 14H24.5" stroke={strokeColor} strokeWidth="1.4" />
          <path d="M6.6 6.6L11.8 11.8M16.2 16.2L21.4 21.4M21.4 6.6L16.2 11.8M11.8 16.2L6.6 21.4" stroke={strokeColor} strokeWidth="1.2" strokeOpacity="0.7" />
          <circle cx="14" cy="3.5" r="1.4" fill="#0EA5B7" />
        </svg>
      )}
      <span className={`font-display font-semibold tracking-[-0.02em] leading-none ${textSizes[size]}`}>
        AgentPilot
      </span>
    </span>
  );
};
