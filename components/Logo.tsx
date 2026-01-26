import React from 'react';

interface LogoProps {
  className?: string;
  withText?: boolean;
}

const Logo: React.FC<LogoProps> = ({ className = "w-10 h-10", withText = false }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="InstaCard Logo"
      >
        <defs>
          <linearGradient
            id="logoGradient"
            x1="0"
            y1="0"
            x2="40"
            y2="40"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#2563EB" /> {/* Blue-600 */}
            <stop offset="1" stopColor="#4F46E5" /> {/* Indigo-600 */}
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
            <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        {/* Main Card Shape */}
        <rect 
          width="40" 
          height="40" 
          rx="10" 
          fill="url(#logoGradient)" 
          className="shadow-lg"
        />
        
        {/* Abstract "Flash/Sparkle" Symbol representing AI/Speed */}
        <path 
          d="M20 8C20.5 15 22 17 29 17.5C22 18 20.5 20 20 27C19.5 20 18 18 11 17.5C18 17 19.5 15 20 8Z" 
          fill="white"
        />
        
        {/* Small decorative dot */}
        <circle cx="28" cy="10" r="2" fill="white" fillOpacity="0.5" />
      </svg>
      
      {withText && (
        <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">
          InstaCard
        </span>
      )}
    </div>
  );
};

export default Logo;