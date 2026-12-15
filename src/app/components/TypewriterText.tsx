import { useState, useEffect } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface TypewriterTextProps {
  text: string;
  delay?: number;
  onComplete?: () => void;
}

export function TypewriterText({ text, delay = 50, onComplete }: TypewriterTextProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [displayText, setDisplayText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayText(text);
      setCurrentIndex(text.length);
      onComplete?.();
      return;
    }

    if (currentIndex < text.length) {
      const timeout = setTimeout(() => {
        setDisplayText(prev => prev + text[currentIndex]);
        setCurrentIndex(prev => prev + 1);
      }, delay);

      return () => clearTimeout(timeout);
    } else if (onComplete) {
      onComplete();
    }
  }, [currentIndex, delay, text, onComplete, prefersReducedMotion]);

  return (
    <span>
      {displayText}
      {!prefersReducedMotion && currentIndex < text.length && <span className="animate-pulse">_</span>}
    </span>
  );
}
