import React, { useState, useEffect } from 'react';
import { Shield, ShieldAlert, Cpu, BarChart2, Radio, Activity, RefreshCw, ZapOff } from 'lucide-react';

export default function ModelDiagnostics({ 
  calibrationLogs, 
  telemetry, 
  anomalyScore, 
  modelStatus, 
  activeFault, 
  onClearFaults 
}) {
  const { rpm, temp, pressure, vibration, isTrip } = telemetry;
  const [thresholdSlider, setThresholdSlider] = useState(50);
  
  // Local states for subsystem scans
  const [scans, setScans] = useState({
    propulsion: { status: 'NOMINAL', loading: false, log: 'Ready' },
    thermal: { status: 'NOMINAL', loading: false, log: 'Ready' },
    compression: { status: 'NOMINAL', loading: false, log: 'Ready' },
    structural: { status: 'NOMINAL', loading: false, log: 'Ready' }
  });
  
  const [stabilizing, setStabilizing] = useState(false);

  // Trigger local subsystem diagnostic sweep simulation
  const runSubsystemScan = (subsystem, sensorKey, baselineMin, baselineMax) => {
    setScans(prev => ({
      ...prev,
      [subsystem]: { ...prev[subsystem], loading: true, log: 'Scanning sector...' }
    }));

    setTimeout(() => {
      const val = telemetry[sensorKey];
      let status = 'NOMINAL';
      let log = '';

      if (val > baselineMax) {
        status = 'OVERLIMIT';
        log = `[ALERT] ${sensorKey.toUpperCase()} exceeded limit (${val}). Bleed valve suggested.`;
      } else if (val < baselineMin) {
        status = 'UNDERLIMIT';
        log = `[ALERT] ${sensorKey.toUpperCase()} low output (${val}). Verify core inlet.`;
      } else {
        status = 'NOMINAL';
        log = `[OK] ${sensorKey.toUpperCase()} baseline synced. Variance: ${(Math.random() * 0.05).toFixed(3)}.`;
      }

      setScans(prev => ({
        ...prev,
        [subsystem]: { status, loading: false, log }
      }));
    }, 1200);
  };

  // Trigger main emergency core stabilization flush
  const triggerCoreStabilization = () => {
    setStabilizing(true);
    setTimeout(() => {
      onClearFaults(); // Resets physical simulator values in App.jsx
      setStabilizing(false);
      // Reset scan logs
      setScans({
        propulsion: { status: 'NOMINAL', loading: false, log: 'Core stabilized. Sync restored.' },
        thermal: { status: 'NOMINAL', loading: false, log: 'Core stabilized. Sync restored.' },
        compression: { status: 'NOMINAL', loading: false, log: 'Core stabilized. Sync restored.' },
        structural: { status: 'NOMINAL', loading: false, log: 'Core stabilized. Sync restored.' }
      });
    }, 1500);
  };

  // Calculate mock binary classification metrics on the fly based on the user's selected threshold
  const computeBinaryMetrics = (threshold) => {
    let tp = 0; let fp = 0; let tn = 0; let fn = 0;

    for (let i = 0; i < 70; i++) {
      const mockScore = 12 + (i % 7) * 4 + (i % 3) * 2;
      if (mockScore >= threshold) fp++;
      else tn++;
    }

    for (let i = 0; i < 30; i++) {
      const mockScore = 48 + (i % 5) * 10 + (i % 3) * 6;
      if (mockScore >= threshold) tp++;
      else fn++;
    }

    const precision = tp + fp > 0 ? (tp / (tp + fp)) : 0;
    const recall = tp + fn > 0 ? (tp / (tp + fn)) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    return {
      tp, fp, tn, fn,
      precision: parseFloat((precision * 100).toFixed(1)),
      recall: parseFloat((recall * 100).toFixed(1)),
      f1: parseFloat((f1 * 100).toFixed(1))
    };
  };

  const metrics = computeBinaryMetrics(thresholdSlider);

  // Radar scanning HUD styling
  const radarGlow = 
    isTrip ? 'var(--neon-crimson)' :
    modelStatus === 'CRITICAL' ? 'var(--neon-crimson)' :
    modelStatus === 'WARNING' ? 'var(--neon-amber)' : 'var(--neon-cyan)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
      
      {/* 1. Subsystem Diagnostics Console & Radar HUD */}
      <div className="dashboard-grid">
        
        {/* LEFT COLUMN: Subsystem Grid & Stabilizer Override (Grid Span 7) */}
        <div style={{ gridColumn: 'span 7', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--neon-cyan)' }}>
                <Cpu size={18} />
                HULL SUBSYSTEM SEC-DIΔGNOSTIC SWEEPS
              </h3>
              <span className="mono-text" style={{ fontSize: '0.65rem', color: '#64748b' }}>ACTIVE TELEMETRY SYNC</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              
              {/* Subsystem 1: Propulsion */}
              <div style={{ border: '1px solid rgba(255,255,255,0.04)', padding: '12px', borderRadius: '8px', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 'bold', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--neon-blue)' }}>Propulsion Core (RPM)</span>
                  <span style={{ color: scans.propulsion.status === 'NOMINAL' ? 'var(--neon-emerald)' : 'var(--neon-crimson)', fontFamily: 'var(--font-mono)' }}>
                    {scans.propulsion.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.65rem', color: '#64748b', fontFamily: 'var(--font-mono)', marginBottom: '8px' }}>
                  {scans.propulsion.log}
                </div>
                <button 
                  onClick={() => runSubsystemScan('propulsion', 'rpm', 1500, 3500)}
                  disabled={scans.propulsion.loading || isTrip}
                  className="btn-control"
                  style={{ width: '100%', fontSize: '0.65rem', padding: '4px' }}
                >
                  {scans.propulsion.loading ? <RefreshCw size={10} className="spinning-blades" /> : 'Run Sector Scan'}
                </button>
              </div>

              {/* Subsystem 2: Thermal */}
              <div style={{ border: '1px solid rgba(255,255,255,0.04)', padding: '12px', borderRadius: '8px', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 'bold', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--neon-amber)' }}>Thermal Exhaust (°C)</span>
                  <span style={{ color: scans.thermal.status === 'NOMINAL' ? 'var(--neon-emerald)' : 'var(--neon-crimson)', fontFamily: 'var(--font-mono)' }}>
                    {scans.thermal.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.65rem', color: '#64748b', fontFamily: 'var(--font-mono)', marginBottom: '8px' }}>
                  {scans.thermal.log}
                </div>
                <button 
                  onClick={() => runSubsystemScan('thermal', 'temp', 60, 95)}
                  disabled={scans.thermal.loading || isTrip}
                  className="btn-control"
                  style={{ width: '100%', fontSize: '0.65rem', padding: '4px' }}
                >
                  {scans.thermal.loading ? <RefreshCw size={10} className="spinning-blades" /> : 'Run Sector Scan'}
                </button>
              </div>

              {/* Subsystem 3: Compression */}
              <div style={{ border: '1px solid rgba(255,255,255,0.04)', padding: '12px', borderRadius: '8px', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 'bold', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--neon-cyan)' }}>Pneumatic Housing (kPa)</span>
                  <span style={{ color: scans.compression.status === 'NOMINAL' ? 'var(--neon-emerald)' : 'var(--neon-crimson)', fontFamily: 'var(--font-mono)' }}>
                    {scans.compression.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.65rem', color: '#64748b', fontFamily: 'var(--font-mono)', marginBottom: '8px' }}>
                  {scans.compression.log}
                </div>
                <button 
                  onClick={() => runSubsystemScan('compression', 'pressure', 100, 200)}
                  disabled={scans.compression.loading || isTrip}
                  className="btn-control"
                  style={{ width: '100%', fontSize: '0.65rem', padding: '4px' }}
                >
                  {scans.compression.loading ? <RefreshCw size={10} className="spinning-blades" /> : 'Run Sector Scan'}
                </button>
              </div>

              {/* Subsystem 4: Structural */}
              <div style={{ border: '1px solid rgba(255,255,255,0.04)', padding: '12px', borderRadius: '8px', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 'bold', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--neon-purple)' }}>Structural Frame (mm/s)</span>
                  <span style={{ color: scans.structural.status === 'NOMINAL' ? 'var(--neon-emerald)' : 'var(--neon-crimson)', fontFamily: 'var(--font-mono)' }}>
                    {scans.structural.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.65rem', color: '#64748b', fontFamily: 'var(--font-mono)', marginBottom: '8px' }}>
                  {scans.structural.log}
                </div>
                <button 
                  onClick={() => runSubsystemScan('structural', 'vibration', 0.8, 3.5)}
                  disabled={scans.structural.loading || isTrip}
                  className="btn-control"
                  style={{ width: '100%', fontSize: '0.65rem', padding: '4px' }}
                >
                  {scans.structural.loading ? <RefreshCw size={10} className="spinning-blades" /> : 'Run Sector Scan'}
                </button>
              </div>

            </div>

            {/* Emergency Core Stabilizer Button */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.78rem', fontWeight: 'bold', display: 'block' }}>Emergency Shield Overdrive & Stabilizer</span>
                <span style={{ fontSize: '0.65rem', color: '#64748b' }}>Flushes reactor core coolant, resets active fault vectors.</span>
              </div>
              
              <button
                onClick={triggerCoreStabilization}
                disabled={stabilizing || (!activeFault && !isTrip)}
                className="btn-control"
                style={{
                  borderColor: activeFault || isTrip ? 'var(--neon-crimson)' : 'rgba(255,255,255,0.06)',
                  color: activeFault || isTrip ? '#fff' : '#475569',
                  background: activeFault || isTrip ? 'rgba(239,68,68,0.15)' : 'transparent',
                  animation: activeFault || isTrip ? 'pulse-crimson 1.5s infinite' : 'none',
                  padding: '10px 20px',
                  fontWeight: 'bold',
                  fontSize: '0.78rem',
                  fontFamily: 'var(--font-display)'
                }}
              >
                {stabilizing ? (
                  <>
                    <RefreshCw size={14} className="spinning-blades" style={{ marginRight: '6px' }} />
                    Flushing...
                  </>
                ) : (
                  <>
                    <ZapOff size={14} style={{ marginRight: '6px' }} />
                    StΔbilize Core
                  </>
                )}
              </button>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Holographic Anomaly Radar Target Sweep (Grid Span 5) */}
        <div style={{ gridColumn: 'span 5', display: 'flex', flexDirection: 'column' }}>
          
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', height: '100%' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem', color: radarGlow, marginBottom: '15px' }}>
              <Radio size={16} className={isTrip || modelStatus === 'CRITICAL' ? 'spinning-blades' : ''} style={{ '--spin-speed': '3s' }} />
              SINGULΔRITY HORIZON SWEEP MONITOR
            </h3>
            
            {/* Animated Rotating Radar Sweep */}
            <div style={{ position: 'relative', width: '180px', height: '180px', margin: '10px 0' }}>
              
              {/* Concentric Radar Grids */}
              <svg width="180" height="180" viewBox="0 0 180 180" style={{ overflow: 'visible' }}>
                <circle cx="90" cy="90" r="80" stroke="rgba(255,255,255,0.03)" strokeWidth="1" fill="none" />
                <circle cx="90" cy="90" r="60" stroke="rgba(255,255,255,0.04)" strokeWidth="1" fill="none" />
                <circle cx="90" cy="90" r="40" stroke="rgba(255,255,255,0.05)" strokeWidth="1" fill="none" />
                <circle cx="90" cy="90" r="20" stroke="rgba(255,255,255,0.06)" strokeWidth="1" fill="none" />
                
                {/* Horizontal / Vertical crosshairs */}
                <line x1="10" y1="90" x2="170" y2="90" stroke="rgba(255,255,255,0.04)" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="90" y1="10" x2="90" y2="170" stroke="rgba(255,255,255,0.04)" strokeWidth="1" strokeDasharray="3 3" />
                
                {/* Center Core Blackhole representation */}
                <circle cx="90" cy="90" r="8" fill="#000" stroke={radarGlow} strokeWidth="1.5" style={{ filter: `drop-shadow(0 0 4px ${radarGlow})` }} />

                {/* Rotating scanning sweep wedge */}
                <g style={{ transformOrigin: '90px 90px', animation: 'spin 4s linear infinite' }}>
                  <path d="M90 90 L90 10 A80 80 0 0 1 146 146 Z" fill={`url(#radarSweepGrad)`} stroke="none" />
                </g>

                {/* Targets/Blips that populate based on anomaly score */}
                {anomalyScore >= 45 && (
                  <g className="vibrating-body" style={{ '--shake-intensity': 2 }}>
                    {/* Anomaly Blips */}
                    <circle cx="130" cy="50" r="4" fill="var(--neon-crimson)" style={{ filter: 'drop-shadow(0 0 6px var(--neon-crimson))' }} />
                    <line x1="90" y1="90" x2="130" y2="50" stroke="var(--neon-crimson)" strokeWidth="0.5" strokeDasharray="2 2" />
                    <text x="138" y="53" fill="var(--neon-crimson)" fontSize="8" fontFamily="var(--font-mono)">CORE BIAS: {anomalyScore}</text>
                  </g>
                )}
                
                {/* Defs for Sweep Gradient */}
                <defs>
                  <linearGradient id="radarSweepGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={radarGlow} stopOpacity="0.22" />
                    <stop offset="100%" stopColor={radarGlow} stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>

            </div>

            <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', marginTop: '8px' }}>
              HORIZON SYNC: <span style={{ color: radarGlow, fontWeight: 'bold' }}>{isTrip ? 'DESYNCED' : modelStatus}</span>
            </div>
            
          </div>

        </div>

      </div>

      {/* 2. Lower Grid: ML Classification Validation Console (Confusion Matrix) */}
      <div className="dashboard-grid">
        
        {/* Confusion Matrix slider control panel (Grid Span 6) */}
        <div style={{ gridColumn: 'span 6', display: 'flex', flexDirection: 'column' }}>
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: '100%' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--neon-emerald)', fontSize: '0.95rem' }}>
              <BarChart2 size={16} />
              ML TARGET CLΔSSIFICΔTION VΔLIDΔTION
            </h3>
            
            <p style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
              Alter the ML alert classification threshold to see its impact on standard binary validation metrics (F1-Score, Precision, and Recall).
            </p>

            <div style={{ margin: '8px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
                <span>Anomaly Sensitivity:</span>
                <span style={{ color: 'var(--neon-cyan)', fontWeight: 'bold' }}>{thresholdSlider} index</span>
              </div>
              <input 
                type="range" 
                min="20" 
                max="80" 
                value={thresholdSlider} 
                onChange={(e) => setThresholdSlider(parseInt(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--neon-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', textAlign: 'center' }}>
              <div style={{ border: '1px solid rgba(255,255,255,0.04)', padding: '6px', borderRadius: '6px' }}>
                <div style={{ fontSize: '0.6rem', color: '#64748b' }}>PRECISION</div>
                <div style={{ fontSize: '1rem', fontWeight: 'bold', color: 'var(--neon-cyan)', fontFamily: 'var(--font-mono)' }}>{metrics.precision}%</div>
              </div>
              <div style={{ border: '1px solid rgba(255,255,255,0.04)', padding: '6px', borderRadius: '6px' }}>
                <div style={{ fontSize: '0.6rem', color: '#64748b' }}>RECALL</div>
                <div style={{ fontSize: '1rem', fontWeight: 'bold', color: 'var(--neon-amber)', fontFamily: 'var(--font-mono)' }}>{metrics.recall}%</div>
              </div>
              <div style={{ border: '1px solid rgba(255,255,255,0.04)', padding: '6px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.02)' }}>
                <div style={{ fontSize: '0.6rem', color: '#64748b' }}>F1-SCORE</div>
                <div style={{ fontSize: '1rem', fontWeight: 'bold', color: 'var(--neon-emerald)', fontFamily: 'var(--font-mono)' }}>{metrics.f1}%</div>
              </div>
            </div>
          </div>
        </div>

        {/* 2x2 Grid display (Grid Span 6) */}
        <div style={{ gridColumn: 'span 6', display: 'flex', flexDirection: 'column' }}>
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '8px', height: '100%', justifyContent: 'center' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr 2fr', gap: '6px', fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}>
              <div></div>
              <div style={{ textAlign: 'center', fontWeight: 'bold', color: '#64748b' }}>PREDICTED NOMINAL</div>
              <div style={{ textAlign: 'center', fontWeight: 'bold', color: '#64748b' }}>PREDICTED ANOMALY</div>
              
              <div style={{ display: 'flex', alignItems: 'center', fontWeight: 'bold', color: '#64748b' }}>ACTUAL NOMINAL</div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '4px', textAlign: 'center' }}>
                <span style={{ display: 'block', fontSize: '0.9rem', fontWeight: 'bold', color: '#fff' }}>{metrics.tn}</span>
                TN (Normal)
              </div>
              <div style={{ background: 'rgba(239, 68, 68, 0.03)', padding: '8px', borderRadius: '4px', textAlign: 'center' }}>
                <span style={{ display: 'block', fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--neon-crimson)' }}>{metrics.fp}</span>
                FP (False Alarm)
              </div>

              <div style={{ display: 'flex', alignItems: 'center', fontWeight: 'bold', color: '#64748b' }}>ACTUAL FAULT</div>
              <div style={{ background: 'rgba(239, 68, 68, 0.03)', padding: '8px', borderRadius: '4px', textAlign: 'center' }}>
                <span style={{ display: 'block', fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--neon-crimson)' }}>{metrics.fn}</span>
                FN (Missed)
              </div>
              <div style={{ background: 'rgba(16, 185, 129, 0.04)', padding: '8px', borderRadius: '4px', textAlign: 'center' }}>
                <span style={{ display: 'block', fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--neon-emerald)' }}>{metrics.tp}</span>
                TP (Detected)
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* 3. Lower Row: Calibration Log History */}
      <div className="glass-panel" style={{ width: '100%' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--neon-purple)', marginBottom: '12px', fontSize: '0.95rem' }}>
          <Cpu size={16} />
          ONLINE ANOMALY DETECTOR TRAINING CALIBRATION LOGS
        </h3>
        
        {calibrationLogs.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#64748b', fontSize: '0.78rem', padding: '25px 0', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: '6px' }}>
            No calibration runs recorded yet. Start simulation and trigger "Calibrate Model" from the dashboard.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: '#64748b' }}>
                  <th style={{ padding: '6px' }}>LOG ID</th>
                  <th style={{ padding: '6px' }}>TIMESTAMP</th>
                  <th style={{ padding: '6px' }}>OPERATING MODE</th>
                  <th style={{ padding: '6px' }}>METHODOLOGY</th>
                  <th style={{ padding: '6px' }}>WARN/CRIT THRESHOLDS</th>
                  <th style={{ padding: '6px' }}>RPM MEAN</th>
                  <th style={{ padding: '6px' }}>TEMP MEAN</th>
                  <th style={{ padding: '6px' }}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {calibrationLogs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', color: '#cbd5e1' }}>
                    <td style={{ padding: '6px', color: 'var(--neon-cyan)' }}>#{(log.id % 10000)}</td>
                    <td style={{ padding: '6px' }}>{new Date(log.timestamp).toLocaleTimeString()}</td>
                    <td style={{ padding: '6px', fontWeight: 'bold' }}>{log.mode}</td>
                    <td style={{ padding: '6px' }}>{log.useMahalanobis ? 'Mahalanobis Covariance' : 'Euclidean Z-Score'}</td>
                    <td style={{ padding: '6px' }}>{log.warnThreshold} / {log.criticalThreshold}</td>
                    <td style={{ padding: '6px' }}>{log.means.rpm.toFixed(1)} rpm</td>
                    <td style={{ padding: '6px' }}>{log.means.temp.toFixed(1)} °C</td>
                    <td style={{ padding: '6px', color: 'var(--neon-emerald)', fontWeight: 'bold' }}>ACTIVE</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
