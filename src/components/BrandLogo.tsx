import React from 'react';
import { BRAND_CONFIG } from '../constants/branding';

export type BrandLogoVariant = 'full' | 'symbol';
export type BrandLogoSurface = 'none' | 'white';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  surface?: BrandLogoSurface;
  alt?: string;
  className?: string;
  imgClassName?: string;
  loading?: 'eager' | 'lazy';
}

/**
 * Shared StethoNova AI brand logo component.
 * Preserves exact artwork proportions, colors, and crisp rendering across screens.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'full',
  surface = 'none',
  alt,
  className = '',
  imgClassName = '',
  loading = 'eager',
}) => {
  const src =
    variant === 'symbol'
      ? BRAND_CONFIG.assets.symbolLogo
      : BRAND_CONFIG.assets.fullLogo;

  const resolvedAlt =
    alt ??
    (variant === 'symbol'
      ? `${BRAND_CONFIG.name} Symbol`
      : `${BRAND_CONFIG.name} Logo`);

  const surfaceClasses =
    surface === 'white' ? 'bg-white inline-flex items-center justify-center' : '';

  return (
    <span className={`inline-flex items-center justify-center shrink-0 select-none ${surfaceClasses} ${className}`.trim()}>
      <img
        src={src}
        alt={resolvedAlt}
        loading={loading}
        decoding="async"
        draggable={false}
        className={`object-contain select-none ${imgClassName}`.trim()}
      />
    </span>
  );
};
