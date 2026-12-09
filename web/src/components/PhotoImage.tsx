import { useState } from 'react';

interface PhotoImageProps {
  url: string;
  alt: string;
  width: number;
  height: number;
  placeholderColor: string;
  className?: string;
}

/**
 * 带占位色的图片：先用主色铺底并按原始比例占位，图片加载完成后淡入，
 * 这样页面不会因为图片尺寸未知而跳动。
 */
export function PhotoImage({ url, alt, width, height, placeholderColor, className }: PhotoImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <span
      className={`photo-image${isLoaded ? ' is-loaded' : ''}${className ? ` ${className}` : ''}`}
      style={{ backgroundColor: placeholderColor, aspectRatio: `${width} / ${height}` }}
    >
      <img
        src={url}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        onLoad={() => setIsLoaded(true)}
      />
    </span>
  );
}
