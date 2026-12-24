import { useEffect, useState } from 'react';
import { Droplets, Leaf } from 'lucide-react';
import { WaterType } from '../types/aqualog';
import { sanitizeImageUrl } from '../utils/url';

interface TankImageProps {
  src?: string;
  alt: string;
  name: string;
  waterType: WaterType;
  className?: string;
}

export function TankImage({ src, alt, name, waterType, className = '' }: TankImageProps) {
  const [hasError, setHasError] = useState(false);
  const safeSrc = sanitizeImageUrl(src);

  useEffect(() => {
    setHasError(false);
  }, [safeSrc]);

  if (!safeSrc || hasError) {
    const isMarine = waterType === 'saltwater';
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-2 ${
          isMarine
            ? 'bg-gradient-to-br from-[#005a71] via-[#0e7490] to-[#17343f] text-white'
            : 'bg-gradient-to-br from-[#14532d] via-[#0e7490] to-[#17343f] text-white'
        } ${className}`}
        role="img"
        aria-label={alt}
      >
        {isMarine ? <Droplets className="w-8 h-8 opacity-85" /> : <Leaf className="w-8 h-8 opacity-85" />}
        <span className="font-headline text-sm font-semibold tracking-tight opacity-90 px-4 text-center truncate max-w-full">
          {name}
        </span>
      </div>
    );
  }

  return (
    <img
      key={safeSrc}
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
