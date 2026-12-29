import React from 'react';

export const AiStudioIcon = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="aiGlass" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#6ee7b7" />
        <stop offset="45%" stopColor="#10b981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
      <linearGradient id="aiRim" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ecfdf5" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#34d399" stopOpacity="0.4" />
      </linearGradient>
      <filter id="aiGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1" stdDeviation="1.2" floodColor="#10b981" floodOpacity="0.55" />
      </filter>
    </defs>
    <g filter="url(#aiGlow)">
      <path
        d="M12 3.8C9.2 3.8 7 5.9 7 8.5c0 .6.1 1.1.3 1.6C5.8 10.9 4.8 12.4 4.8 14.2c0 2.5 2 4.5 4.5 4.5h1.5v1.3a1.2 1.2 0 002.4 0v-1.3h1.5c2.5 0 4.5-2 4.5-4.5 0-1.8-1-3.3-2.5-4.1.2-.5.3-1 .3-1.6 0-2.6-2.2-4.7-5-4.7z"
        fill="url(#aiGlass)"
        fillOpacity="0.24"
        stroke="url(#aiRim)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M12 4.8v13.2" stroke="url(#aiRim)" strokeWidth="1.2" strokeOpacity="0.7" strokeLinecap="round" />
      <path d="M8.5 9.2h2M13.5 9.2h2M7.8 13.8h2.7M13.5 13.8h2.7" stroke="#a7f3d0" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="9.2" cy="9.2" r="1.2" fill="#ecfdf5" />
      <circle cx="14.8" cy="9.2" r="1.2" fill="#ecfdf5" />
      <circle cx="9.5" cy="13.8" r="1.2" fill="#6ee7b7" />
      <circle cx="14.5" cy="13.8" r="1.2" fill="#6ee7b7" />
      <path d="M3.5 5.2l.8-1.3.8 1.3 1.3.8-1.3.8-.8 1.3-.8-1.3-1.3-.8 1.3-.8z" fill="#a7f3d0" />
      <path d="M19.8 4.2l.6-1 .6 1 1 .6-1 .6-.6 1-.6-1-1-.6 1-.6z" fill="#6ee7b7" />
    </g>
  </svg>
);

export const ClassroomIcon = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="capTop" x1="3" y1="4" x2="21" y2="12" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="55%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>
      <linearGradient id="capBody" x1="6" y1="9" x2="18" y2="20" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#334155" stopOpacity="0.65" />
      </linearGradient>
    </defs>
    <path
      d="M12 3.2L3 7.4l9 4.2 9-4.2-9-4.2z"
      fill="url(#capTop)"
      fillOpacity="0.32"
      stroke="url(#capTop)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M6.8 9.2v4c0 1.6 2.3 2.9 5.2 2.9s5.2-1.3 5.2-2.9v-4"
      fill="url(#capBody)"
      stroke="#e2e8f0"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M20.2 8v5" stroke="#cbd5e1" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="20.2" cy="13.6" r="1" fill="#f8fafc" />
    <path
      d="M5.2 20.2c1-2.5 3.6-3.9 6.8-3.9s5.8 1.4 6.8 3.9"
      stroke="#f1f5f9"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const QuizIcon = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="shieldFill" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.35" />
        <stop offset="50%" stopColor="#4f46e5" stopOpacity="0.32" />
        <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0.6" />
      </linearGradient>
      <linearGradient id="shieldRim" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#e0e7ff" />
        <stop offset="50%" stopColor="#93c5fd" />
        <stop offset="100%" stopColor="#6366f1" />
      </linearGradient>
    </defs>
    <path
      d="M12 2.8l8 3.6v5.7c0 4.8-3.4 8.1-8 9.4-4.6-1.3-8-4.6-8-9.4V6.4l8-3.6z"
      fill="url(#shieldFill)"
      stroke="url(#shieldRim)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M12 5.2l5.8 2.6v4.1c0 3.3-2.3 5.7-5.8 6.8-3.5-1.1-5.8-3.5-5.8-6.8V7.8L12 5.2z"
      stroke="#c7d2fe"
      strokeOpacity="0.35"
      strokeWidth="1"
      strokeLinejoin="round"
    />
    <path
      d="M9.6 9.1a2.4 2.4 0 014.6.9c0 1.4-2.2 1.9-2.2 3.3"
      stroke="#f8fafc"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <circle cx="12" cy="16.2" r="1.2" fill="#e0e7ff" />
  </svg>
);

export const ToolsIcon = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="layerTop" x1="4" y1="3" x2="20" y2="11" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="60%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>
      <linearGradient id="layerMid" x1="4" y1="10" x2="20" y2="18" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#e2e8f0" />
        <stop offset="100%" stopColor="#475569" />
      </linearGradient>
    </defs>
    <path
      d="M12 3.2l8.5 4.4-8.5 4.4-8.5-4.4 8.5-4.4z"
      fill="url(#layerTop)"
      fillOpacity="0.35"
      stroke="url(#layerTop)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M3.5 12l8.5 4.4 8.5-4.4"
      stroke="url(#layerMid)"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3.5 16.4l8.5 4.4 8.5-4.4"
      stroke="#94a3b8"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MyIdIcon = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="idCard" x1="3" y1="5" x2="21" y2="19" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#334155" stopOpacity="0.45" />
      </linearGradient>
      <linearGradient id="idRim" x1="3" y1="5" x2="21" y2="19" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>
    </defs>
    <rect
      x="3"
      y="5.2"
      width="18"
      height="13.6"
      rx="2.8"
      fill="url(#idCard)"
      stroke="url(#idRim)"
      strokeWidth="1.5"
    />
    <circle cx="8.4" cy="10.8" r="2.1" fill="#e2e8f0" fillOpacity="0.25" stroke="#f8fafc" strokeWidth="1.4" />
    <path
      d="M5.8 15.6c.6-1.3 1.5-2 2.6-2s2 .7 2.6 2"
      stroke="#e2e8f0"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M13.2 9.8h4.8M13.2 13h3.6M13.2 15.6h2.2"
      stroke="#cbd5e1"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);
