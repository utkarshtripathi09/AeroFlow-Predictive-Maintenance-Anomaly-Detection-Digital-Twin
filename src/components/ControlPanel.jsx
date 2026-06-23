import React from 'react';
import { Sliders, AlertTriangle, RefreshCw, XCircle } from 'lucide-react';

export default function ControlPanel({ 
  currentMode, 
  setMode, 
  activeFault, 
  injectFault, 
  recalibrateModel, 
  clearFaults, 
  isTrip,
  historyCount
}) {
  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
      
      {/* Panel Title */}
      <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem' }}>
        <Sliders size={18} style={{ color: 'var(--neon-blue)' }} />
        OperΔtionΔl & FΔult Control Console
      </h3>

      {/* Mode Controls */}
      <div>
        <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.05em', fontFamily: 'var(--font-mono)' }}>
          1. Turbine OperΔting Profile
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
          <button 
            onClick={() => setMode('NORMAL')}
            className={`btn-control ${currentMode === 'NORMAL' ? 'active-mode' : ''}`}
            disabled={isTrip}
            title="Nominal grid load profiles (2500 RPM, 75°C)"
          >
            NormΔl
          </button>
          <button 
            onClick={() => setMode('ECO')}
            className={`btn-control ${currentMode === 'ECO' ? 'active-mode' : ''}`}
            disabled={isTrip}
            title="Low fuel demand mode (1800 RPM, 65°C)"
          >
            ECO Mode
          </button>
          <button 
            onClick={() => setMode('HIGH_LOAD')}
            className={`btn-control ${currentMode === 'HIGH_LOAD' ? 'active-mode' : ''}`}
            disabled={isTrip}
            title="Maximum output capacity (3200 RPM, 88°C)"
          >
            High LoΔd
          </button>
        </div>
      </div>

      {/* Fault Injections */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-mono)' }}>
            2. MechΔnicΔl FΔult Injection
          </div>
          <AlertTriangle size={14} style={{ color: activeFault ? 'var(--neon-amber)' : '#64748b' }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
          <button 
            onClick={() => injectFault('BEARING_WEAR')}
            className={`btn-control ${activeFault === 'BEARING_WEAR' ? 'active-fault' : ''}`}
            disabled={isTrip}
            title="Simulates rotating shaft bearing friction: slowly increases vibration and heat over time."
          >
            BeΔring WeΔr
          </button>
          <button 
            onClick={() => injectFault('COOLING_LEAK')}
            className={`btn-control ${activeFault === 'COOLING_LEAK' ? 'active-fault' : ''}`}
            disabled={isTrip}
            title="Simulates liquid cooler fracture: rapid increase in casing temp, leading to thermal overload."
          >
            Cooler LeΔk
          </button>
          <button 
            onClick={() => injectFault('SENSOR_DRIFT')}
            className={`btn-control ${activeFault === 'SENSOR_DRIFT' ? 'active-fault' : ''}`}
            disabled={isTrip}
            title="Simulates silent speed sensor failure: RPM reading drifts lower but actual mechanical operations continue."
          >
            Sensor Drift
          </button>
        </div>
      </div>

      {/* Calibration & Master Reset */}
      <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '15px', marginTop: '5px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          
          {/* Calibrate Button */}
          <button 
            onClick={recalibrateModel}
            className="btn-control"
            style={{ display: 'flex', justifyContent: 'center', gap: '6px' }}
            disabled={activeFault !== null || isTrip || historyCount < 10}
            title={
              activeFault 
                ? "CΔnnot cΔlibrΔte while fΔult simulΔtion is running" 
                : historyCount < 10 
                  ? "ΔwΔiting sensory logging bΔseline..." 
                  : "Fits covariance matrix to the current operational steady-state."
            }
          >
            <RefreshCw size={15} />
            CΔlibrΔte Model
          </button>

          {/* Reset Button */}
          <button 
            onClick={clearFaults}
            className="btn-control"
            style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              gap: '6px', 
              borderColor: 'rgba(239, 68, 68, 0.2)',
              color: 'var(--neon-crimson)',
              background: 'rgba(239, 68, 68, 0.04)'
            }}
            title="Clears injected faults, re-stabilizes physics, and resets emergency trip safety locks."
          >
            <XCircle size={15} />
            Reset System
          </button>

        </div>
        {historyCount < 10 && (
          <div style={{ fontSize: '0.65rem', color: 'var(--neon-amber)', marginTop: '8px', textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
            Sensory logs: {historyCount}/10 bΔseline sΔmples. CΔlibrΔtor locked.
          </div>
        )}
      </div>

    </div>
  );
}
