// Advanced Machine Learning & Statistical Models in Javascript for AeroFlow

const SENSORS = ['rpm', 'temp', 'pressure', 'vibration'];

// Matrix inversion using Gauss-Jordan elimination
function invertMatrix(M) {
  const n = M.length;
  const I = Array.from({ length: n }, (_, i) => 
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
  const A = M.map(row => [...row]);
  
  for (let i = 0; i < n; i++) {
    let pivotRow = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(A[r][i]) > Math.abs(A[pivotRow][i])) {
        pivotRow = r;
      }
    }
    
    // Swap rows
    [A[i], A[pivotRow]] = [A[pivotRow], A[i]];
    [I[i], I[pivotRow]] = [I[pivotRow], I[i]];
    
    const pivot = A[i][i];
    if (Math.abs(pivot) < 1e-12) {
      return null; // Singular matrix
    }
    
    // Normalize pivot row
    for (let j = 0; j < n; j++) {
      A[i][j] /= pivot;
      I[i][j] /= pivot;
    }
    
    // Eliminate column
    for (let r = 0; r < n; r++) {
      if (r !== i) {
        const factor = A[r][i];
        for (let j = 0; j < n; j++) {
          A[r][j] -= factor * A[i][j];
          I[r][j] -= factor * I[i][j];
        }
      }
    }
  }
  return I;
}

// Compute covariance matrix for calibrated history
function calculateCovariance(data, means) {
  const n = SENSORS.length;
  const N = data.length;
  const cov = Array.from({ length: n }, () => Array(n).fill(0));
  
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let sum = 0;
      for (let k = 0; k < N; k++) {
        const diffI = data[k][SENSORS[i]] - means[SENSORS[i]];
        const diffJ = data[k][SENSORS[j]] - means[SENSORS[j]];
        sum += diffI * diffJ;
      }
      // Sample covariance divisor N-1
      cov[i][j] = sum / (N - 1 || 1);
    }
  }
  return cov;
}

export function calibrateModel(history) {
  if (!history || history.length < 5) {
    return null; // Need sufficient history to calibrate
  }
  
  // 1. Calculate Means
  const means = {};
  SENSORS.forEach(sensor => {
    const sum = history.reduce((acc, curr) => acc + curr[sensor], 0);
    means[sensor] = sum / history.length;
  });
  
  // 2. Calculate Standard Deviations
  const stdDevs = {};
  SENSORS.forEach(sensor => {
    const variance = history.reduce((acc, curr) => acc + Math.pow(curr[sensor] - means[sensor], 2), 0) / (history.length - 1 || 1);
    stdDevs[sensor] = Math.sqrt(variance) || 0.001; // Avoid divide by zero
  });
  
  // 3. Compute Covariance Matrix
  const cov = calculateCovariance(history, means);
  
  // Add small value to diagonal (ridge regularization) to prevent singularity
  const regularization = 1e-4;
  for (let i = 0; i < SENSORS.length; i++) {
    cov[i][i] += regularization;
  }
  
  // 4. Invert Covariance Matrix for Mahalanobis
  const invCovariance = invertMatrix(cov);
  const useMahalanobis = invCovariance !== null;
  
  // 5. Establish Anomaly Thresholds based on calibration distribution
  // We compute statistical distance for calibration set, and set threshold at 98th percentile
  const distances = history.map(tick => {
    const diff = SENSORS.map(s => tick[s] - means[s]);
    if (useMahalanobis) {
      // D_M^2 = diff^T * invCov * diff
      let squaredDist = 0;
      for (let i = 0; i < SENSORS.length; i++) {
        let temp = 0;
        for (let j = 0; j < SENSORS.length; j++) {
          temp += invCovariance[i][j] * diff[j];
        }
        squaredDist += diff[i] * temp;
      }
      return Math.sqrt(Math.max(0, squaredDist));
    } else {
      // Euclidean (Z-Score distance) fallback
      let squaredDist = 0;
      SENSORS.forEach(s => {
        squaredDist += Math.pow((tick[s] - means[s]) / stdDevs[s], 2);
      });
      return Math.sqrt(squaredDist);
    }
  });
  
  distances.sort((a, b) => a - b);
  // 98th percentile for warning, 99.5th for critical anomaly
  const warnThreshold = distances[Math.floor(distances.length * 0.95)] || 3.0;
  const criticalThreshold = distances[Math.floor(distances.length * 0.99)] || 4.5;
  
  return {
    means,
    stdDevs,
    cov,
    invCovariance,
    useMahalanobis,
    warnThreshold,
    criticalThreshold,
    calibratedAt: Date.now()
  };
}

export function computeAnomalyMetrics(currentTick, modelState) {
  if (!modelState) {
    return { anomalyScore: 0, distance: 0, status: 'UNINITIALIZED' };
  }
  
  const { means, stdDevs, invCovariance, useMahalanobis, warnThreshold, criticalThreshold } = modelState;
  const diff = SENSORS.map(s => currentTick[s] - means[s]);
  let distance = 0;
  const rawContributions = {};
  
  if (useMahalanobis) {
    // Mahalanobis distance & dynamic decomposition
    const tempVector = Array(SENSORS.length).fill(0);
    for (let i = 0; i < SENSORS.length; i++) {
      for (let j = 0; j < SENSORS.length; j++) {
        tempVector[i] += invCovariance[i][j] * diff[j];
      }
    }
    
    let squaredDist = 0;
    for (let i = 0; i < SENSORS.length; i++) {
      const contrib = diff[i] * tempVector[i];
      rawContributions[SENSORS[i]] = contrib;
      squaredDist += contrib;
    }
    distance = Math.sqrt(Math.max(0, squaredDist));
  } else {
    // Falling back to standard normal Z-scores
    let squaredDist = 0;
    SENSORS.forEach(s => {
      const z = (currentTick[s] - means[s]) / stdDevs[s];
      const contrib = z * z;
      rawContributions[s] = contrib;
      squaredDist += contrib;
    });
    distance = Math.sqrt(squaredDist);
  }
  
  // Map distance to a normalized 0-100 Anomaly Score
  // Under calibration warning threshold => score scales 0-50
  // Warning to Critical => score scales 50-80
  // Above critical => score scales 80-100+
  let score = 0;
  if (distance <= warnThreshold) {
    score = (distance / warnThreshold) * 50;
  } else if (distance <= criticalThreshold) {
    score = 50 + ((distance - warnThreshold) / (criticalThreshold - warnThreshold)) * 30;
  } else {
    score = 80 + Math.min(20, ((distance - criticalThreshold) / criticalThreshold) * 20);
  }
  
  score = parseFloat(score.toFixed(1));
  
  // Calculate percentage attribution (SHAP values)
  const absSum = Object.values(rawContributions).reduce((sum, val) => sum + Math.abs(val), 0) || 1;
  const attributions = {};
  SENSORS.forEach(s => {
    attributions[s] = parseFloat(((Math.abs(rawContributions[s]) / absSum) * 100).toFixed(1));
  });
  
  let status = 'HEALTHY';
  if (score >= 80) {
    status = 'CRITICAL';
  } else if (score >= 50) {
    status = 'WARNING';
  }
  
  return {
    anomalyScore: score,
    distance: parseFloat(distance.toFixed(3)),
    attributions,
    status
  };
}

// Predict remaining useful life (RUL) using rolling regression
export function estimateRUL(rollingHistory, ticksInterval = 0.5) {
  // history should be array of anomaly scores, e.g. [ { score: 10, time: ... }, ... ]
  if (rollingHistory.length < 10) return { status: 'STABLE', value: null };
  
  const n = rollingHistory.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  
  // Treat index as time units
  for (let i = 0; i < n; i++) {
    const x = i;
    const y = rollingHistory[i];
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  }
  
  const num = n * sumXY - sumX * sumY;
  const den = n * sumXX - sumX * sumX;
  const slope = den === 0 ? 0 : num / den;
  
  const currentScore = rollingHistory[n - 1];
  
  // Only predict failure if anomaly score is rising and we are in Warning/Critical state
  if (slope > 0.15 && currentScore >= 45) {
    const criticalScore = 80;
    if (currentScore >= criticalScore) {
      return { status: 'IMMINENT_FAILURE', value: 0 };
    }
    
    // Ticks until crossing critical threshold
    const ticksRemaining = (criticalScore - currentScore) / slope;
    const secondsRemaining = Math.max(1, Math.round(ticksRemaining * ticksInterval));
    
    return {
      status: 'DEGRADING',
      value: secondsRemaining
    };
  }
  
  return {
    status: 'STABLE',
    value: null
  };
}
