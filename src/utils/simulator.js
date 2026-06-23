// Physics-based turbine telemetry simulator for AeroFlow

const BASELINES = {
  NORMAL: { rpm: 2500, temp: 75, pressure: 150, vibration: 2.0 },
  ECO: { rpm: 1800, temp: 65, pressure: 125, vibration: 1.4 },
  HIGH_LOAD: { rpm: 3200, temp: 88, pressure: 180, vibration: 2.8 }
};

const SENSOR_NOISE = {
  rpm: 15,
  temp: 0.4,
  pressure: 1.2,
  vibration: 0.06
};

// Simple random normal approximation using Box-Muller transform
function randomNormal(mean, std) {
  const u1 = Math.random();
  const u2 = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return z * std + mean;
}

export function generateNextTick(prevData, mode, activeFault, faultElapsedTicks) {
  const base = BASELINES[mode] || BASELINES.NORMAL;
  
  // Start with baseline values
  let rpm = base.rpm;
  let temp = base.temp;
  let pressure = base.pressure;
  let vibration = base.vibration;
  
  // Apply Fault Modifications if a fault is active
  if (activeFault) {
    const t = faultElapsedTicks; // 1 tick represents 0.5s or 1s depending on state interval. Let's assume t is in ticks.
    
    switch (activeFault) {
      case 'BEARING_WEAR':
        // Vibration increases exponentially over time, Temp rises linearly
        vibration += 0.02 * Math.pow(t, 1.3);
        temp += 0.15 * t;
        // Minor pressure fluctuation as mechanical coupling degrades
        pressure += randomNormal(0, 0.5) * (t / 10);
        break;
        
      case 'COOLING_LEAK':
        // Temperature rises rapidly
        temp += 0.8 * t;
        // Thermal expansion causes initial pressure spike, then drops if critical
        if (temp > 105) {
          pressure += 0.5 * t - 1.2 * (temp - 105);
        } else {
          pressure += 0.4 * t;
        }
        // High thermal stress causes minor vibration increase
        vibration += 0.01 * t;
        break;
        
      case 'SENSOR_DRIFT':
        // RPM sensor drifts downwards silently
        // This is a correlation fault: RPM reports low, but temp and vibration remain high
        rpm = base.rpm - 15 * t;
        // Make sure RPM doesn't go below 0
        if (rpm < 0) rpm = 0;
        break;
        
      default:
        break;
    }
  }
  
  // Add sensor noise
  rpm = Math.max(0, randomNormal(rpm, SENSOR_NOISE.rpm));
  temp = Math.max(0, randomNormal(temp, SENSOR_NOISE.temp));
  pressure = Math.max(0, randomNormal(pressure, SENSOR_NOISE.pressure));
  vibration = Math.max(0.1, randomNormal(vibration, SENSOR_NOISE.vibration));
  
  // Safety Limits (absolute physical maximums)
  const isTrip = temp > 120 || vibration > 7.0 || pressure > 250 || pressure < 50;

  return {
    timestamp: Date.now(),
    rpm: parseFloat(rpm.toFixed(1)),
    temp: parseFloat(temp.toFixed(1)),
    pressure: parseFloat(pressure.toFixed(1)),
    vibration: parseFloat(vibration.toFixed(2)),
    isTrip
  };
}
