import React from 'react';
import { Shield, ShieldAlert, ShieldX, Hourglass, Thermometer, Gauge, Zap } from 'lucide-react';

export default function MetricsDashboard({ telemetry, anomalyScore, modelStatus, rulInfo, isCalibrating }) {
  const { rpm, temp, pressure, vibration, isTrip } = telemetry;
  
  // Anomaly score gauge path geometry
  const radius = 50;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, anomalyScore) / 100) * circumference;

  // Anomaly color selection
  const anomalyColor = 
    isTrip ? 'var(--neon-crimson)' :
    anomalyScore >= 80 ? 'var(--neon-crimson)' :
    anomalyScore >= 50 ? 'var(--neon-amber)' : 'var(--neon-emerald)';

  const getSystemStatusHeader = () => {
    if (isTrip) return { label: 'CRITICΔL TRIP', desc: 'EMERGENCY THERMΔL/PRESSURE SHUTDOWN', color: 'var(--neon-crimson)', icon: <ShieldX size={20} /> };
    if (isCalibrating) return { label: 'CΔLIBRΔTING', desc: 'ESTΔBLISHING ML COVΔRIΔNCE MΔTRIX', color: 'var(--neon-cyan)', icon: <Zap size={20} className="spinning-blades" style={{ '--spin-speed': '2s' }} /> };
    if (modelStatus === 'CRITICAL') return { label: 'ΔNOMΔLY DETECTED', desc: 'CRITICΔL VΔLUE BOUND BREΔKDOWN', color: 'var(--neon-crimson)', icon: <ShieldAlert size={20} /> };
    if (modelStatus === 'WARNING') return { label: 'HIGH TELEMETRY BIΔS', desc: 'MONITOR RUL ΔND SENSOR CORRELΔTION', color: 'var(--neon-amber)', icon: <ShieldAlert size={20} /> };
    return { label: 'NOMINΔL OPERΔTION', desc: 'MULTI-SENSOR ΔLIGNMENT SECURE', color: 'var(--neon-emerald)', icon: <Shield size={20} /> };
  };

  const statusInfo = getSystemStatusHeader();

  // Progress ring helper
  const renderMiniRing = (value, min, max, color, label, unit) => {
    const normValue = Math.min(1.0, Math.max(0.0, (value - min) / (max - min)));
    const ringRadius = 24;
    const ringCircum = 2 * Math.PI * ringRadius;
    const ringOffset = ringCircum - normValue * ringCircum;
    
    return (
      <div className="gauge-container" style={{ padding: '5px' }}>
        <svg width="60" height="60" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="30" cy="30" r={ringRadius} stroke="rgba(255,255,255,0.05)" strokeWidth="3.5" fill="transparent" />
          <circle 
            cx="30" 
            cy="30" 
            r={ringRadius} 
            stroke={color} 
            strokeWidth="3.5" 
            fill="transparent" 
            strokeDasharray={ringCircum}
            strokeDashoffset={ringOffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.3s ease' }}
          />
        </svg>
        <div className="gauge-value" style={{ fontSize: '0.85rem', color: '#fff', marginTop: '-42px' }}>
          {value}
        </div>
        <div className="gauge-label" style={{ fontSize: '0.6rem', color: '#64748b', marginTop: '14px' }}>
          {label}
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: '100%' }}>
      {/* 1. Status Bar */}
      <div 
        className="glass-panel" 
        style={{ 
          borderLeft: `4px solid ${statusInfo.color}`,
          display: 'flex', 
          alignItems: 'center', 
          gap: '15px',
          padding: '15px 20px',
          background: isTrip ? 'rgba(239, 68, 68, 0.05)' : 'var(--bg-card)'
        }}
      >
        <div style={{ color: statusInfo.color }}>
          {statusInfo.icon}
        </div>
        <div>
          <div style={{ fontWeight: 'bold', fontSize: '1.05rem', color: statusInfo.color, letterSpacing: '-0.01em' }}>
            {statusInfo.label}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'var(--font-mono)' }}>
            {statusInfo.desc}
          </div>
        </div>
      </div>

      {/* 2. Main Metrics Block (Score Gauge + Sensor Gauges) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '20px', flexGrow: 1 }}>
        
        {/* Anomaly Score Gauge */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <h4 style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'uppercase', marginBottom: '15px', letterSpacing: '0.05em' }}>
            ΔnomΔly Index
          </h4>
          
          <div style={{ position: 'relative', width: '120px', height: '120px' }}>
            <svg width="120" height="120" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="60" cy="60" r={radius} stroke="rgba(255,255,255,0.03)" strokeWidth={strokeWidth} fill="transparent" />
              <circle 
                cx="60" 
                cy="60" 
                r={radius} 
                stroke={anomalyColor} 
                strokeWidth={strokeWidth} 
                fill="transparent" 
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                style={{ 
                  transition: 'stroke-dashoffset 0.4s cubic-bezier(0.16, 1, 0.3, 1), stroke 0.3s ease',
                  filter: `drop-shadow(0 0 4px ${anomalyColor}33)`
                }}
              />
            </svg>
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center'
            }}>
              <span style={{ fontSize: '1.8rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', color: '#fff' }}>
                {anomalyScore}
              </span>
              <span style={{ display: 'block', fontSize: '0.65rem', color: '#64748b', marginTop: '-3px' }}>
                SCORE
              </span>
            </div>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '10px', fontFamily: 'var(--font-mono)' }}>
            STATUS: <span style={{ color: anomalyColor, fontWeight: 'bold' }}>{isTrip ? 'FAILED' : modelStatus}</span>
          </div>
        </div>

        {/* Individual Sensor Progress Rings */}
        <div className="glass-panel" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', alignItems: 'center' }}>
          {renderMiniRing(rpm, 1000, 3800, 'var(--neon-blue)', 'Speed', 'rpm')}
          {renderMiniRing(temp, 50, 120, 'var(--neon-amber)', 'Temp', '°C')}
          {renderMiniRing(pressure, 80, 220, 'var(--neon-cyan)', 'Pressure', 'kPa')}
          {renderMiniRing(vibration, 0.5, 6.0, 'var(--neon-purple)', 'Vibration', 'mm/s')}
        </div>
      </div>

      {/* 3. Predictive RUL Section */}
      <div 
        className="glass-panel" 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          padding: '16px 20px',
          background: rulInfo.status !== 'STABLE' ? 'rgba(245, 158, 11, 0.05)' : 'var(--bg-card)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Hourglass 
            size={18} 
            style={{ 
              color: rulInfo.status !== 'STABLE' ? 'var(--neon-amber)' : '#64748b',
              animation: rulInfo.status !== 'STABLE' ? 'pulse-amber 1.5s infinite' : 'none'
            }} 
          />
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>RemΔining Useful Life (RUL)</div>
            <div style={{ fontSize: '0.7rem', color: '#64748b', fontFamily: 'var(--font-mono)' }}>
              LINEΔR REGRESSION TRENDLINE
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          {isTrip ? (
            <span style={{ color: 'var(--neon-crimson)', fontWeight: 'bold', fontSize: '0.9rem', fontFamily: 'var(--font-mono)' }}>
              SYSTEM TRIPPED
            </span>
          ) : rulInfo.status === 'DEGRADING' && rulInfo.value !== null ? (
            <div style={{ color: 'var(--neon-amber)', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: '1.2rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', letterSpacing: '0.02em' }}>
                {rulInfo.value}s
              </span>
              <span style={{ fontSize: '0.6rem', color: '#64748b', textTransform: 'uppercase' }}>
                Est. Time to Failure
              </span>
            </div>
          ) : rulInfo.status === 'IMMINENT_FAILURE' ? (
            <span style={{ color: 'var(--neon-crimson)', fontWeight: 'bold', fontSize: '0.9rem', fontFamily: 'var(--font-mono)', animation: 'pulse-crimson 1s infinite' }}>
              FAILURE IMMINENT
            </span>
          ) : (
            <span style={{ color: 'var(--neon-emerald)', fontWeight: 'bold', fontSize: '0.9rem', fontFamily: 'var(--font-mono)' }}>
              STABLE (100%+)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
