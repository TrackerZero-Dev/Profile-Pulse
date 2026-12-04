import React, { useState, useEffect } from 'react';
import { resolveCorsDataUrl } from '../utils/imageLoader';

interface ResilientImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string;
  useCors?: boolean;
  fallback?: React.ReactNode;
}

/**
 * Image component resilient to browser HTTP cache CORS collisions and transient CDN errors.
 * 1. Renders data:/blob: URLs directly with zero CORS overhead.
 * 2. In CORS mode, if the browser fails due to an un-CORSed HTTP cache hit, transparently
 *    resolves a fresh CORS-safe data URL via fetch(cache: 'no-store') or falls back to
 *    non-CORS display so the preview never renders a broken image.
 */
const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  useCors = true,
  fallback = null,
  alt = '',
  onError,
  ...rest
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(src);
  const [phase, setPhase] = useState<'cors' | 'nocors' | 'failed'>(() => {
    if (!src) return 'failed';
    if (!useCors || src.startsWith('data:') || src.startsWith('blob:')) return 'nocors';
    return 'cors';
  });

  useEffect(() => {
    if (!src) {
      setResolvedSrc(undefined);
      setPhase('failed');
      return;
    }
    setResolvedSrc(src);
    if (!useCors || src.startsWith('data:') || src.startsWith('blob:')) {
      setPhase('nocors');
    } else {
      setPhase('cors');
    }
  }, [src, useCors]);

  const handleError = async (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    if (phase === 'cors' && src) {
      const dataUrl = await resolveCorsDataUrl(src);
      if (dataUrl) {
        setResolvedSrc(dataUrl);
        setPhase('nocors');
        return;
      }
      // Fall back to standard non-CORS load so the user still sees the image in preview
      setPhase('nocors');
      return;
    }

    if (phase === 'nocors') {
      setPhase('failed');
      if (onError) onError(e);
    }
  };

  if (!resolvedSrc || phase === 'failed') {
    return <>{fallback}</>;
  }

  return (
    <img
      {...rest}
      src={resolvedSrc}
      alt={alt}
      crossOrigin={phase === 'cors' ? 'anonymous' : undefined}
      referrerPolicy="no-referrer"
      onError={handleError}
    />
  );
};

export default ResilientImage;
