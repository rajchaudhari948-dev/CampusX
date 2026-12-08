import { memo } from 'react'

export interface OptimizedImageProps {
  alt: string
  fallbackSrc: string
  avifSrc?: string
  webpSrc?: string
  width: number
  height: number
  className?: string
  priority?: boolean
  sizes?: string
}

/**
 * Renders responsive AVIF/WebP `<picture>` elements with explicit dimensions
 * to avoid cumulative layout shift (CLS) and non-blocking async decoding.
 */
export const OptimizedImage = memo(function OptimizedImage({
  alt,
  fallbackSrc,
  avifSrc,
  webpSrc,
  width,
  height,
  className = '',
  priority = false,
  sizes,
}: OptimizedImageProps) {
  return (
    <picture>
      {avifSrc ? <source srcSet={avifSrc} type="image/avif" sizes={sizes} /> : null}
      {webpSrc ? <source srcSet={webpSrc} type="image/webp" sizes={sizes} /> : null}
      <img
        src={fallbackSrc}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        className={className}
      />
    </picture>
  )
})
