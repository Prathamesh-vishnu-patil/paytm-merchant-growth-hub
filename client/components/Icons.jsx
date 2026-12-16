export function PaytmLogo() {
  return (
    <span className="paytm-wordmark" aria-label="Paytm">
      <span className="paytm-pay">pay</span>
      <span className="paytm-tm">tm</span>
    </span>
  );
}

export function BrandBadge({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="brandBg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00B9F1" />
          <stop offset="100%" stopColor="#0052B4" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#brandBg)" fillOpacity="0.16" />
      <rect x="7.5" y="20" width="4.2" height="8" rx="1.6" fill="#00B9F1" />
      <rect x="14.9" y="15.5" width="4.2" height="12.5" rx="1.6" fill="#0077D6" />
      <rect x="22.3" y="11" width="4.2" height="17" rx="1.6" fill="#002E6E" />
      <path d="M7.5 14.5L14.5 9.5L19.5 12.2L27.5 6.5" stroke="#00B9F1" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M23.5 6.3H27.8V10.5" stroke="#00B9F1" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Icon({ name, size = 18, className = '' }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    'aria-hidden': true,
  };

  switch (name) {
    case 'dashboard':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="13" y="3" width="8" height="5" rx="2" />
          <rect x="13" y="10" width="8" height="11" rx="2" />
          <rect x="3" y="13" width="8" height="8" rx="2" />
        </svg>
      );
    case 'analytics':
      return (
        <svg {...props}>
          <path d="M3 20h18" />
          <path d="M7 16v-4" />
          <path d="M12 16V8" />
          <path d="M17 16V5" />
          <path d="M5 9l5-4 4 3 5-4" />
        </svg>
      );
    case 'transactions':
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="M3 10h18" />
          <path d="M7 15h4" />
        </svg>
      );
    case 'reconciliation':
      return (
        <svg {...props}>
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1.5" />
          <path d="M9 14l2 2 4-4" />
        </svg>
      );
    case 'rewards':
      return (
        <svg {...props}>
          <path d="M8 21h8" />
          <path d="M12 17v4" />
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
          <path d="M7 6H4.5a1.5 1.5 0 0 0 0 3H7" />
          <path d="M17 6h2.5a1.5 1.5 0 0 1 0 3H17" />
        </svg>
      );
    case 'console':
      return (
        <svg {...props}>
          <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case 'store':
      return (
        <svg {...props}>
          <path d="M4 10l1.5-5h13L20 10" />
          <path d="M4 10v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9" />
          <path d="M9 20v-5h6v5" />
          <path d="M4 10a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...props}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case 'refresh':
      return (
        <svg {...props}>
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <path d="M21 3v6h-6" />
        </svg>
      );
    case 'rupee':
      return (
        <svg {...props}>
          <path d="M7 5h10" />
          <path d="M7 9.5h10" />
          <path d="M7 5c3.5 0 5.5 1.8 5.5 4.5S10.5 14 7 14l7.5 6" />
        </svg>
      );
    case 'checkCircle':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9 12.2l2 2 4.2-4.2" />
        </svg>
      );
    case 'alertCircle':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5" />
          <circle cx="12" cy="16.2" r="0.6" fill="currentColor" />
        </svg>
      );
    case 'alertTriangle':
      return (
        <svg {...props}>
          <path d="M10.3 4.3L2.6 17.5A1.8 1.8 0 0 0 4.2 20h15.6a1.8 1.8 0 0 0 1.6-2.5L13.7 4.3a1.9 1.9 0 0 0-3.4 0z" />
          <path d="M12 9.5v4.2" />
          <circle cx="12" cy="16.5" r="0.6" fill="currentColor" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...props}>
          <path d="M7 4h10" />
          <path d="M7 20h10" />
          <path d="M8 4v3.2a4 4 0 0 0 1.7 3.3L12 12l2.3-1.5A4 4 0 0 0 16 7.2V4" />
          <path d="M8 20v-3.2a4 4 0 0 1 1.7-3.3L12 12l2.3 1.5a4 4 0 0 1 1.7 3.3V20" />
        </svg>
      );
    case 'heartPulse':
      return (
        <svg {...props}>
          <path d="M19.5 12.6L12 20l-7.5-7.4a5 5 0 0 1 7.1-7.1l.4.4.4-.4a5 5 0 0 1 7.1 7.1z" />
          <path d="M7 12h2.5l1.5-2.5 2 5 1.5-2.5H17" />
        </svg>
      );
    case 'search':
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.8-3.8" />
        </svg>
      );
    case 'download':
      return (
        <svg {...props}>
          <path d="M12 4v11" />
          <path d="M7.5 11.5L12 16l4.5-4.5" />
          <path d="M5 20h14" />
        </svg>
      );
    case 'arrowRight':
      return (
        <svg {...props}>
          <path d="M5 12h14" />
          <path d="M13 6l6 6-6 6" />
        </svg>
      );
    case 'close':
      return (
        <svg {...props}>
          <path d="M6 6l12 12" />
          <path d="M18 6L6 18" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...props}>
          <path d="M13 3L4 14h7l-1 7 9-11h-7l1-7z" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg {...props}>
          <path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4L12 3z" />
          <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...props}>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </svg>
      );
    case 'trendUp':
      return (
        <svg {...props}>
          <path d="M3 17l6-6 4 4 8-8" />
          <path d="M15 7h6v6" />
        </svg>
      );
    case 'info':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" />
          <circle cx="12" cy="8" r="0.6" fill="currentColor" />
        </svg>
      );
    default:
      return null;
  }
}
