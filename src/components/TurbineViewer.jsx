import React from 'react';
import { Cpu } from 'lucide-react';

export default function TurbineViewer({ telemetry, status }) {
  const { rpm, temp, pressure, vibration } = telemetry;
  
  // Calculate animation parameters
  // RPM baseline normal is 2500. Spin duration in seconds.
  const spinSpeed = rpm > 0 ? `${Math.max(0.1, 5 - (rpm / 800))}s` : '0s';
  
  // Vibration baseline normal is 2.0. Scale vibration intensity for CSS shake.
  const shakeIntensity = Math.min(10, Math.max(0, (vibration - 1.0) * 1.5));
  
  // Temperature normal is 75. Heat opacity ranges 0 to 1 based on temp 60 to 115.
  const heatOpacity = Math.min(1.0, Math.max(0.0, (temp - 60) / 55));
  
  // Dynamic status glow color
  const glowColor = 
    status === 'CRITICAL' ? 'var(--neon-crimson)' : 
    status === 'WARNING' ? 'var(--neon-amber)' : 'var(--neon-emerald)';

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem' }}>
          <Cpu size={18} style={{ color: glowColor }} />
          DigitΔl Twin Engine SimulΔtor
        </h3>
        <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: '#64748b' }}>
          SYSTEM TACTILE FEEDBACK
        </span>
      </div>
      
      <div 
        className="turbine-stage vibrating-body" 
        style={{ 
          flexGrow: 1, 
          minHeight: '220px', 
          display: 'flex', 
          position: 'relative',
          '--spin-speed': spinSpeed,
          '--shake-intensity': shakeIntensity
        }}
      >
        {/* Dynamic Glowing Background representing thermal signature */}
        <div 
          style={{
            position: 'absolute',
            width: '280px',
            height: '140px',
            borderRadius: '70px',
            background: 'radial-gradient(ellipse, rgba(239, 68, 68, 0.4) 0%, rgba(245, 158, 11, 0.1) 50%, transparent 100%)',
            opacity: heatOpacity,
            filter: 'blur(20px)',
            transition: 'opacity 0.3s ease',
            zIndex: 0
          }}
        />

        {/* Jet Engine / Turbine SVG Casing */}
        <svg 
          width="100%" 
          height="100%" 
          viewBox="0 0 450 200" 
          fill="none" 
          style={{ zIndex: 1, overflow: 'visible', maxWidth: '400px' }}
        >
          {/* Intake Casing (Left) */}
          <path d="M40 70 L90 50 L90 150 L40 130 Z" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <path d="M40 70 Q25 100 40 130 Z" fill="#334155" stroke="#475569" strokeWidth="1.5" />
          
          {/* Compressor Casing (Center-Left) */}
          <rect x="90" y="50" width="100" height="100" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <line x1="110" y1="50" x2="110" y2="150" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="135" y1="50" x2="135" y2="150" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="160" y1="50" x2="160" y2="150" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />
          
          {/* Combustor Chamber (Center-Right - Glows orange/red) */}
          <rect x="190" y="40" width="110" height="120" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <rect 
            x="195" 
            y="45" 
            width="100" 
            height="110" 
            rx="4" 
            fill="url(#fireGlow)" 
            style={{ 
              opacity: heatOpacity, 
              transition: 'opacity 0.4s ease'
            }} 
          />
          
          {/* Exhaust Casing (Right) */}
          <path d="M300 40 L380 65 L380 135 L300 160 Z" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          
          {/* Exhaust Exit / Nozzle */}
          <path d="M380 65 L410 75 L410 125 L380 135 Z" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
          
          {/* Turbine Shaft */}
          <rect x="70" y="94" width="280" height="12" fill="#64748b" stroke="#334155" strokeWidth="1" />
          
          {/* Turbine Spinning Blades (Visual representations of fans) */}
          <g className="spinning-blades" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            {/* Fan 1 (Intake Fan) */}
            <line x1="80" y1="60" x2="80" y2="140" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
            <line x1="50" y1="100" x2="110" y2="100" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
            <line x1="59" y1="79" x2="101" y2="121" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
            <line x1="59" y1="121" x2="101" y2="79" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
            <circle cx="80" cy="100" r="10" fill="#cbd5e1" stroke="#475569" />
          </g>

          <g className="spinning-blades" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            {/* Fan 2 (Compressor Stage Fan) */}
            <line x1="140" y1="55" x2="140" y2="145" stroke="#475569" strokeWidth="4" />
            <line x1="95" y1="100" x2="185" y2="100" stroke="#475569" strokeWidth="4" />
            <circle cx="140" cy="100" r="8" fill="#94a3b8" />
          </g>

          <g className="spinning-blades" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            {/* Fan 3 (Turbine Exhaust Stage Fan) */}
            <line x1="330" y1="48" x2="330" y2="152" stroke="#ef4444" strokeWidth="5" style={{ opacity: Math.max(0.3, heatOpacity) }} />
            <line x1="278" y1="100" x2="382" y2="100" stroke="#f59e0b" strokeWidth="5" style={{ opacity: Math.max(0.3, heatOpacity) }} />
            <circle cx="330" cy="100" r="12" fill="#e2e8f0" stroke="#334155" />
          </g>

          {/* Mounting brackets */}
          <rect x="120" y="150" width="15" height="15" fill="#334155" />
          <rect x="250" y="160" width="15" height="15" fill="#334155" />
          <line x1="0" y1="170" x2="450" y2="170" stroke="#334155" strokeWidth="3" />

          {/* Gradients */}
          <defs>
            <radialGradient id="fireGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="60%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#1e293b" stopOpacity="0" />
            </radialGradient>
          </defs>
        </svg>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '15px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px' }}>
        <div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Mechanical Vibration</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px' }}>
            <span style={{ fontSize: '1.2rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', color: vibration > 4 ? 'var(--neon-crimson)' : vibration > 2.8 ? 'var(--neon-amber)' : 'var(--neon-emerald)' }}>
              {vibration}
            </span>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>mm/s</span>
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Thermal Load</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px' }}>
            <span style={{ fontSize: '1.2rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', color: temp > 100 ? 'var(--neon-crimson)' : temp > 88 ? 'var(--neon-amber)' : 'var(--neon-emerald)' }}>
              {temp}
            </span>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>°C</span>
          </div>
        </div>
      </div>
    </div>
  );
}
