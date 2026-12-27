export function StatusIcon({ variant, size = 12 }) {
  if (variant === 'confirmed') {
    return (
      <svg
        className="status-icon"
        width={size}
        height={size}
        viewBox="0 0 12 12"
        aria-hidden="true"
      >
        <circle cx="6" cy="6" r="4.5" fill="currentColor" />
      </svg>
    );
  }
  if (variant === 'unclear') {
    return (
      <svg
        className="status-icon"
        width={size}
        height={size}
        viewBox="0 0 12 12"
        aria-hidden="true"
      >
        <polygon points="6,1 11,6 6,11 1,6" fill="currentColor" />
      </svg>
    );
  }
  if (variant === 'excluded') {
    return (
      <svg
        className="status-icon"
        width={size}
        height={size}
        viewBox="0 0 12 12"
        aria-hidden="true"
      >
        <rect
          x="1.5"
          y="1.5"
          width="9"
          height="9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <line
          x1="3.5"
          y1="6"
          x2="8.5"
          y2="6"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    );
  }
  // missing
  return (
    <svg
      className="status-icon"
      width={size}
      height={size}
      viewBox="0 0 12 12"
      aria-hidden="true"
    >
      <circle
        cx="6"
        cy="6"
        r="4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

const LABELS = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
  excluded: 'Out of scope',
};

export function StatusBadge({ variant, label }) {
  return (
    <span className={`status-badge status-badge--${variant}`}>
      <StatusIcon variant={variant} />
      <span>{label || LABELS[variant]}</span>
    </span>
  );
}
