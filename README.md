# ΔEROFLOW: Turbine Anomaly Detection Digital Twin & Control Center

ΔEROFLOW is a high-fidelity, real-time Predictive Maintenance and Anomaly Detection Digital Twin representing a complex industrial gas turbine. Designed as a professional portfolio showcase, it combines physics-based multi-sensor simulation, client-side unsupervised machine learning, explainable AI (XAI) attributions, rolling remaining useful life forecasting, and interactive crew command overrides in a sleek, glassmorphic HUD dashboard.

## Key Features & Architecture

### 1. Physics-Based Telemetry Simulation (`src/utils/simulator.js`)
* Simulates four dynamic variables (RPM, Temperature, Pressure, Vibration) under varying loads (Normal, ECO, High Load).
* Models realistic degradation mechanics for injected faults:
  * **Bearing Wear**: Exponential vibration fatigue and linear thermal growth.
  * **Cooling Leak**: Rapid casing temperature spikes leading to pressure variances.
  * **Sensor Drift**: Silent downward RPM sensor calibration loss.

### 2. Multivariate Unsupervised ML (`src/utils/models.js`)
* **Covariance Calibration**: Automatically fits dynamic multivariate normal distributions over steady-state logs.
* **Mahalanobis Distance Metric**: Calculates statistical anomalies by assessing how much a coordinate deviates from baseline covariance structures, identifying correlation faults that simple z-score indicators miss.
* **Matrix Solver**: Uses an online Gauss-Jordan elimination algorithm to calculate inverse matrices locally in JavaScript.

### 3. Explainable AI (SHAP attributions)
* Decomposes the anomaly index into individual sensor contributions, visualizing exactly which sensor triggered the correlation drift.
* Auto-resolves diagnostic explanations corresponding to specific degradation profiles.

### 4. Remaining Useful Life (RUL) Forecasting
* Fits a rolling least-squares linear regression over the recent anomaly trend to forecast seconds remaining before the reactor reaches critical safety thresholds.

### 5. Playable Reactor Core Control Center
* **Power Grid Distributor**: Distribute 100 MW of core power across Shields, Propulsion, ML Nodes, and Gravity Core systems. Draining systems under thresholds impacts telemetry noise, shield vulnerabilities, and crew stress levels.
* **Crew Roster Duties**: Assign tasks to crew members (Capt. Uttkarsh Tripathi, Chief Ayush Yadav, AI Officer Risha) to coordinate stress levels, repair physical turbine faults, or tune ML noise filters.
* **Emergency Overrides**: Execute manual venting (lowers casing heat) or gravity core stabilizer pulses (dampens vibration) to prevent core shutdowns, drawing from limited regenerative capacitors.
* **Synthesized Audio Engines**: Leverages the browser Web Audio API to synthesize dual-beep warnings, wind-like cooling vent releases, and sawtooth gravity stabilizers.

### 6. High-Performance Canvas Plotter (`src/components/TelemetryChart.jsx`)
* Built with raw HTML5 2D Canvas context rendering rather than bulky charting libraries.
* Delivers fluid 60fps graph animations with translucent trace backgrounds and cursor hover-inspection logic.

---

## Technical Stack
* **Framework**: React 19 + Vite (Single Page Application)
* **Styling**: Vanilla CSS (sleek dark mode, custom glassmorphism panels, moving starfield transitions)
* **Graphics**: SVG vector digital twin animations, HTML5 Canvas 2D context
* **Audio**: Browser Web Audio API sound synthesis

---

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start the Vite dev server**:
   ```bash
   npm run dev
   ```
3. **Build production bundles**:
   ```bash
   npm run build
   ```
4. **Preview the production build locally**:
   ```bash
   npm run preview
   ```

---

## License
MIT License. Created as a Predictive Maintenance & Data Science portfolio project.
