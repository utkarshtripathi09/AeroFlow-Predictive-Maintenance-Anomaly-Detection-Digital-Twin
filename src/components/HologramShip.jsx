import React from 'react';
import { Rocket, Shield } from 'lucide-react';

export default function HologramShip({ telemetry, status, activeFault }) {
  const { rpm, temp, pressure, vibration, isTrip } = telemetry;

  // Color mapping based on diagnostic states
  const hologramColor = 
    isTrip ? 'var(--neon-crimson)' :
    status === 'CRITICAL' ? 'var(--neon-crimson)' :
    status === 'WARNING' ? 'var(--neon-amber)' : 'var(--neon-cyan)';

  // Pulse rate scales with RPM
  const pulseSpeed = rpm > 0 ? `${Math.max(0.05, 0.4 - (rpm / 10000))}s` : '0s';
  
  // Vibration shakes the hologram model slightly
  const modelVibration = Math.min(8, Math.max(0, (vibration - 1.0) * 1.2));

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      
      {/* Card Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
        <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: hologramColor }}>
          <Rocket size={16} />
          AeroFlow-X Starfighter Hull Sync
        </h4>
        <span style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', color: '#64748b' }}>
          HOLO-MODEL LINKED
        </span>
      </div>

      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
        Physical telemetry is synced to the main propulsion core of the vessel.
      </div>

      {/* Hologram Vector Graphic */}
      <div 
        className="hologram-spaceship"
        style={{ 
          height: '140px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          position: 'relative',
          '--shake-intensity': modelVibration,
          animation: isTrip ? 'none' : 'float 6s ease-in-out infinite'
        }}
      >
        {/* Hologram scanning laser lines sweeping */}
        <div 
          style={{
            position: 'absolute',
            width: '100%',
            height: '2px',
            background: `linear-gradient(90deg, transparent, ${hologramColor}, transparent)`,
            boxShadow: `0 0 10px ${hologramColor}`,
            opacity: isTrip ? 0 : 0.6,
            animation: 'scan-line 3s linear infinite',
            top: 0
          }}
        />
        
        {/* Inject CSS keyframe inline for scan-line so it compiles cleanly */}
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes scan-line {
            0% { top: 10%; }
            50% { top: 90%; }
            100% { top: 10%; }
          }
        `}} />

        <svg 
          width="100%" 
          height="100%" 
          viewBox="0 0 300 130" 
          fill="none" 
          stroke={hologramColor}
          style={{ overflow: 'visible', maxWidth: '280px', transition: 'stroke 0.4s ease' }}
        >
          {/* Grid lines behind spaceship for tech aesthetic */}
          <line x1="10" y1="65" x2="290" y2="65" stroke="rgba(255,255,255,0.02)" strokeWidth="0.5" strokeDasharray="3 3" />
          <line x1="150" y1="10" x2="150" y2="120" stroke="rgba(255,255,255,0.02)" strokeWidth="0.5" strokeDasharray="3 3" />

          {/* Hologram Spaceship Geometry (Wireframe Top-down) */}
          
          {/* Left Wing Outer Edge */}
          <line x1="150" y1="20" x2="60" y2="90" strokeWidth="1.5" />
          {/* Right Wing Outer Edge */}
          <line x1="150" y1="20" x2="240" y2="90" strokeWidth="1.5" />
          
          {/* Left Wing Trailing Edge */}
          <line x1="60" y1="90" x2="115" y2="85" strokeWidth="1.2" />
          {/* Right Wing Trailing Edge */}
          <line x1="240" y1="90" x2="185" y2="85" strokeWidth="1.2" />
          
          {/* Core Fuselage Lines */}
          <line x1="150" y1="20" x2="135" y2="55" strokeWidth="1.2" />
          <line x1="150" y1="20" x2="165" y2="55" strokeWidth="1.2" />
          
          <line x1="135" y1="55" x2="135" y2="95" strokeWidth="1.2" />
          <line x1="165" y1="55" x2="165" y2="95" strokeWidth="1.2" />
          <line x1="135" y1="95" x2="165" y2="95" strokeWidth="1.5" />
          
          {/* Wing Inboard Structs */}
          <line x1="135" y1="55" x2="115" y2="85" strokeWidth="1" />
          <line x1="165" y1="55" x2="185" y2="85" strokeWidth="1" />
          
          {/* Intake pods / Side engine blocks */}
          <rect x="115" y="80" width="12" height="18" rx="2" strokeWidth="1" />
          <rect x="173" y="80" width="12" height="18" rx="2" strokeWidth="1" />

          {/* Left Thruster Flame (animated) */}
          {rpm > 0 && !isTrip && (
            <path 
              className="thruster-flame"
              d="M117 98 L121 115 L125 98 Z" 
              fill={hologramColor}
              stroke="none"
              style={{ '--pulse-speed': pulseSpeed }}
            />
          )}
          {/* Right Thruster Flame (animated) */}
          {rpm > 0 && !isTrip && (
            <path 
              className="thruster-flame"
              d="M175 98 L179 115 L183 98 Z" 
              fill={hologramColor}
              stroke="none"
              style={{ '--pulse-speed': pulseSpeed }}
            />
          )}

          {/* Diagnostic Overlay Lines indicating current fault vectors */}
          {activeFault === 'BEARING_WEAR' && (
            <g>
              <line x1="60" y1="90" x2="30" y2="105" stroke="var(--neon-crimson)" strokeWidth="0.8" strokeDasharray="2 2" />
              <circle cx="60" cy="90" r="4" fill="none" stroke="var(--neon-crimson)" strokeWidth="1.5" className="vibrating-body" style={{ '--shake-intensity': 4 }} />
              <text x="5" y="118" fill="var(--neon-crimson)" fontSize="8" fontFamily="var(--font-mono)">PORT ENG BEARING VIBRATION</text>
            </g>
          )}

          {activeFault === 'COOLING_LEAK' && (
            <g>
              <line x1="150" y1="65" x2="100" y2="40" stroke="var(--neon-crimson)" strokeWidth="0.8" strokeDasharray="2 2" />
              <circle cx="150" cy="65" r="5" fill="none" stroke="var(--neon-crimson)" strokeWidth="1.5" className="vibrating-body" style={{ '--shake-intensity': 3 }} />
              <text x="35" y="32" fill="var(--neon-crimson)" fontSize="8" fontFamily="var(--font-mono)">CORE THERMAL BLEED</text>
            </g>
          )}

          {activeFault === 'SENSOR_DRIFT' && (
            <g>
              <line x1="179" y1="89" x2="225" y2="70" stroke="var(--neon-amber)" strokeWidth="0.8" strokeDasharray="2 2" />
              <circle cx="179" cy="89" r="4" fill="none" stroke="var(--neon-amber)" strokeWidth="1.5" />
              <text x="195" y="62" fill="var(--neon-amber)" fontSize="8" fontFamily="var(--font-mono)">TACHOMETER DESYNC</text>
            </g>
          )}
        </svg>
      </div>

      {/* Structural HUD Info */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px', fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: '#64748b' }}>
        <div>
          SHIELD FREQ: <span style={{ color: hologramColor }}>144.2 GHz</span>
        </div>
        <div style={{ textAlign: 'right' }}>
          SYS COHERENCE: <span style={{ color: isTrip ? 'var(--neon-crimson)' : 'var(--neon-emerald)' }}>{isTrip ? '0.0%' : '99.8%'}</span>
        </div>
      </div>

    </div>
  );
}
