import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Terminal, Shield, Settings, Volume2, VolumeX, AlertTriangle, RefreshCw, Info } from 'lucide-react';
import TurbineViewer from './components/TurbineViewer';
import TelemetryChart from './components/TelemetryChart';
import MetricsDashboard from './components/MetricsDashboard';
import ExplainableConsole from './components/ExplainableConsole';
import ControlPanel from './components/ControlPanel';
import HologramShip from './components/HologramShip';
import ModelDiagnostics from './components/ModelDiagnostics';
import CrewSystems from './components/CrewSystems';
import { generateNextTick } from './utils/simulator';
import { calibrateModel, computeAnomalyMetrics, estimateRUL } from './utils/models';

export default function App() {
  // Navigation Tabs state
  const [activeTab, setActiveTab] = useState('DASHBOARD'); // 'DASHBOARD', 'DIAGNOSTICS', or 'CREW'
  
  // Power & Playable Gameplay State
  const [powerAllocation, setPowerAllocation] = useState({ shields: 30, propulsion: 30, ml: 25, gravity: 15 });
  const [shieldIntegrity, setShieldIntegrity] = useState(100);

  // Crew & Reactor Support System States
  const [coolantReserve, setCoolantReserve] = useState(100);
  const [stabilizerCharge, setStabilizerCharge] = useState(100);
  const [mlNoiseSuppressionTicks, setMlNoiseSuppressionTicks] = useState(0);
  const [crewStats, setCrewStats] = useState({
    captain: { name: 'Capt. UttkΔrsh TripΔthi', role: 'Commanding Officer', stamina: 100, stress: 0, task: 'IDLE', progress: 0 },
    engineer: { name: 'Chief Δyush YΔdΔv', role: 'Chief Engineer', stamina: 100, stress: 0, task: 'IDLE', progress: 0 },
    ai: { name: 'AI Officer RishΔ', role: 'ML Operations', stamina: 100, stress: 0, task: 'IDLE', progress: 0 }
  });

  // Operational state
  const [mode, setMode] = useState('NORMAL');
  const [activeFault, setActiveFault] = useState(null);
  const [faultElapsedTicks, setFaultElapsedTicks] = useState(0);
  
  // Telemetry logs
  const [telemetry, setTelemetry] = useState({
    rpm: 2500,
    temp: 75.0,
    pressure: 150.0,
    vibration: 2.0,
    isTrip: false
  });
  const [history, setHistory] = useState([]);
  
  // ML Model State
  const [modelState, setModelState] = useState(null);
  const [calibrationLogs, setCalibrationLogs] = useState([]);
  const [anomalyScore, setAnomalyScore] = useState(0);
  const [modelStatus, setModelStatus] = useState('HEALTHY');
  const [attributions, setAttributions] = useState({ rpm: 0, temp: 0, pressure: 0, vibration: 0 });
  const [rulInfo, setRulInfo] = useState({ status: 'STABLE', value: null });
  const [recentScores, setRecentScores] = useState([]);
  
  // UI states
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [systemAlerts, setSystemAlerts] = useState([
    { id: 1, type: 'info', msg: 'System initialized. ΔwΔiting sensor bΔseline.', time: '0.00s' }
  ]);
  
  // Refs for tracking
  const audioContextRef = useRef(null);

  // Helper to add system alerts
  const addAlert = useCallback((type, msg) => {
    const timeStr = new Date().toLocaleTimeString([], { hour12: false });
    setSystemAlerts(prev => [
      { id: Date.now(), type, msg, time: timeStr },
      ...prev.slice(0, 19) // Limit to last 20 alerts
    ]);
  }, []);

  // Web Audio Synth for warning alert pulses
  const playAlertSound = useCallback((frequency, duration, volume = 0.04) => {
    if (!audioEnabled) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (err) {
      console.warn("Audio Context blocked or failed:", err);
    }
  }, [audioEnabled]);

  // Synth sound for intercom comms channel chirp
  const playCommsChirp = useCallback(() => {
    if (!audioEnabled) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(600, ctx.currentTime);
      osc1.frequency.setValueAtTime(800, ctx.currentTime + 0.05);
      
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(300, ctx.currentTime);
      osc2.frequency.setValueAtTime(400, ctx.currentTime + 0.05);
      
      gain.gain.setValueAtTime(0.02, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      
      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 0.12);
      osc2.stop(ctx.currentTime + 0.12);
    } catch (err) {
      console.warn("Comms audio failed", err);
    }
  }, [audioEnabled]);

  // Synth sound for manual coolant venting
  const playVentingSound = useCallback(() => {
    if (!audioEnabled) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      
      const bufferSize = ctx.sampleRate * 0.4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.4);
      
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      
      noise.start();
    } catch (err) {
      console.warn("Venting audio failed", err);
    }
  }, [audioEnabled]);

  // Synth sound for stabilizer core pulse wave
  const playPulseSound = useCallback(() => {
    if (!audioEnabled) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(90, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(750, ctx.currentTime + 0.35);
      
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (err) {
      console.warn("Pulse audio failed", err);
    }
  }, [audioEnabled]);

  // Handle manual baseline calibration
  const handleCalibration = useCallback(() => {
    if (activeFault || telemetry.isTrip) {
      addAlert('error', 'CΔlibrΔtion rejected: Δctive fΔult or emergency trip detected.');
      return;
    }
    
    setIsCalibrating(true);
    addAlert('info', 'CΔlibrΔting ML ΔnomΔly detection model on history log...');
    playAlertSound(440, 0.1, 0.03);

    // Simulate training delay for UX
    setTimeout(() => {
      setHistory(currentHistory => {
        const trainedModel = calibrateModel(currentHistory);
        if (trainedModel) {
          setModelState(trainedModel);
          addAlert('success', `CΔlibrΔtion complete. MultivΔriΔte bounds locked (Method: ${trainedModel.useMahalanobis ? 'MΔhΔlΔnobis CovΔriΔnce' : 'Z-Score NormΔlizΔtion'}).`);
          playAlertSound(880, 0.25, 0.05);
          
          // Log calibration history
          const logRecord = {
            id: Date.now(),
            timestamp: Date.now(),
            mode: mode,
            useMahalanobis: trainedModel.useMahalanobis,
            warnThreshold: parseFloat(trainedModel.warnThreshold.toFixed(2)),
            criticalThreshold: parseFloat(trainedModel.criticalThreshold.toFixed(2)),
            means: { ...trainedModel.means }
          };
          setCalibrationLogs(prev => [logRecord, ...prev]);

        } else {
          addAlert('error', 'CΔlibrΔtion fΔiled: Log history too spΔrse. ΔccumulΔte Δt leΔst 10 bΔseline sΔmples.');
          playAlertSound(220, 0.3, 0.05);
        }
        setIsCalibrating(false);
        return currentHistory;
      });
    }, 2000);
  }, [activeFault, telemetry.isTrip, addAlert, playAlertSound, mode]);

  // Master Fault Reset & Core Stabilization
  const handleReset = useCallback(() => {
    setActiveFault(null);
    setFaultElapsedTicks(0);
    setRecentScores([]);
    setRulInfo({ status: 'STABLE', value: null });
    setShieldIntegrity(100);
    setTelemetry({
      rpm: mode === 'ECO' ? 1800 : mode === 'HIGH_LOAD' ? 3200 : 2500,
      temp: mode === 'ECO' ? 65.0 : mode === 'HIGH_LOAD' ? 88.0 : 75.0,
      pressure: mode === 'ECO' ? 125.0 : mode === 'HIGH_LOAD' ? 180.0 : 150.0,
      vibration: mode === 'ECO' ? 1.4 : mode === 'HIGH_LOAD' ? 2.8 : 2.0,
      isTrip: false
    });
    addAlert('info', 'MΔster reset commΔnded. CΔsing temperΔtures re-stΔbilized. Emergency locks cleΔred.');
    playAlertSound(600, 0.15, 0.04);
  }, [mode, addAlert, playAlertSound]);

  // Fault Injection
  const handleFaultInjection = useCallback((fault) => {
    if (telemetry.isTrip) {
      addAlert('error', 'CommΔnd ignored: System tripped. CleΔr sΔfety interlock first.');
      return;
    }
    
    if (activeFault === fault) {
      handleReset();
    } else {
      setActiveFault(fault);
      setFaultElapsedTicks(0);
      addAlert('warning', `FΔult injected: ${fault.replace('_', ' ')}. CΔsing telemetry deteriorΔting.`);
      playAlertSound(330, 0.2, 0.05);
    }
  }, [activeFault, telemetry.isTrip, addAlert, playAlertSound, handleReset]);

  // Assign task to a crew member
  const assignCrewTask = useCallback((memberKey, taskName) => {
    setCrewStats(prev => {
      const updated = { ...prev };
      const member = { ...updated[memberKey] };
      
      if (member.stamina <= 10 && taskName !== 'IDLE') {
        setTimeout(() => addAlert('error', `CΔnnot Δssign ${member.name}: StΔminΔ too low!`), 0);
        return prev;
      }
      
      if (member.task === taskName) {
        member.task = 'IDLE';
        member.progress = 0;
      } else {
        member.task = taskName;
        member.progress = 0;
      }
      
      updated[memberKey] = member;
      return updated;
    });
    
    // Play dual click tone for confirmation
    playAlertSound(720, 0.06, 0.03);
    setTimeout(() => playAlertSound(880, 0.05, 0.03), 60);
  }, [playAlertSound, addAlert]);

  // Manual Cooling vent override
  const handleVentCoolant = useCallback(() => {
    if (coolantReserve < 20) {
      addAlert('error', 'CΔnnot vent coolant: Reservoirs depleted below 20%.');
      playAlertSound(150, 0.3, 0.06);
      return;
    }
    setCoolantReserve(c => Math.max(0, c - 20));
    setTelemetry(prev => ({
      ...prev,
      temp: Math.max(40, prev.temp - 15)
    }));
    addAlert('success', 'MΔnuΔl coolant vent ΔctivΔted. Core temperΔture reduced by 15°C.');
    playVentingSound();
  }, [coolantReserve, addAlert, playAlertSound, playVentingSound]);

  // Manual Vibration stabilizer core pulse
  const handleStabilizerPulse = useCallback(() => {
    if (stabilizerCharge < 25) {
      addAlert('error', 'CΔnnot trigger stΔbilizer: Core pulse chΔrge below 25%.');
      playAlertSound(150, 0.3, 0.06);
      return;
    }
    setStabilizerCharge(s => Math.max(0, s - 25));
    setTelemetry(prev => ({
      ...prev,
      vibration: Math.max(0.1, prev.vibration - 1.5)
    }));
    addAlert('success', 'GrΔv-core stΔbilizer pulse fired. VibrΔtion hΔrmonics dΔmpened by 1.5g.');
    playPulseSound();
  }, [stabilizerCharge, addAlert, playAlertSound, playPulseSound]);


  // Periodic Telemetry Simulator & Crew/Support Game Loop
  useEffect(() => {
    const interval = setInterval(() => {
      // 1. Advance telemetry physics & ML inference
      setTelemetry(prevTelemetry => {
        if (prevTelemetry.isTrip) {
          return {
            ...prevTelemetry,
            rpm: Math.max(0, prevTelemetry.rpm * 0.4), 
            pressure: Math.max(20, prevTelemetry.pressure * 0.7),
            vibration: Math.max(0.1, prevTelemetry.vibration * 0.3)
          };
        }

        // Advance Physics
        const nextTick = generateNextTick(prevTelemetry, mode, activeFault, faultElapsedTicks);
        
        // Scale RPM based on Propulsion Thruster Power: normal is 30MW
        const propRatio = powerAllocation.propulsion / 30;
        nextTick.rpm = Math.round(nextTick.rpm * propRatio);
        
        // Handle shield integrity under vibration fatigue
        let nextShield = shieldIntegrity;
        if (nextTick.vibration > 3.0 && powerAllocation.shields < 20) {
          nextShield = Math.max(0, shieldIntegrity - 4);
          if (nextShield === 0 && !prevTelemetry.isTrip) {
            nextTick.isTrip = true;
            addAlert('error', 'SHIELD COLLΔPSE: ReΔctor core shield integrity reΔched 0%. Emergency Δuto-trip initiΔted.');
            playAlertSound(100, 1.2, 0.2);
          } else {
            addAlert('warning', `Shield integrity fΔlling: ${nextShield}% (Low Power Deflection VulnerΔbility).`);
          }
        } else if (nextTick.vibration < 2.5 && powerAllocation.shields >= 20) {
          nextShield = Math.min(100, shieldIntegrity + 1);
        }
        setShieldIntegrity(nextShield);
        
        // Handle Trip Event
        if (nextTick.isTrip) {
          addAlert('error', 'EMERGENCY TRIP ΔCTIVE: PhysicΔl bounds violΔted. CΔsing thermΔl overloΔd or vibrΔtion rupture.');
          playAlertSound(150, 0.8, 0.15);
          return { ...nextTick, isTrip: true };
        }

        // Log History
        setHistory(prevHistory => {
          const newHistory = [...prevHistory, nextTick];
          if (newHistory.length > 60) newHistory.shift();
          
          // Auto-calibrate initial baseline on first 25 normal ticks
          if (!modelState && !isCalibrating && newHistory.length === 25 && !activeFault) {
            const initialModel = calibrateModel(newHistory);
            if (initialModel) {
              setModelState(initialModel);
              addAlert('success', 'Default ML bΔseline cΔlibrΔted. ReΔl-time diΔgnostic monitors Δctive.');
              
              const logRecord = {
                id: Date.now(),
                timestamp: Date.now(),
                mode: 'NORMAL',
                useMahalanobis: initialModel.useMahalanobis,
                warnThreshold: parseFloat(initialModel.warnThreshold.toFixed(2)),
                criticalThreshold: parseFloat(initialModel.criticalThreshold.toFixed(2)),
                means: { ...initialModel.means }
              };
              setCalibrationLogs(prev => [logRecord, ...prev]);
            }
          }
          
          return newHistory;
        });

        // ML Inference
        if (modelState) {
          const metrics = computeAnomalyMetrics(nextTick, modelState);
          
          // Add random noise / desync spikes if ML processor node power is below 20 MW
          let score = metrics.anomalyScore;
          if (powerAllocation.ml < 20) {
            const suppression = mlNoiseSuppressionTicks > 0 ? 0.35 : 1.0;
            const noise = Math.round((Math.random() - 0.5) * 35 * suppression);
            score = Math.max(0, Math.min(100, score + noise));
          }
          setAnomalyScore(score);
          
          let status = 'HEALTHY';
          if (score >= 80) status = 'CRITICAL';
          else if (score >= 50) status = 'WARNING';
          setModelStatus(status);
          
          setAttributions(metrics.attributions);

          // Append to rolling scores for RUL
          setRecentScores(prevScores => {
            const newScores = [...prevScores, score];
            if (newScores.length > 25) newScores.shift();
            
            // Forecast RUL
            const forecast = estimateRUL(newScores, 0.5);
            setRulInfo(forecast);

            // Audio Alert pulse on high anomaly
            if (status === 'CRITICAL') {
              playAlertSound(880, 0.08, 0.06);
            } else if (status === 'WARNING') {
              playAlertSound(440, 0.05, 0.04);
            }

            return newScores;
          });
        }

        return nextTick;
      });

      // 2. Increment Fault duration
      if (activeFault) {
        setFaultElapsedTicks(t => t + 1);
      }

      // 3. Decrement noise suppression ticks
      setMlNoiseSuppressionTicks(ticks => Math.max(0, ticks - 1));

      // 4. Resource Regeneration / Consumption
      setCoolantReserve(prev => {
        if (activeFault === 'COOLING_LEAK') return Math.max(0, prev - 0.6); // slow leak drain
        return Math.min(100, prev + (powerAllocation.propulsion > 50 ? 0.2 : 0.5));
      });
      setStabilizerCharge(prev => {
        const rate = 0.4 * (powerAllocation.gravity / 15);
        return Math.min(100, prev + rate);
      });

      // 5. Crew State Updates (Stamina, Stress, Task Progress)
      setCrewStats(prev => {
        const next = {};
        const isCoordinating = prev.captain.task === 'COORDINΔTING';
        
        let baseStressDelta = -0.5;
        if (modelStatus === 'CRITICAL') {
          baseStressDelta = 1.5;
        } else if (modelStatus === 'WARNING') {
          baseStressDelta = 0.5;
        }
        
        // Zero-G stress
        if (powerAllocation.gravity < 10) {
          baseStressDelta += 1.0;
        }

        Object.keys(prev).forEach(key => {
          const member = { ...prev[key] };
          
          let memberStressDelta = baseStressDelta;
          if (key !== 'captain' && isCoordinating) {
            memberStressDelta *= 0.5; // Captain halves stress growth for others
          }

          if (member.task === 'IDLE') {
            const idleRecovery = isCoordinating && key !== 'captain' ? -1.0 : -0.5;
            member.stress = Math.max(0, member.stress + memberStressDelta + idleRecovery);
            member.stamina = Math.min(100, member.stamina + 2.5); // recover stamina
          } else {
            // working drains stamina
            member.stress = Math.max(0, member.stress + memberStressDelta + 0.5);
            member.stamina = Math.max(0, member.stamina - 1.2);
          }

          // Check exhaustion
          if (member.stamina <= 0 && member.task !== 'IDLE') {
            setTimeout(() => addAlert('warning', `${member.name} is exhΔusted! Returning to quarters to rest.`), 0);
            member.task = 'IDLE';
            member.progress = 0;
          }

          // Task progress
          if (member.task !== 'IDLE') {
            const staminaFactor = 0.3 + 0.7 * (member.stamina / 100);
            const speedBoost = isCoordinating ? 1.25 : 1.0;

            if (key === 'engineer' && member.task === 'REPAIRING') {
              if (activeFault) {
                member.progress = Math.min(100, member.progress + 4.0 * staminaFactor * speedBoost);
                if (member.progress >= 100) {
                  member.task = 'IDLE';
                  member.progress = 0;
                  const faultName = activeFault;
                  setTimeout(() => {
                    handleReset();
                    addAlert('success', `Chief Δyush YΔdΔv successfully repaired ${faultName.replace('_', ' ')}! Core stΔbilized.`);
                  }, 0);
                }
              } else {
                member.task = 'IDLE';
                member.progress = 0;
              }
            }

            if (key === 'ai' && member.task === 'OPTIMIZING') {
              member.progress = Math.min(100, member.progress + 5.0 * staminaFactor * speedBoost);
              if (member.progress >= 100) {
                member.task = 'IDLE';
                member.progress = 0;
                setTimeout(() => {
                  setMlNoiseSuppressionTicks(40); // 40 ticks = 20s
                  addAlert('success', 'AI Officer RishΔ optimized sensor filters. Telemetry noise suppressed.');
                }, 0);
              }
            }
          }

          // Format stats for UI
          member.stamina = parseFloat(member.stamina.toFixed(1));
          member.stress = parseFloat(member.stress.toFixed(1));
          member.progress = parseFloat(member.progress.toFixed(1));

          next[key] = member;
        });

        return next;
      });

    }, 500); // 500ms ticker

    return () => clearInterval(interval);
  }, [mode, activeFault, faultElapsedTicks, modelState, isCalibrating, addAlert, playAlertSound, powerAllocation, shieldIntegrity, modelStatus, mlNoiseSuppressionTicks, playVentingSound, playPulseSound, handleReset]);


  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '25px', display: 'flex', flexDirection: 'column', gap: '20px', minHeight: '100vh' }}>
      
      {/* Background Video */}
      <video 
        autoPlay 
        loop 
        muted 
        playsInline 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          zIndex: -2,
          opacity: 0.55,
          pointerEvents: 'none'
        }}
      >
        <source src="/blackholemedium.mp4" type="video/mp4" />
      </video>

      {/* Dark Vignette Overlay for design readability */}
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'radial-gradient(ellipse at center, rgba(2, 3, 6, 0.42) 0%, rgba(2, 3, 6, 0.94) 100%)',
          zIndex: -1,
          pointerEvents: 'none'
        }}
      />

      <div className="starfield" style={{ '--star-speed': mode === 'HIGH_LOAD' ? '6s' : mode === 'ECO' ? '25s' : '15s' }} />
      
      {/* Top Header Section */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '15px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <h1 className="hologram-logo" style={{ fontSize: '2.0rem', fontWeight: 'normal', margin: 0 }}>
              ΔEROFLOW
            </h1>
            <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: 'var(--neon-cyan)', border: '1px solid var(--neon-cyan)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em' }}>
              DIGITΔL TWIN V1.0
            </span>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#a5f3fc', marginTop: '4px', fontFamily: 'var(--font-sans)', letterSpacing: '0.02em' }}>
            Predictive MΔintenΔnce, ΔnomΔly Detection & ExplΔinΔble ΔI SΔndbox
          </p>
        </div>

        {/* Tab Navigation Buttons */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => setActiveTab('DASHBOARD')}
            className={`btn-control ${activeTab === 'DASHBOARD' ? 'active-mode' : ''}`}
            style={{
              borderColor: activeTab === 'DASHBOARD' ? 'var(--neon-cyan)' : 'rgba(255,255,255,0.08)',
              color: activeTab === 'DASHBOARD' ? '#fff' : '#64748b',
              background: activeTab === 'DASHBOARD' ? 'rgba(6, 182, 212, 0.08)' : 'transparent',
              fontFamily: 'var(--font-display)',
              fontSize: '0.78rem',
              letterSpacing: '0.06em',
              padding: '6px 14px'
            }}
          >
            Live Twin
          </button>
          <button
            onClick={() => setActiveTab('DIAGNOSTICS')}
            className={`btn-control ${activeTab === 'DIAGNOSTICS' ? 'active-mode' : ''}`}
            style={{
              borderColor: activeTab === 'DIAGNOSTICS' ? 'var(--neon-cyan)' : 'rgba(255,255,255,0.08)',
              color: activeTab === 'DIAGNOSTICS' ? '#fff' : '#64748b',
              background: activeTab === 'DIAGNOSTICS' ? 'rgba(6, 182, 212, 0.08)' : 'transparent',
              fontFamily: 'var(--font-display)',
              fontSize: '0.78rem',
              letterSpacing: '0.06em',
              padding: '6px 14px'
            }}
          >
            ΔnΔlytics
          </button>
          <button
            onClick={() => setActiveTab('CREW')}
            className={`btn-control ${activeTab === 'CREW' ? 'active-mode' : ''}`}
            style={{
              borderColor: activeTab === 'CREW' ? 'var(--neon-cyan)' : 'rgba(255,255,255,0.08)',
              color: activeTab === 'CREW' ? '#fff' : '#64748b',
              background: activeTab === 'CREW' ? 'rgba(6, 182, 212, 0.08)' : 'transparent',
              fontFamily: 'var(--font-display)',
              fontSize: '0.78rem',
              letterSpacing: '0.06em',
              padding: '6px 14px'
            }}
          >
            Crew Comms
          </button>
        </div>

        {/* Audio Toggle & Model Meta */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div 
            style={{ 
              fontSize: '0.72rem', 
              fontFamily: 'var(--font-mono)', 
              color: modelState ? 'var(--neon-emerald)' : 'var(--neon-amber)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              border: '1px solid rgba(255,255,255,0.05)',
              borderRadius: '6px',
              background: 'rgba(255,255,255,0.01)'
            }}
          >
            <span className="indicator-light" style={{ color: modelState ? 'var(--neon-emerald)' : 'var(--neon-amber)' }} />
            MODEL: {modelState ? 'CΔLIBRΔTED' : 'LOGGING SΔMPLES'}
          </div>

          <button
            onClick={() => setAudioEnabled(prev => !prev)}
            className="btn-control"
            style={{ padding: '8px', borderRadius: '50%', border: '1px solid rgba(255,255,255,0.08)' }}
            title={audioEnabled ? 'Mute Warning Audio' : 'Enable Alarm Audios'}
          >
            {audioEnabled ? <Volume2 size={16} style={{ color: '#fff' }} /> : <VolumeX size={16} />}
          </button>
        </div>
      </header>

      {/* Conditional page render based on activeTab */}
      {activeTab === 'DASHBOARD' ? (
        <main className="dashboard-grid">
          
          {/* LEFT COLUMN: Digital Twin, Spaceship & Controls (Grid Span 4) */}
          <div style={{ gridColumn: 'span 4', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <TurbineViewer telemetry={telemetry} status={modelStatus} />
            <HologramShip telemetry={telemetry} status={modelStatus} activeFault={activeFault} />
            <ControlPanel 
              currentMode={mode} 
              setMode={setMode} 
              activeFault={activeFault} 
              injectFault={handleFaultInjection}
              recalibrateModel={handleCalibration}
              clearFaults={handleReset}
              isTrip={telemetry.isTrip}
              historyCount={history.length}
            />
          </div>

          {/* CENTER COLUMN: Rolling Telemetry Chart & XAI (Grid Span 5) */}
          <div style={{ gridColumn: 'span 5', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <TelemetryChart history={history} />
            <ExplainableConsole attributions={attributions} anomalyScore={anomalyScore} activeFault={activeFault} />
          </div>

          {/* RIGHT COLUMN: Gauges, Health, RUL & Console logs (Grid Span 3) */}
          <div style={{ gridColumn: 'span 3', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            <MetricsDashboard 
              telemetry={telemetry} 
              anomalyScore={anomalyScore} 
              modelStatus={modelStatus} 
              rulInfo={rulInfo}
              isCalibrating={isCalibrating}
            />

            {/* Event Logs Console */}
            <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '210px', flexGrow: 1 }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px', marginBottom: '10px' }}>
                <Terminal size={15} style={{ color: 'var(--neon-blue)' }} />
                Live DiΔgnostic Event Logs
              </h3>
              <div 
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
                {systemAlerts.map(alert => (
                  <div key={alert.id} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <span style={{ color: '#475569' }}>[{alert.time}]</span>
                    <span 
                      style={{ 
                        color: 
                          alert.type === 'error' ? 'var(--neon-crimson)' : 
                          alert.type === 'warning' ? 'var(--neon-amber)' : 
                          alert.type === 'success' ? 'var(--neon-emerald)' : '#94a3b8' 
                      }}
                    >
                      {alert.msg}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </main>
      ) : activeTab === 'DIAGNOSTICS' ? (
        <ModelDiagnostics 
          calibrationLogs={calibrationLogs} 
          telemetry={telemetry} 
          anomalyScore={anomalyScore} 
          modelStatus={modelStatus} 
          activeFault={activeFault} 
          onClearFaults={handleReset} 
        />
      ) : (
        <CrewSystems
          telemetry={telemetry}
          anomalyScore={anomalyScore}
          modelStatus={modelStatus}
          onClearFaults={handleReset}
          onCalibrate={handleCalibration}
          powerAllocation={powerAllocation}
          setPowerAllocation={setPowerAllocation}
          shieldIntegrity={shieldIntegrity}
          coolantReserve={coolantReserve}
          stabilizerCharge={stabilizerCharge}
          crewStats={crewStats}
          assignCrewTask={assignCrewTask}
          onVentCoolant={handleVentCoolant}
          onStabilizerPulse={handleStabilizerPulse}
          playCommsChirp={playCommsChirp}
          mlNoiseSuppressionTicks={mlNoiseSuppressionTicks}
          activeFault={activeFault}
        />
      )}

      {/* Footer / Educational Section */}
      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: '#475569' }}>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <Info size={14} />
          <span>Resume Portfolio Demonstration: Time-Series Sensor Fusion ΔnomΔly detection.</span>
        </div>
        <div>
          <span>Designed with VΔnillΔ CSS, ReΔct & CΔnvΔs.</span>
        </div>
      </footer>

    </div>
  );
}
