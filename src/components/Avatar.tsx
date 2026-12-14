import { useState } from 'react';
import { Member } from '../types';

interface AvatarProps {
  member?: Member;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

export function Avatar({ member, size = 'sm', className = '' }: AvatarProps) {
  const [imgError, setImgError] = useState(false);

  const initials = member?.name
    ? member.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '?';

  if (!member?.avatarUrl || imgError) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} rounded-full bg-slate-200 text-slate-700 font-semibold flex items-center justify-center shrink-0 select-none ${className}`}
        aria-label={member?.name || 'Conviviente'}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={member.avatarUrl}
      alt={member.name}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${SIZE_CLASSES[size]} rounded-full object-cover bg-slate-100 border border-slate-200 shrink-0 ${className}`}
    />
  );
}
