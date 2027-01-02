import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ src, name, size = 'sm', className = '' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const dims = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-base',
  };

  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (!src || failed) {
    return (
      <div
        className={`${dims[size]} rounded-full bg-[#7256E8]/12 text-[#7256E8] dark:bg-[#7256E8]/25 dark:text-[#C4B5FD] font-display font-semibold inline-flex items-center justify-center shrink-0 ${className}`}
        aria-label={name}
      >
        {initials || <User className="w-3.5 h-3.5" />}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${dims[size]} rounded-full object-cover object-top shrink-0 ring-1 ring-slate-200 dark:ring-slate-700 ${className}`}
    />
  );
};
