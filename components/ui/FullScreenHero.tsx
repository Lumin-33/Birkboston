//components/ui/FullScreenHero.tsx
'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import React from 'react';

export interface FullScreenHeroProps {
  backgroundMedia: {
    type: 'video' | 'image';
    src: string;
    fallbackSrc?: string;
  };
  title: string;
  subtitle: string;
  primaryCta: { text: string; url: string };
  secondaryCta?: { text: string; url: string };
}

export default function FullScreenHero({
  backgroundMedia,
  title,
  subtitle,
  primaryCta,
  secondaryCta,
}: FullScreenHeroProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    // fallback video → image
    if (backgroundMedia.type === 'video' && videoRef.current) {
      videoRef.current.addEventListener('error', () => {
        videoRef.current!.style.display = 'none';
        imgRef.current && (imgRef.current.style.display = 'block');
      });
    }

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to(titleRef.current, { y: 0, opacity: 1, duration: 1, delay: 0.5 })
      .to(
        subtitleRef.current,
        { y: 0, opacity: 1, duration: 1 },
        '-=0.7'
      )
      .to(
        buttonsRef.current,
        { y: 0, opacity: 1, duration: 1 },
        '-=0.7'
      );

    return () => {
      videoRef.current?.removeEventListener('error', () => {});
    };
  }, [backgroundMedia.type]);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-black">
      {/* Media */}
      <div className="absolute inset-0 w-full h-full">
        {backgroundMedia.type === 'video' ? (
          <>
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover"
              src={backgroundMedia.src}
              autoPlay
              loop
              muted
              playsInline
            />
            {backgroundMedia.fallbackSrc && (
              <img
                ref={imgRef}
                className="absolute inset-0 w-full h-full object-cover hidden"
                src={backgroundMedia.fallbackSrc}
                alt=""
              />
            )}
          </>
        ) : (
          <img
            className="absolute inset-0 w-full h-full object-cover"
            src={backgroundMedia.src}
            alt=""
          />
        )}
        <div className="absolute inset-0 bg-black bg-opacity-50" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <h1
          ref={titleRef}
          className="mb-4 text-4xl font-serif font-bold text-white opacity-0 translate-y-8"
        >
          {title}
        </h1>
        <p
          ref={subtitleRef}
          className="mb-8 max-w-2xl text-lg font-sans text-white/90 opacity-0 translate-y-8"
        >
          {subtitle}
        </p>
        <div
          ref={buttonsRef}
          className="flex flex-col gap-4 opacity-0 translate-y-8 sm:flex-row"
        >
          <a
            href={primaryCta.url}
            className="px-8 py-3 bg-white text-gray-900 font-medium rounded-md hover:bg-gray-100 transition"
          >
            {primaryCta.text}
          </a>
          {secondaryCta && (
            <a
              href={secondaryCta.url}
              className="px-8 py-3 border-2 border-white text-white font-medium rounded-md hover:bg-white/10 transition"
            >
              {secondaryCta.text}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
