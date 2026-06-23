import React, { useState, useEffect, useRef } from 'react';
import { Users, Radio, Zap, Shield, AlertTriangle, ShieldCheck, Activity, Thermometer, Wind, RefreshCw } from 'lucide-react';

export default function CrewSystems({ 
  telemetry, 
  anomalyScore, 
  modelStatus, 
  onClearFaults, 
  onCalibrate,
  powerAllocation,
  setPowerAllocation,
  shieldIntegrity,
  coolantReserve,
  stabilizerCharge,
  crewStats,
  assignCrewTask,
  onVentCoolant,
  onStabilizerPulse,
  playCommsChirp,
  mlNoiseSuppressionTicks,
  activeFault
}) {
  const { rpm, temp, pressure, vibration, isTrip } = telemetry;
  
  // Scrolling intercom feed history
  const [commsLogHistory, setCommsLogHistory] = useState([
    { id: 1, sender: 'SYS-LOG', msg: 'Vessel intercom link online. Secure channels locked.', time: '00:00:00' }
  ]);
  
  const scrollRef = useRef(null);

  // Auto-scroll intercom log to bottom when history grows
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [commsLogHistory]);

  const addCommsMsg = (sender, msg) => {
    const timeStr = new Date().toLocaleTimeString([], { hour12: false });
    setCommsLogHistory(prev => [
      ...prev,
      { id: Date.now() + Math.random(), sender, msg, time: timeStr }
    ]);
  };

  // Listen to crew exhaustion or task alerts to echo in Comms Log
  useEffect(() => {
    if (crewStats.engineer.stamina <= 0.1 && crewStats.engineer.task !== 'IDLE') {
      addCommsMsg('Chief Δyush YΔdΔv', 'ExhΔusted! InitiΔting core bunk shutdown.');
    }
    if (crewStats.ai.stamina <= 0.1 && crewStats.ai.task !== 'IDLE') {
      addCommsMsg('AI Officer RishΔ', 'Processor nodes fΔtigue. Re-routing sub-cycles.');
    }
  }, [crewStats]);

  // Handle crew intercom manual chirp quote trigger
  const triggerIntercom = (memberKey) => {
    const member = crewStats[memberKey];
    playCommsChirp();

    let quote = '';
    if (isTrip) {
      if (memberKey === 'captain') quote = "Core collapse imminent! All hands prepare for manual eject parameters!";
      if (memberKey === 'engineer') quote = "Magnetic containment shattered! Cooling pumps are locked down!";
      if (memberKey === 'ai') quote = "Model boundaries out-of-sync. Purging covariance arrays immediately.";
    } else if (modelStatus === 'CRITICAL') {
      if (memberKey === 'captain') quote = "Δyush, RishΔ! Anomaly index is breaching 80%. Coordinate mitigation cycles!";
      if (memberKey === 'engineer') quote = "Vibration harmonic stress is buckling the casing! Stabilize power flows!";
      if (memberKey === 'ai') quote = "Mahalanobis covariance indicates severe bearing wear profile. Execute manual venting!";
    } else if (modelStatus === 'WARNING') {
      if (memberKey === 'captain') quote = "Keep a steady eye on these telemetry variances. AI Officer, prepare filters.";
      if (memberKey === 'engineer') quote = "casing temperature is creeping up. Keep the shield generators charged.";
      if (memberKey === 'ai') quote = "Minor correlation deviations detected. Calibrating noise thresholds.";
    } else {
      if (memberKey === 'captain') quote = "AeroFlow system operational. Propulsion alignment looking stable.";
      if (memberKey === 'engineer') quote = "Rotor bearings are operating within 2.0g tolerances. Grid is balanced.";
      if (memberKey === 'ai') quote = "Covariance distance index is optimal. 0% anomaly confidence.";
    }

    addCommsMsg(member.name, quote);
  };

  // Adjust Power Grid Allocation
  const handlePowerChange = (system, value) => {
    const newVal = parseInt(value);
    
    setPowerAllocation(prev => {
      const currentSumWithoutSystem = Object.entries(prev)
        .filter(([key]) => key !== system)
        .reduce((sum, [, val]) => sum + val, 0);

      // Total must stay under 100 MW
      if (currentSumWithoutSystem + newVal > 100) {
        const allowedRemaining = 100 - newVal;
        const scaleFactor = allowedRemaining / (currentSumWithoutSystem || 1);
        
        const nextAllocation = { [system]: newVal };
        Object.entries(prev).forEach(([key, val]) => {
          if (key !== system) {
            nextAllocation[key] = Math.max(0, Math.round(val * scaleFactor));
          }
        });
        
        const total = Object.values(nextAllocation).reduce((a, b) => a + b, 0);
        if (total !== 100) {
          const diff = 100 - total;
          const adjustKey = system === 'shields' ? 'propulsion' : 'shields';
          nextAllocation[adjustKey] = Math.max(0, nextAllocation[adjustKey] + diff);
        }
        return nextAllocation;
      } else {
        return {
          ...prev,
          [system]: newVal
        };
      }
    });
  };

  // Derive subsystem stats
  const shieldEfficiency = (shieldIntegrity * (powerAllocation.shields / 30)).toFixed(1);
  const thrusterThrust = ((rpm * powerAllocation.propulsion) / 1000).toFixed(1);
  const gravityCoreStatus = powerAllocation.gravity >= 10 ? 'STΔBLE (1.0G)' : 'ZERO-G DRIFT (0.0G)';
  const mlSyncRate = Math.min(100, Math.round(powerAllocation.ml * 4));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
      
      {/* 3-Panel Main Grid */}
      <div className="dashboard-grid" style={{ gap: '20px' }}>
        
        {/* LEFT COLUMN: Crew Tactical Stations (Grid Span 7) */}
        <div style={{ gridColumn: 'span 7', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--neon-cyan)', fontSize: '1.05rem', margin: 0 }}>
              <Users size={18} />
              CRΔW OPEΔRATIONS & COMMS LINK
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              
              {/* Member 1: Captain Vane */}
              <div 
                style={{ 
                  border: '1px solid rgba(255, 255, 255, 0.06)', 
                  borderRadius: '10px', 
                  padding: '14px', 
                  background: crewStats.captain.task === 'COORDINΔTING' ? 'rgba(6, 182, 212, 0.03)' : 'rgba(255,255,255,0.01)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <span style={{ fontSize: '2.0rem', filter: crewStats.captain.stamina < 30 ? 'grayscale(0.6)' : 'none' }}>👨‍✈️</span>
                    <div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 'bold', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {crewStats.captain.name}
                        {crewStats.captain.task === 'COORDINΔTING' && (
                          <span style={{ fontSize: '0.62rem', color: 'var(--neon-cyan)', border: '1px solid var(--neon-cyan)', padding: '1px 5px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>
                            [ ACTIVE-DUTY COORDINΔTE ]
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'var(--font-mono)' }}>{crewStats.captain.role}</div>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => triggerIntercom('captain')}
                      className="btn-control"
                      style={{ fontSize: '0.7rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '4px' }}
                      title="Ping Captain Voice Comms"
                    >
                      <Radio size={12} />
                      Comms
                    </button>
                    
                    <button
                      onClick={() => assignCrewTask('captain', 'COORDINΔTING')}
                      disabled={isTrip || crewStats.captain.stamina <= 10}
                      className={`btn-control ${crewStats.captain.task === 'COORDINΔTING' ? 'active-mode' : ''}`}
                      style={{ 
                        fontSize: '0.7rem', 
                        padding: '4px 10px',
                        borderColor: crewStats.captain.task === 'COORDINΔTING' ? 'var(--neon-cyan)' : 'rgba(255,255,255,0.08)',
                        color: crewStats.captain.task === 'COORDINΔTING' ? '#fff' : 'var(--neon-cyan)'
                      }}
                    >
                      {crewStats.captain.task === 'COORDINΔTING' ? 'Stand Down' : 'Coordinate Crew'}
                    </button>
                  </div>
                </div>

                {/* Captain Stats */}
                <div style={{ display: 'flex', gap: '20px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#64748b', marginBottom: '3px', fontFamily: 'var(--font-mono)' }}>
                      <span>STΔMINΔ:</span>
                      <span style={{ color: crewStats.captain.stamina < 30 ? 'var(--neon-crimson)' : '#e2e8f0' }}>{crewStats.captain.stamina}%</span>
                    </div>
                    <div style={{ height: '4px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          height: '100%', 
                          width: `${crewStats.captain.stamina}%`, 
                          background: crewStats.captain.stamina < 35 ? 'linear-gradient(90deg, #ef4444, #f43f5e)' : 'linear-gradient(90deg, #10b981, #06b6d4)',
                          transition: 'width 0.4s ease'
                        }} 
                      />
                    </div>
                  </div>
                  
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#64748b', marginBottom: '3px', fontFamily: 'var(--font-mono)' }}>
                      <span>MENTΔL STRESS:</span>
                      <span style={{ color: crewStats.captain.stress > 60 ? 'var(--neon-amber)' : '#e2e8f0' }}>{crewStats.captain.stress}%</span>
                    </div>
                    <div style={{ height: '4px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          height: '100%', 
                          width: `${crewStats.captain.stress}%`, 
                          background: crewStats.captain.stress > 70 ? 'linear-gradient(90deg, #f43f5e, #c084fc)' : 'linear-gradient(90deg, #3b82f6, #6366f1)',
                          transition: 'width 0.4s ease'
                        }} 
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Member 2: Chief Δyush YΔdΔv */}
              <div 
                style={{ 
                  border: '1px solid rgba(255, 255, 255, 0.06)', 
                  borderRadius: '10px', 
                  padding: '14px', 
                  background: crewStats.engineer.task === 'REPAIRING' ? 'rgba(168, 85, 247, 0.03)' : 'rgba(255,255,255,0.01)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <span style={{ fontSize: '2.0rem', filter: crewStats.engineer.stamina < 30 ? 'grayscale(0.6)' : 'none' }}>⚙️</span>
                    <div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 'bold', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {crewStats.engineer.name}
                        {crewStats.engineer.task === 'REPAIRING' && (
                          <span className="blink-soft" style={{ fontSize: '0.62rem', color: '#c084fc', border: '1px solid #c084fc', padding: '1px 5px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>
                            [ ACTIVE-DUTY REPAIRING ]
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'var(--font-mono)' }}>{crewStats.engineer.role}</div>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => triggerIntercom('engineer')}
                      className="btn-control"
                      style={{ fontSize: '0.7rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '4px' }}
                    >
                      <Radio size={12} />
                      Comms
                    </button>
                    
                    <button
                      onClick={() => assignCrewTask('engineer', 'REPAIRING')}
                      disabled={isTrip || !activeFault || crewStats.engineer.stamina <= 10}
                      className={`btn-control ${crewStats.engineer.task === 'REPAIRING' ? 'active-mode' : ''}`}
                      style={{ 
                        fontSize: '0.7rem', 
                        padding: '4px 10px',
                        borderColor: crewStats.engineer.task === 'REPAIRING' ? '#c084fc' : 'rgba(255,255,255,0.08)',
                        color: crewStats.engineer.task === 'REPAIRING' ? '#fff' : '#c084fc'
                      }}
                      title={!activeFault ? "Deployable only when physical fault is active" : "Assign to fix physical casing faults"}
                    >
                      {crewStats.engineer.task === 'REPAIRING' ? 'Rest' : 'Repair Core'}
                    </button>
                  </div>
                </div>

                {/* Task progress bar for repair */}
                {crewStats.engineer.task === 'REPAIRING' && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.62rem', fontFamily: 'var(--font-mono)', color: '#c084fc', marginBottom: '3px' }}>
                      <span>FIXING: {activeFault ? activeFault.replace('_', ' ') : 'CORE'}</span>
                      <span>{crewStats.engineer.progress}% COMPLETE</span>
                    </div>
                    <div style={{ height: '6px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          height: '100%', 
                          width: `${crewStats.engineer.progress}%`, 
                          background: 'linear-gradient(90deg, #a855f7, #ec4899)',
                          transition: 'width 0.2s linear'
                        }} 
                      />
                    </div>
                  </div>
                )}

                {/* Engineer Stats */}
                <div style={{ display: 'flex', gap: '20px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#64748b', marginBottom: '3px', fontFamily: 'var(--font-mono)' }}>
                      <span>STΔMINΔ:</span>
                      <span style={{ color: crewStats.engineer.stamina < 30 ? 'var(--neon-crimson)' : '#e2e8f0' }}>{crewStats.engineer.stamina}%</span>
                    </div>
                    <div style={{ height: '4px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          height: '100%', 
                          width: `${crewStats.engineer.stamina}%`, 
                          background: crewStats.engineer.stamina < 35 ? 'linear-gradient(90deg, #ef4444, #f43f5e)' : 'linear-gradient(90deg, #10b981, #c084fc)',
                          transition: 'width 0.4s ease'
                        }} 
                      />
                    </div>
                  </div>
                  
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#64748b', marginBottom: '3px', fontFamily: 'var(--font-mono)' }}>
                      <span>MENTΔL STRESS:</span>
                      <span style={{ color: crewStats.engineer.stress > 60 ? 'var(--neon-amber)' : '#e2e8f0' }}>{crewStats.engineer.stress}%</span>
                    </div>
                    <div style={{ height: '4px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          height: '100%', 
                          width: `${crewStats.engineer.stress}%`, 
                          background: crewStats.engineer.stress > 70 ? 'linear-gradient(90deg, #f43f5e, #c084fc)' : 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                          transition: 'width 0.4s ease'
                        }} 
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Member 3: AI Officer RishΔ */}
              <div 
                style={{ 
                  border: '1px solid rgba(255, 255, 255, 0.06)', 
                  borderRadius: '10px', 
                  padding: '14px', 
                  background: crewStats.ai.task === 'OPTIMIZING' ? 'rgba(6, 182, 212, 0.03)' : 'rgba(255,255,255,0.01)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <span style={{ fontSize: '2.0rem', filter: crewStats.ai.stamina < 30 ? 'grayscale(0.6)' : 'none' }}>👩&zwj;💻</span>
                    <div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 'bold', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {crewStats.ai.name}
                        {crewStats.ai.task === 'OPTIMIZING' && (
                          <span className="blink-soft" style={{ fontSize: '0.62rem', color: 'var(--neon-cyan)', border: '1px solid var(--neon-cyan)', padding: '1px 5px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>
                            [ FILTERS OPTIMIZΔTION ]
                          </span>
                        )}
                        {mlNoiseSuppressionTicks > 0 && (
                          <span style={{ fontSize: '0.62rem', color: 'var(--neon-emerald)', border: '1px solid var(--neon-emerald)', padding: '1px 5px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>
                            [ ACTIVE FILTER SYNC: {mlNoiseSuppressionTicks}t ]
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'var(--font-mono)' }}>{crewStats.ai.role}</div>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => triggerIntercom('ai')}
                      className="btn-control"
                      style={{ fontSize: '0.7rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '4px' }}
                    >
                      <Radio size={12} />
                      Comms
                    </button>
                    
                    <button
                      onClick={() => assignCrewTask('ai', 'OPTIMIZING')}
                      disabled={isTrip || crewStats.ai.stamina <= 10}
                      className={`btn-control ${crewStats.ai.task === 'OPTIMIZING' ? 'active-mode' : ''}`}
                      style={{ 
                        fontSize: '0.7rem', 
                        padding: '4px 10px',
                        borderColor: crewStats.ai.task === 'OPTIMIZING' ? 'var(--neon-cyan)' : 'rgba(255,255,255,0.08)',
                        color: crewStats.ai.task === 'OPTIMIZING' ? '#fff' : 'var(--neon-cyan)'
                      }}
                      title="Optimize filter sync to clear bias and suppress telemetry noise"
                    >
                      {crewStats.ai.task === 'OPTIMIZING' ? 'Rest' : 'Optimize Filters'}
                    </button>
                  </div>
                </div>

                {/* Task progress bar for AI filters */}
                {crewStats.ai.task === 'OPTIMIZING' && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.62rem', fontFamily: 'var(--font-mono)', color: 'var(--neon-cyan)', marginBottom: '3px' }}>
                      <span>OPTIMIZING ML NEURΔL BUFFERS</span>
                      <span>{crewStats.ai.progress}% COMPLETE</span>
                    </div>
                    <div style={{ height: '6px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          height: '100%', 
                          width: `${crewStats.ai.progress}%`, 
                          background: 'linear-gradient(90deg, #22d3ee, #06b6d4)',
                          transition: 'width 0.2s linear'
                        }} 
                      />
                    </div>
                  </div>
                )}

                {/* AI Stats */}
                <div style={{ display: 'flex', gap: '20px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#64748b', marginBottom: '3px', fontFamily: 'var(--font-mono)' }}>
                      <span>STΔMINΔ:</span>
                      <span style={{ color: crewStats.ai.stamina < 30 ? 'var(--neon-crimson)' : '#e2e8f0' }}>{crewStats.ai.stamina}%</span>
                    </div>
                    <div style={{ height: '4px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          height: '100%', 
                          width: `${crewStats.ai.stamina}%`, 
                          background: crewStats.ai.stamina < 35 ? 'linear-gradient(90deg, #ef4444, #f43f5e)' : 'linear-gradient(90deg, #10b981, #06b6d4)',
                          transition: 'width 0.4s ease'
                        }} 
                      />
                    </div>
                  </div>
                  
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#64748b', marginBottom: '3px', fontFamily: 'var(--font-mono)' }}>
                      <span>MENTΔL STRESS:</span>
                      <span style={{ color: crewStats.ai.stress > 60 ? 'var(--neon-amber)' : '#e2e8f0' }}>{crewStats.ai.stress}%</span>
                    </div>
                    <div style={{ height: '4px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          height: '100%', 
                          width: `${crewStats.ai.stress}%`, 
                          background: crewStats.ai.stress > 70 ? 'linear-gradient(90deg, #f43f5e, #c084fc)' : 'linear-gradient(90deg, #3b82f6, #06b6d4)',
                          transition: 'width 0.4s ease'
                        }} 
                      />
                    </div>
                  </div>
                </div>
              </div>

            </div>

          </div>

        </div>

        {/* RIGHT COLUMN: Playable Overrides & Power Distributor (Grid Span 5) */}
        <div style={{ gridColumn: 'span 5', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Reactor Power Allocator */}
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--neon-emerald)', fontSize: '1.05rem', margin: 0 }}>
              <Zap size={18} />
              REΔCTOR CORE POWER grid ALLOCΔTOR
            </h3>
            
            <p style={{ fontSize: '0.74rem', color: '#94a3b8', lineHeight: '1.3' }}>
              Distribute 100 MW of power. Low system power feeds random anomalies or triggers deflection shutdowns.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              
              {/* Slider 1: Shields */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
                  <span>Deflector Shield Core:</span>
                  <span style={{ color: powerAllocation.shields < 20 ? 'var(--neon-crimson)' : 'var(--neon-emerald)', fontWeight: 'bold' }}>
                    {powerAllocation.shields} MW
                  </span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={powerAllocation.shields} 
                  onChange={(e) => handlePowerChange('shields', e.target.value)}
                  style={{ width: '100%', accentColor: 'var(--neon-emerald)', cursor: 'pointer' }}
                />
                {powerAllocation.shields < 20 && (
                  <div style={{ fontSize: '0.6rem', color: 'var(--neon-crimson)', fontFamily: 'var(--font-mono)' }}>
                    ⚠️ VULNERΔBLE: Reactor shields decay under high vibrations (&gt; 3.0g).
                  </div>
                )}
              </div>

              {/* Slider 2: Propulsion */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
                  <span>Propulsion Thrusters:</span>
                  <span style={{ color: 'var(--neon-blue)', fontWeight: 'bold' }}>
                    {powerAllocation.propulsion} MW
                  </span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={powerAllocation.propulsion} 
                  onChange={(e) => handlePowerChange('propulsion', e.target.value)}
                  style={{ width: '100%', accentColor: 'var(--neon-blue)', cursor: 'pointer' }}
                />
              </div>

              {/* Slider 3: ML Nodes */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
                  <span>ML Sensor Diagnostics:</span>
                  <span style={{ color: powerAllocation.ml < 20 ? 'var(--neon-amber)' : 'var(--neon-cyan)', fontWeight: 'bold' }}>
                    {powerAllocation.ml} MW
                  </span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={powerAllocation.ml} 
                  onChange={(e) => handlePowerChange('ml', e.target.value)}
                  style={{ width: '100%', accentColor: 'var(--neon-cyan)', cursor: 'pointer' }}
                />
                {powerAllocation.ml < 20 && (
                  <div style={{ fontSize: '0.6rem', color: 'var(--neon-amber)', fontFamily: 'var(--font-mono)' }}>
                    ⚠️ DESYNC RISKS: Telemetry reporting high signal noise bias.
                  </div>
                )}
              </div>

              {/* Slider 4: Gravity Core */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
                  <span>Internal Gravity Matrix:</span>
                  <span style={{ color: powerAllocation.gravity < 10 ? 'var(--neon-crimson)' : 'var(--neon-purple)', fontWeight: 'bold' }}>
                    {powerAllocation.gravity} MW
                  </span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={powerAllocation.gravity} 
                  onChange={(e) => handlePowerChange('gravity', e.target.value)}
                  style={{ width: '100%', accentColor: 'var(--neon-purple)', cursor: 'pointer' }}
                />
                {powerAllocation.gravity < 10 && (
                  <div style={{ fontSize: '0.6rem', color: 'var(--neon-crimson)', fontFamily: 'var(--font-mono)' }}>
                    ⚠️ weightlessness: Zero-G raises crew stress by +1.0/tick!
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Reactor Overrides Control Valve Panel */}
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--neon-crimson)', fontSize: '1.05rem', margin: 0 }}>
              <Activity size={18} />
              REACTOR CORE EMERGENCY OVERRIDES
            </h3>

            {/* Overrides Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              
              {/* Coolant Vent Gauge */}
              <div style={{ border: '1px solid rgba(255,255,255,0.04)', padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', marginBottom: '5px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Thermometer size={14} style={{ color: 'var(--neon-cyan)' }} />
                    Emergency Coolant Capacity:
                  </span>
                  <span style={{ color: coolantReserve < 25 ? 'var(--neon-crimson)' : 'var(--neon-cyan)', fontWeight: 'bold' }}>
                    {coolantReserve.toFixed(1)}%
                  </span>
                </div>
                <div style={{ height: '8px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden', marginBottom: '10px' }}>
                  <div 
                    style={{ 
                      height: '100%', 
                      width: `${coolantReserve}%`, 
                      background: coolantReserve < 25 ? 'linear-gradient(90deg, #ef4444, #f43f5e)' : 'linear-gradient(90deg, #22d3ee, #06b6d4)',
                      transition: 'width 0.3s ease'
                    }} 
                  />
                </div>
                
                <button
                  onClick={onVentCoolant}
                  disabled={isTrip || coolantReserve < 20}
                  className="btn-control"
                  style={{
                    width: '100%',
                    borderColor: 'rgba(6, 182, 212, 0.4)',
                    color: '#22d3ee',
                    fontSize: '0.75rem',
                    padding: '6px',
                    fontFamily: 'var(--font-mono)',
                    letterSpacing: '0.04em',
                    boxShadow: '0 0 10px rgba(6, 182, 212, 0.05)'
                  }}
                >
                  💨 Vent CΔsing Temp (-15°C / Cost: 20%)
                </button>
              </div>

              {/* Stabilizer Charge Gauge */}
              <div style={{ border: '1px solid rgba(255,255,255,0.04)', padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', marginBottom: '5px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Wind size={14} style={{ color: 'var(--neon-purple)' }} />
                    Stabilizer Core Accumulator:
                  </span>
                  <span style={{ color: stabilizerCharge < 25 ? 'var(--neon-crimson)' : 'var(--neon-purple)', fontWeight: 'bold' }}>
                    {stabilizerCharge.toFixed(1)}%
                  </span>
                </div>
                <div style={{ height: '8px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden', marginBottom: '10px' }}>
                  <div 
                    style={{ 
                      height: '100%', 
                      width: `${stabilizerCharge}%`, 
                      background: stabilizerCharge < 25 ? 'linear-gradient(90deg, #ef4444, #f43f5e)' : 'linear-gradient(90deg, #a855f7, #6366f1)',
                      transition: 'width 0.3s ease'
                    }} 
                  />
                </div>
                
                <button
                  onClick={onStabilizerPulse}
                  disabled={isTrip || stabilizerCharge < 25}
                  className="btn-control"
                  style={{
                    width: '100%',
                    borderColor: 'rgba(168, 85, 247, 0.4)',
                    color: '#c084fc',
                    fontSize: '0.75rem',
                    padding: '6px',
                    fontFamily: 'var(--font-mono)',
                    letterSpacing: '0.04em',
                    boxShadow: '0 0 10px rgba(168, 85, 247, 0.05)'
                  }}
                >
                  ⚡ Trigger Dampening Pulse (-1.5g / Cost: 25%)
                </button>
              </div>

            </div>
          </div>

        </div>

      </div>

      {/* Subsystem Real-time Telemetry readouts & System Grid */}
      <div 
        className="glass-panel" 
        style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(4, 1fr)', 
          gap: '15px', 
          padding: '15px',
          background: 'rgba(255,255,255,0.01)',
          borderColor: 'rgba(255,255,255,0.08)'
        }}
      >
        <div style={{ borderRight: '1px solid rgba(255,255,255,0.05)', paddingRight: '10px' }}>
          <span style={{ fontSize: '0.62rem', color: '#64748b', display: 'block', fontFamily: 'var(--font-mono)' }}>SHIELD CORE DEFLECTION</span>
          <span style={{ fontSize: '0.98rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', color: 'var(--neon-emerald)' }}>
            {shieldEfficiency}%
          </span>
          <span style={{ fontSize: '0.58rem', color: '#475569', display: 'block' }}>Scales with shield integrity & core power.</span>
        </div>
        
        <div style={{ borderRight: '1px solid rgba(255,255,255,0.05)', paddingRight: '10px', paddingLeft: '5px' }}>
          <span style={{ fontSize: '0.62rem', color: '#64748b', display: 'block', fontFamily: 'var(--font-mono)' }}>THRUSTER PROPULSIVE FORCE</span>
          <span style={{ fontSize: '0.98rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', color: 'var(--neon-blue)' }}>
            {thrusterThrust} kN
          </span>
          <span style={{ fontSize: '0.58rem', color: '#475569', display: 'block' }}>Estimated kinetic force of main turbine.</span>
        </div>
        
        <div style={{ borderRight: '1px solid rgba(255,255,255,0.05)', paddingRight: '10px', paddingLeft: '5px' }}>
          <span style={{ fontSize: '0.62rem', color: '#64748b', display: 'block', fontFamily: 'var(--font-mono)' }}>LIFE-SUPPORT GRAVITY MΔTRIX</span>
          <span style={{ fontSize: '0.98rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', color: powerAllocation.gravity < 10 ? 'var(--neon-crimson)' : 'var(--neon-purple)' }}>
            {gravityCoreStatus}
          </span>
          <span style={{ fontSize: '0.58rem', color: '#475569', display: 'block' }}>Zero-G shifts crew anxiety parameters.</span>
        </div>
        
        <div style={{ paddingLeft: '5px' }}>
          <span style={{ fontSize: '0.62rem', color: '#64748b', display: 'block', fontFamily: 'var(--font-mono)' }}>ML SENSOR DIAGNOSTIC SYNC</span>
          <span style={{ fontSize: '0.98rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', color: mlSyncRate < 60 ? 'var(--neon-amber)' : 'var(--neon-cyan)' }}>
            {mlSyncRate}%
          </span>
          <span style={{ fontSize: '0.58rem', color: '#475569', display: 'block' }}>Processor speed sync index.</span>
        </div>
      </div>

      {/* Scrolling Intercom voice channel logs */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '180px' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px', margin: '0 0 10px 0' }}>
          <Radio size={14} style={{ color: 'var(--neon-cyan)' }} />
          INTERCOM LIVE CHΔNNEL DIΔLOGUE FEED
        </h3>
        
        <div 
          ref={scrollRef}
          style={{ 
            flexGrow: 1, 
            overflowY: 'auto', 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '8px',
            fontSize: '0.72rem',
            fontFamily: 'var(--font-mono)',
            paddingRight: '5px'
          }}
        >
          {commsLogHistory.map((log) => (
            <div key={log.id} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <span style={{ color: '#475569' }}>[{log.time}]</span>
              <span 
                style={{ 
                  color: 
                    log.sender === 'SYS-LOG' ? 'var(--neon-cyan)' : 
                    log.sender.includes('TripΔthi') ? '#a5f3fc' : 
                    log.sender.includes('YΔdΔv') ? '#c084fc' : '#38bdf8',
                  fontWeight: log.sender === 'SYS-LOG' ? 'normal' : 'bold'
                }}
              >
                {log.sender}:
              </span>
              <span style={{ color: '#e2e8f0' }}>{log.msg}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Grid status summary bar */}
      <div 
        className="glass-panel" 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          padding: '12px 20px',
          background: isTrip ? 'rgba(239, 68, 68, 0.05)' : 'rgba(255,255,255,0.01)',
          borderColor: isTrip ? 'var(--neon-crimson)' : 'rgba(255,255,255,0.08)',
          margin: 0
        }}
      >
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <AlertTriangle size={15} style={{ color: isTrip ? 'var(--neon-crimson)' : 'var(--neon-emerald)' }} />
          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', fontFamily: 'var(--font-sans)', letterSpacing: '0.04em' }}>REΔCTOR POWER MATRIX STATUS</span>
        </div>
        <span style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: isTrip ? 'var(--neon-crimson)' : 'var(--neon-emerald)' }}>
          {isTrip ? 'EMERGENCY SHUTDOWN ΔCTIVE - STΔBILIZER AND COOLΔNT BYPΔSS MΔNIFOLDS LOCKING' : 'REΔCTOR GRID LOCK: 100 / 100 MW ALLOCΔTED - ALL MATRIX CIRCUITS OPERΔTIONΔL'}
        </span>
      </div>

    </div>
  );
}
