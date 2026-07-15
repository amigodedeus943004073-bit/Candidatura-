import React from 'react';

interface AngolaFlagProps {
  className?: string;
}

export default function AngolaFlag({ className = "w-6 h-4" }: AngolaFlagProps) {
  return (
    <svg 
      viewBox="0 0 300 200" 
      className={`${className} rounded shadow-sm border border-slate-150 inline-block overflow-hidden shrink-0`}
      aria-label="Bandeira da República de Angola"
    >
      {/* Upper Red half (struggle and blood) */}
      <rect width="300" height="100" fill="#E51C23" />
      
      {/* Lower Black half (African continent) */}
      <rect y="100" width="300" height="100" fill="#1A1A1A" />
      
      {/* Golden Central Emblem: Cogwheel, Machete, and Star */}
      <g transform="translate(150, 100)" fill="#FFD700" stroke="#FFD700" strokeLinejoin="round" strokeLinecap="round">
        {/* Central Five-pointed Star */}
        <polygon 
          points="0,-16 5,-5 16,-5 8,3 11,14 0,7 -11,14 -8,3 -16,-5 -5,-5" 
          strokeWidth="1"
        />
        
        {/* Segment of a Cog Wheel (Gear) */}
        <path 
          d="M -32,12 A 34,34 0 0,1 -6,-33 L -5,-26 A 27,27 0 0,0 -26,9 Z" 
          strokeWidth="1.5"
        />
        
        {/* Gear Teeth along the arc */}
        <g strokeWidth="0.5">
          <rect x="-35" y="-3" width="6" height="6" transform="rotate(-30 0 0)" rx="1" />
          <rect x="-35" y="-3" width="6" height="6" transform="rotate(-10 0 0)" rx="1" />
          <rect x="-35" y="-3" width="6" height="6" transform="rotate(10 0 0)" rx="1" />
          <rect x="-35" y="-3" width="6" height="6" transform="rotate(30 0 0)" rx="1" />
          <rect x="-35" y="-3" width="6" height="6" transform="rotate(50 0 0)" rx="1" />
          <rect x="-35" y="-3" width="6" height="6" transform="rotate(70 0 0)" rx="1" />
          <rect x="-35" y="-3" width="6" height="6" transform="rotate(90 0 0)" rx="1" />
        </g>
        
        {/* Machete (curved blade) intersecting the gear */}
        <path 
          d="M -8,25 C 8,24 23,15 25,-7 C 23,-8 21,-5 19,-2 C 14,8 4,14 -8,18 Z" 
          strokeWidth="1"
        />
        {/* Machete handle details */}
        <path 
          d="M -8,18 L -15,22 L -12,25 L -6,21 Z" 
          strokeWidth="1.5" 
          fill="#FFD700"
        />
      </g>
    </svg>
  );
}
