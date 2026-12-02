import React from 'react';

const BADGE = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: '1px solid #e8b4c8',
  borderRadius: 999,
  padding: '4px 10px',
  fontSize: 11,
  fontWeight: 600,
  lineHeight: 1.2,
  letterSpacing: 0.4,
  color: '#8a4a68',
  whiteSpace: 'nowrap',
};

export default function ExportLoomBadges({ countermarch, sinkingShaft, multipleTreadles }) {
  const badges = [
    countermarch && 'Countermarch Loom',
    sinkingShaft && 'Sinking Shaft Loom',
    !countermarch && multipleTreadles && 'Tabletop/multiple treadle peddles',
  ].filter(Boolean);

  if (badges.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
      {badges.map((label) => (
        <span key={label} style={BADGE}>
          {label}
        </span>
      ))}
    </div>
  );
}
