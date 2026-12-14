import React from 'react';

export default function AmbientBackdrop() {
  return (
    <div className="ambient-backdrop" aria-hidden="true">
      <div className="ambient-orb orb-1" />
      <div className="ambient-orb orb-2" />
      <div className="ambient-orb orb-3" />

      <span className="ambient-sparkle sp-1" />
      <span className="ambient-sparkle sp-2" />
      <span className="ambient-sparkle sp-3" />
      <span className="ambient-sparkle sp-4" />
      <span className="ambient-sparkle sp-5" />
    </div>
  );
}
