import { useEffect, useState } from 'react';

export function useScrolled(distance: number) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > distance);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [distance]);
  return scrolled;
}
