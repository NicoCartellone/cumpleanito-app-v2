import { motion } from 'framer-motion';
import type { ComponentType } from 'react';

interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  borderRadius?: string;
  animation?: 'pulse' | 'wave' | 'none';
}

export function Skeleton({
  className = '',
  width = '100%',
  height = '1rem',
  borderRadius = '0.5rem',
  animation = 'pulse',
}: SkeletonProps) {
  const baseStyles = {
    width,
    height,
    borderRadius,
    backgroundColor: 'hsl(var(--muted))',
    overflow: 'hidden',
  };

  if (animation === 'wave') {
    return (
      <motion.div
        style={baseStyles}
        className={className}
        animate={{
          backgroundColor: ['hsl(var(--muted))', 'hsl(var(--muted) / 0.5)', 'hsl(var(--muted))'],
        }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
      />
    );
  }

  if (animation === 'pulse') {
    return (
      <motion.div
        style={baseStyles}
        className={className}
        animate={{
          opacity: [0.6, 1, 0.6],
        }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      />
    );
  }

  return <div style={baseStyles} className={className} />;
}

// Pre-built skeleton components
export function PersonCardSkeleton() {
  return (
    <div className="flex items-center gap-4 p-4">
      <Skeleton width={48} height={48} borderRadius="full" animation="wave" />
      <div className="flex-1 space-y-2">
        <Skeleton width="60%" height={20} animation="wave" />
        <Skeleton width="40%" height={14} animation="wave" />
      </div>
      <Skeleton width={80} height={36} borderRadius="0.5rem" animation="pulse" />
    </div>
  );
}

export function PersonDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton width={80} height={80} borderRadius="full" animation="wave" />
        <div className="flex-1 space-y-3">
          <Skeleton width="50%" height={28} animation="wave" />
          <Skeleton width="30%" height={14} animation="wave" />
        </div>
      </div>
      <Skeleton width="100%" height={120} borderRadius="0.75rem" animation="pulse" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton width="100%" height={80} borderRadius="0.5rem" animation="wave" />
        <Skeleton width="100%" height={80} borderRadius="0.5rem" animation="wave" />
      </div>
      <div className="pt-4 border-t space-y-3">
        <Skeleton width="40%" height={16} animation="wave" />
        <Skeleton width="60%" height={16} animation="wave" />
        <Skeleton width="100%" height={100} borderRadius="0.5rem" animation="pulse" />
      </div>
    </div>
  );
}

export function GroupCardSkeleton() {
  return (
    <Link
      to="#"
      className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
    >
      <Skeleton width={48} height={48} borderRadius="full" animation="wave" />
      <div className="flex-1 min-w-0">
        <Skeleton width="40%" height={20} animation="wave" />
        <Skeleton width="30%" height={14} animation="wave" />
      </div>
    </Link>
  );
}

export function CalendarDaySkeleton() {
  return (
    <div className="aspect-square relative p-1">
      <Skeleton width="100%" height="100%" borderRadius="0.25rem" animation="pulse" />
    </div>
  );
}

export function DashboardStatSkeleton() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-center gap-3">
        <Skeleton width={48} height={48} borderRadius="0.75rem" animation="wave" />
        <div className="space-y-2">
          <Skeleton width="40%" height={14} animation="wave" />
          <Skeleton width="60%" height={28} animation="wave" />
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton<Item>({
    count = 5,
    ItemSkeleton,
  }: {
    count?: number;
    ItemSkeleton: ComponentType;
  }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <ItemSkeleton key={i} />
      ))}
    </div>
  );
}

// Export Link for GroupCardSkeleton
import { Link } from 'react-router-dom';
