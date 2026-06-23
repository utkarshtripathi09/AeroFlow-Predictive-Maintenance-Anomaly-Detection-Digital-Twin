import React from 'react';
import { Eye, HelpCircle } from 'lucide-react';

const SENSOR_CONFIGS = {
  rpm: { label: 'Speed (RPM)', color: 'var(--neon-blue)' },
  temp: { label: 'Temperature', color: 'var(--neon-amber)' },
  pressure: { label: 'Pressure', color: 'var(--neon-cyan)' },
  vibration: { label: 'Vibration', color: 'var(--neon-purple)' }
};

export default function ExplainableConsole({ attributions, anomalyScore, activeFault }) {
  const isHealthy = anomalyScore < 50;

  // Rule-based diagnostic summaries mimicking an expert system tied to SHAP contributions
  const getDiagnosticMessage = () => {
    if (isHealthy) {
      return "Model operations are within standard statistical boundaries. Sensor variance is normal.";
    }
    
    // Sort attributions to find the maximum contributor
    const sorted = Object.entries(attributions).sort((a, b) => b[1] - a[1]);
    const topSensor = sorted[0][0];
    const topVal = sorted[0][1];

    if (topSensor === 'vibration' && topVal > 40) {
      return "Mechanical Correlation Mismatch: High vibration indicates potential rotor misalignment, turbine blade imbalance, or severe bearing wear. Immediate lubrication or dampening check recommended.";
    }
    if (topSensor === 'temp' && topVal > 40) {
      return "Thermal Enclosure Stress: Extreme heat signature detected. Possible cooling system leakage, exhaust back-pressure block, or friction-induced thermal expansion. Check fluid lines.";
    }
    if (topSensor === 'rpm' && topVal > 40) {
      return "Rotational Mismatch Detected: Measured speed does not align with temperature/vibration baselines. Silently drifting sensor values or tachometer calibration failure suspected.";
    }
    if (topSensor === 'pressure' && topVal > 40) {
      return "Pneumatic Envelope Alert: Pressure levels are out-of-sync with fuel flow/RPM. Check turbine compression chambers, combustor seal rings, or valve obstructions.";
    }
    
    return "Compound Anomaly: Multiple sensors are reporting correlated deviations. Potential compound structural loading or systemic calibration decay.";
  };

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem' }}>
          <Eye size={18} style={{ color: 'var(--neon-purple)' }} />
          ExplΔinΔble AI (XAI) DiΔgnostic Monitor
        </h3>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <HelpCircle size={16} style={{ color: '#64748b', cursor: 'help' }} title="SHΔP (ShΔpley Δdditive exPlΔnΔtions) vΔlues represent eΔch sensor's contribution to the ΔnomΔly index." />
        </div>
      </div>

      <div style={{ fontSize: '0.8rem', color: '#a5f3fc', marginBottom: '15px' }}>
        SHΔP (ShΔpley Δdditive exPlΔnΔtions) Δttribution shows how much eΔch telemetry streΔm contributes to the current ΔnomΔly score.
      </div>

      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '15px' }}>
        {isHealthy ? (
          <div 
            style={{ 
              textAlign: 'center', 
              color: '#64748b', 
              padding: '30px 10px', 
              border: '1px dashed rgba(255,255,255,0.05)', 
              borderRadius: '8px',
              fontStyle: 'italic',
              fontSize: '0.85rem'
            }}
          >
            Telemetry stΔble. ExplΔinΔble AI Δttributions will cΔlibrΔte ΔutomΔticΔlly when ΔnomΔlies cross the wΔrning threshold.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {Object.entries(SENSOR_CONFIGS).map(([key, config]) => {
              const percentage = attributions[key] || 0;
              return (
                <div key={key}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
                    <span style={{ color: config.color, fontWeight: 500 }}>{config.label}</span>
                    <span style={{ fontWeight: 'bold', color: '#fff' }}>{percentage}%</span>
                  </div>
                  <div 
                    style={{ 
                      width: '100%', 
                      height: '8px', 
                      backgroundColor: 'rgba(255,255,255,0.03)', 
                      borderRadius: '4px', 
                      overflow: 'hidden' 
                    }}
                  >
                    <div 
                      style={{ 
                        width: `${percentage}%`, 
                        height: '100%', 
                        backgroundColor: config.color, 
                        borderRadius: '4px',
                        boxShadow: `0 0 8px ${config.color}88`,
                        transition: 'width 0.4s ease'
                      }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* AI Inference Explanation Card */}
      <div 
        style={{ 
          marginTop: '15px', 
          padding: '12px', 
          backgroundColor: isHealthy ? 'rgba(255,255,255,0.01)' : 'rgba(59, 130, 246, 0.03)',
          border: '1px solid rgba(255,255,255,0.04)', 
          borderRadius: '8px',
          fontSize: '0.8rem',
          fontFamily: 'var(--font-mono)',
          lineHeight: '1.4'
        }}
      >
        <span style={{ color: isHealthy ? '#64748b' : 'var(--neon-blue)', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>
          MODEL INFERENCE ENGINE:
        </span>
        <span style={{ color: isHealthy ? '#64748b' : '#cbd5e1' }}>
          {getDiagnosticMessage()}
        </span>
      </div>
    </div>
  );
}
