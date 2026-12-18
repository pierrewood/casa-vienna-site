import { useEffect, useRef } from 'react';
import { photoSrc, photoSrcSet, type Photo } from '../lib/gallery';
import { useI18n } from '../lib/i18n';

interface Props {
  photos: Photo[];
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}

/** Visualizzatore a schermo intero: frecce, tastiera e swipe su mobile. */
export function Lightbox({ photos, index, onChange, onClose }: Props) {
  const touchX = useRef<number | null>(null);
  const { t } = useI18n();
  const photo = photos[index];
  const prev = () => onChange((index - 1 + photos.length) % photos.length);
  const next = () => onChange((index + 1) % photos.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  });

  // Precarica la foto successiva
  useEffect(() => {
    const img = new Image();
    img.src = photoSrc(photos[(index + 1) % photos.length]);
  }, [index, photos]);

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={photo.alt}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) (dx > 0 ? prev : next)();
        touchX.current = null;
      }}
    >
      <button className="lightbox__close" onClick={onClose} aria-label={t.lightbox.close}>
        ✕
      </button>
      <button className="lightbox__nav lightbox__nav--prev" onClick={prev} aria-label={t.lightbox.prev}>
        ‹
      </button>
      <figure className="lightbox__figure">
        <img key={photo.name} src={photoSrc(photo)} srcSet={photoSrcSet(photo)} sizes="100vw" alt={photo.alt} />
        <figcaption>
          {photo.alt} <span>
            {index + 1} / {photos.length}
          </span>
        </figcaption>
      </figure>
      <button className="lightbox__nav lightbox__nav--next" onClick={next} aria-label={t.lightbox.next}>
        ›
      </button>
    </div>
  );
}
