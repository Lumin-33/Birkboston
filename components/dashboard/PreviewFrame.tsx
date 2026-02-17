// components/dashboard/PreviewFrame.tsx
'use client';

import { cn } from '@/lib/utils';

const FRAME_SIZES = {
  mobile: 'w-[375px] h-[667px]',
  tablet: 'w-[768px] h-[1024px]',
  desktop: 'w-[1280px] h-[800px]',
} as const;

export default function PreviewFrame({
  src,
  mode = 'mobile',
  className,
}: {
  src: string;
  mode?: 'mobile' | 'tablet' | 'desktop';
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative rounded-2xl shadow-xl border bg-white overflow-hidden',
        FRAME_SIZES[mode],
        className
      )}
    >
      <iframe key={src} src={src} className="w-full h-full" />
    </div>
  );
}
