import React, { useState, useEffect, useRef } from 'react';
import { resolveMediaUrl } from '../config/api';

export default function PremiumImage({ src, alt, className, style, loading = 'lazy', ...props }: any) {
  const resolvedSrc = typeof src === 'string' ? resolveMediaUrl(src) : src;
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    // Only treat as loaded if the image actually decoded pixels
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [resolvedSrc]);

  if (!resolvedSrc) return <img src={resolvedSrc} alt={alt} className={className} style={style} {...props} />;

  return (
    <img
      ref={imgRef}
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(true)}
      className={`${className || ''} transition-opacity duration-300 ease-out ${
        loaded ? 'opacity-100' : 'opacity-0'
      }`}
      style={style}
      {...props}
    />
  );
}
