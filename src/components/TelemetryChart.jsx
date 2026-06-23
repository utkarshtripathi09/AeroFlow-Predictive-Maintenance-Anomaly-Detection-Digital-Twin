import React, { useRef, useEffect, useState } from 'react';
import { Activity } from 'lucide-react';

const SENSOR_CONFIGS = {
  rpm: { label: 'RPM', color: '#3b82f6', min: 1000, max: 3800, unit: 'rpm' },
  temp: { label: 'Temperature', color: '#f97316', min: 50, max: 120, unit: '°C' },
  pressure: { label: 'Pressure', color: '#06b6d4', min: 80, max: 220, unit: 'kPa' },
  vibration: { label: 'Vibration', color: '#8b5cf6', min: 0.5, max: 6.0, unit: 'mm/s' }
};

export default function TelemetryChart({ history }) {
  const canvasRef = useRef(null);
  const [activeSensors, setActiveSensors] = useState({
    rpm: true,
    temp: true,
    pressure: true,
    vibration: true
  });
  
  const [hoverIndex, setHoverIndex] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const toggleSensor = (sensor) => {
    setActiveSensors(prev => ({ ...prev, [sensor]: !prev[sensor] }));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI displays (retina screens)
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Background Clear
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(5, 7, 16, 0.12)';
    ctx.fillRect(0, 0, width, height);

    // Padding
    const paddingLeft = 45;
    const paddingRight = 15;
    const paddingTop = 20;
    const paddingBottom = 25;
    const plotWidth = width - paddingLeft - paddingRight;
    const plotHeight = height - paddingTop - paddingBottom;

    // Draw Grid Lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    
    // Horizontal Grid Lines (5 sections)
    for (let i = 0; i <= 4; i++) {
      const y = paddingTop + (i / 4) * plotHeight;
      ctx.beginPath();
      ctx.moveTo(paddingLeft, y);
      ctx.lineTo(width - paddingRight, y);
      ctx.stroke();
      
      // Percentage indicator
      ctx.fillStyle = '#475569';
      ctx.font = '9px "Space Mono", monospace';
      ctx.fillText(`${100 - i * 25}%`, 10, y + 3);
    }

    // Vertical Grid Lines (based on capacity, say last 60 seconds / ticks)
    const maxTicks = 60;
    const gridSpacing = 10; // Grid line every 10 ticks
    for (let i = 0; i <= maxTicks; i += gridSpacing) {
      const x = paddingLeft + (i / maxTicks) * plotWidth;
      ctx.beginPath();
      ctx.moveTo(x, paddingTop);
      ctx.lineTo(x, height - paddingBottom);
      ctx.stroke();
    }

    // Time indicators on X axis
    ctx.fillStyle = '#64748b';
    ctx.font = '9px "Space Mono", monospace';
    ctx.fillText('-30s', paddingLeft, height - 10);
    ctx.fillText('-15s', paddingLeft + 0.5 * plotWidth - 10, height - 10);
    ctx.fillText('Live', width - paddingRight - 15, height - 10);

    if (history.length < 2) {
      ctx.fillStyle = '#64748b';
      ctx.font = '12px "Orbitron", sans-serif';
      ctx.fillText('Awaiting sensory telemetry stream...', width / 2 - 100, height / 2);
      return;
    }

    // Draw Lines for Active Sensors
    Object.entries(SENSOR_CONFIGS).forEach(([key, config]) => {
      if (!activeSensors[key]) return;

      const points = [];
      const historyLength = history.length;
      
      // Calculate coordinates
      for (let i = 0; i < historyLength; i++) {
        // Map ticks to fit the right-hand edge of the graph
        const tickIndex = maxTicks - (historyLength - 1 - i);
        const x = paddingLeft + (tickIndex / maxTicks) * plotWidth;
        
        // Normalize value between min and max bounds
        const val = history[i][key];
        const normalized = Math.min(1.0, Math.max(0.0, (val - config.min) / (config.max - config.min)));
        const y = height - paddingBottom - normalized * plotHeight;
        
        points.push({ x, y });
      }

      if (points.length < 2) return;

      // Draw Gradient Shading under the line
      ctx.save();
      const fillGrad = ctx.createLinearGradient(0, paddingTop, 0, height - paddingBottom);
      fillGrad.addColorStop(0, `${config.color}1e`); // very faint color at top
      fillGrad.addColorStop(1, `${config.color}00`); // fade to transparent
      ctx.fillStyle = fillGrad;
      
      ctx.beginPath();
      ctx.moveTo(points[0].x, height - paddingBottom);
      points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.lineTo(points[points.length - 1].x, height - paddingBottom);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Draw Line (glowing)
      ctx.save();
      ctx.strokeStyle = config.color;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = config.color;
      ctx.shadowBlur = 4;
      
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();
      ctx.restore();
    });

    // Draw Hover Indicator Vertical Line
    if (hoverIndex !== null && hoverIndex < history.length) {
      const historyLength = history.length;
      const tickIndex = maxTicks - (historyLength - 1 - hoverIndex);
      const x = paddingLeft + (tickIndex / maxTicks) * plotWidth;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, paddingTop);
      ctx.lineTo(x, height - paddingBottom);
      ctx.stroke();
      ctx.setLineDash([]); // Reset dashed lines
      
      // Draw points at intersection
      Object.entries(SENSOR_CONFIGS).forEach(([key, config]) => {
        if (!activeSensors[key]) return;
        const val = history[hoverIndex][key];
        const normalized = Math.min(1.0, Math.max(0.0, (val - config.min) / (config.max - config.min)));
        const y = height - paddingBottom - normalized * plotHeight;
        
        ctx.fillStyle = config.color;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    }

  }, [history, activeSensors, hoverIndex]);

  // Handle canvas mouse move to select hover tick
  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas || history.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const paddingLeft = 45;
    const paddingRight = 15;
    const plotWidth = rect.width - paddingLeft - paddingRight;
    
    // Reverse-map x coordinate to history index
    const maxTicks = 60;
    const relativeX = x - paddingLeft;
    if (relativeX < 0 || relativeX > plotWidth) {
      setHoverIndex(null);
      return;
    }
    
    const maxIndexInGraph = history.length - 1;
    // Map plot width to maxTicks, then check if index falls in history range
    const graphTickIdx = Math.round((relativeX / plotWidth) * maxTicks);
    const historyIndex = maxIndexInGraph - (maxTicks - graphTickIdx);
    
    if (historyIndex >= 0 && historyIndex <= maxIndexInGraph) {
      setHoverIndex(historyIndex);
      setTooltipPos({ x: e.clientX - rect.left + 15, y: e.clientY - rect.top - 15 });
    } else {
      setHoverIndex(null);
    }
  };

  const handleMouseLeave = () => {
    setHoverIndex(null);
  };

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem' }}>
          <Activity size={18} style={{ color: 'var(--neon-blue)' }} />
          NormΔlized Sensor Telemetry StreΔm
        </h3>
        <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: '#64748b' }}>
          ROLLING 60-SEC WINDOW
        </span>
      </div>

      <div style={{ flexGrow: 1, position: 'relative', minHeight: '220px' }}>
        <canvas 
          ref={canvasRef} 
          style={{ width: '100%', height: '100%', display: 'block', borderRadius: '6px' }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        />
        
        {/* Real-time Tooltip Hover HUD */}
        {hoverIndex !== null && hoverIndex < history.length && (
          <div 
            style={{
              position: 'absolute',
              top: `${tooltipPos.y}px`,
              left: `${tooltipPos.x}px`,
              backgroundColor: 'rgba(15, 23, 42, 0.95)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '6px',
              padding: '10px',
              fontSize: '0.75rem',
              boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
              pointerEvents: 'none',
              zIndex: 10,
              fontFamily: 'var(--font-sans)',
              minWidth: '150px'
            }}
          >
            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '4px', marginBottom: '6px', color: '#94a3b8', fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
              Tick Offset: -{(history.length - 1 - hoverIndex) * 0.5}s
            </div>
            {Object.entries(SENSOR_CONFIGS).map(([key, config]) => {
              if (!activeSensors[key]) return null;
              const val = history[hoverIndex][key];
              return (
                <div key={key} style={{ display: 'flex', justifyContent: 'space-between', margin: '3px 0' }}>
                  <span style={{ color: config.color, fontWeight: 500 }}>{config.label}:</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                    {val} <span style={{ color: '#64748b', fontSize: '0.65rem' }}>{config.unit}</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive Legend Toggles */}
      <div 
        style={{ 
          display: 'flex', 
          flexWrap: 'wrap', 
          gap: '10px', 
          marginTop: '15px', 
          paddingTop: '12px', 
          borderTop: '1px solid rgba(255,255,255,0.05)' 
        }}
      >
        {Object.entries(SENSOR_CONFIGS).map(([key, config]) => (
          <button
            key={key}
            onClick={() => toggleSensor(key)}
            className="btn-control"
            style={{
              padding: '6px 12px',
              fontSize: '0.75rem',
              borderColor: activeSensors[key] ? config.color : 'rgba(255,255,255,0.08)',
              color: activeSensors[key] ? '#fff' : '#64748b',
              background: activeSensors[key] ? `${config.color}15` : 'transparent',
              boxShadow: activeSensors[key] ? `0 0 5px ${config.color}15` : 'none'
            }}
          >
            <span 
              className="indicator-light" 
              style={{ 
                color: activeSensors[key] ? config.color : '#475569',
                marginRight: '2px' 
              }} 
            />
            {config.label}
          </button>
        ))}
      </div>
    </div>
  );
}
