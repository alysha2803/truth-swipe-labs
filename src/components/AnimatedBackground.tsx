import { useEffect, useState } from 'react';

export const AnimatedBackground = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: e.clientX,
        y: e.clientY,
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Animated gradient blobs following cursor */}
      <div
        className="absolute w-96 h-96 rounded-full opacity-20 blur-3xl transition-all duration-1000 ease-out"
        style={{
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.3) 0%, transparent 70%)',
          transform: `translate(${mousePosition.x - 192}px, ${mousePosition.y - 192}px)`,
        }}
      />
      
      <div
        className="absolute w-80 h-80 rounded-full opacity-15 blur-2xl transition-all duration-1500 ease-out"
        style={{
          background: 'radial-gradient(circle, rgba(236, 72, 153, 0.3) 0%, transparent 70%)',
          transform: `translate(${mousePosition.x * 0.8 - 160}px, ${mousePosition.y * 0.8 - 160}px)`,
        }}
      />

      <div
        className="absolute w-64 h-64 rounded-full opacity-10 blur-xl transition-all duration-2000 ease-out"
        style={{
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.3) 0%, transparent 70%)',
          transform: `translate(${mousePosition.x * 0.6 - 128}px, ${mousePosition.y * 0.6 - 128}px)`,
        }}
      />

      {/* Subtle animated dots pattern */}
      <div className="absolute inset-0 opacity-30">
        <svg width="100%" height="100%" className="animate-pulse-slow">
          <defs>
            <pattern id="dots" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
              <circle 
                cx="25" 
                cy="25" 
                r="1" 
                fill="currentColor" 
                className="text-purple-400/20"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>
      </div>

      {/* Floating geometric shapes */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="absolute opacity-5 animate-float"
            style={{
              left: `${(i * 15) % 100}%`,
              top: `${(i * 23) % 100}%`,
              animationDelay: `${i * 0.5}s`,
              animationDuration: `${4 + i}s`,
            }}
          >
            <div 
              className={`w-4 h-4 ${
                i % 3 === 0 
                  ? 'bg-purple-400 rounded-full' 
                  : i % 3 === 1 
                  ? 'bg-pink-400 rotate-45' 
                  : 'bg-blue-400 rounded-sm'
              }`}
            />
          </div>
        ))}
      </div>

      {/* Grid lines that respond to cursor */}
      <div className="absolute inset-0 opacity-5">
        <div 
          className="absolute inset-0 transition-all duration-1000"
          style={{
            background: `
              linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.1) ${typeof window !== 'undefined' ? (mousePosition.x / window.innerWidth * 100) : 50}%, transparent 100%),
              linear-gradient(0deg, transparent 0%, rgba(236, 72, 153, 0.1) ${typeof window !== 'undefined' ? (mousePosition.y / window.innerHeight * 100) : 50}%, transparent 100%)
            `,
          }}
        />
      </div>
    </div>
  );
};
