import React from 'react';
import type { Channel } from '../../types/workspace';

interface ChannelAvatarProps {
  channel: Pick<Channel, 'name' | 'logo' | 'language'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const ChannelAvatar: React.FC<ChannelAvatarProps> = ({ channel, size = 'sm' }) => {
  const sizeClass =
    size === 'xs'
      ? 'w-5 h-5 text-[10px]'
      : size === 'sm'
      ? 'w-6 h-6 text-[11px]'
      : size === 'md'
      ? 'w-8 h-8 text-xs'
      : 'w-11 h-11 text-sm';

  const initial = (channel.name || 'C').trim().charAt(0).toUpperCase();

  if (channel.logo) {
    return (
      <img
        src={channel.logo}
        alt={channel.name}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-md object-cover border border-neutral-200 dark:border-neutral-700 shrink-0 bg-neutral-100 dark:bg-neutral-800`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} inline-flex items-center justify-center rounded-md font-semibold shrink-0 border border-neutral-200/80 dark:border-neutral-700 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900`}
    >
      {initial}
    </span>
  );
};
