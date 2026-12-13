import { useEffect, useRef } from 'react';

const HEARTS = ['❤️', '💕', '💗', '💖', '💝', '🌹', '✨', '💫', '🌸', '💞'];

export default function FloatingHearts() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const spawn = () => {
      const heart = document.createElement('div');
      heart.className = 'heart-particle';
      heart.textContent = HEARTS[Math.floor(Math.random() * HEARTS.length)];

      const size = 0.8 + Math.random() * 1.2;
      const left = Math.random() * 100;
      const duration = 8 + Math.random() * 10;
      const delay = Math.random() * 2;

      heart.style.cssText = `
        left: ${left}%;
        font-size: ${size}rem;
        animation-duration: ${duration}s;
        animation-delay: ${delay}s;
        filter: blur(${Math.random() > 0.7 ? '1px' : '0px'});
      `;

      container.appendChild(heart);
      setTimeout(() => heart.remove(), (duration + delay) * 1000 + 500);
    };

    // Spawn hearts periodically
    const interval = setInterval(spawn, 800);
    // Spawn a few immediately
    for (let i = 0; i < 5; i++) setTimeout(spawn, i * 300);

    return () => clearInterval(interval);
  }, []);

  return <div ref={containerRef} className="hearts-bg" aria-hidden="true" />;
}
