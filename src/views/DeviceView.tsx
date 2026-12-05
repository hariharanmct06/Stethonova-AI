import React, { useState } from 'react';
import { DeviceConfig, DeviceInfo, TransportState, TransportType } from '../types/stethonova';
import {
  Bluetooth,
  Wifi,
  Activity,
  Battery,
  Signal,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  ChevronDown,
  ChevronUp,
  Info,
  RefreshCw,
} from 'lucide-react';
import { WebBleTransport } from '../services/transports/WebBleTransport';
import { NativeBleTransport } from '../services/transports/NativeBleTransport';
import { MandatoryCredit } from '../components/MandatoryCredit';
import { getDeviceStatusPresentation, getToneClasses } from '../constants/deviceStatus';

interface DeviceViewProps {
  deviceState: TransportState;
  deviceInfo: DeviceInfo;
  currentConfig: DeviceConfig;
  onConnect: () => Promise<void>;
  onDisconnect: () => Promise<void>;
  onSwitchTransport: (type: TransportType) => void;
  onUpdateConfig: (config: Partial<DeviceConfig>) => void;
  errorMessage?: string;
}

export const DeviceView: React.FC<DeviceViewProps> = ({
  deviceState,
  deviceInfo,
  currentConfig,
  onConnect,
  onDisconnect,
  onSwitchTransport,
  onUpdateConfig,
  errorMessage,
}) => {
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [tempConfig, setTempConfig] = useState<DeviceConfig>({ ...currentConfig });
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  const statusInfo = getDeviceStatusPresentation(deviceState, currentConfig.transport);
  const toneClasses = getToneClasses(statusInfo.tone);
  const isConnected = deviceState === 'connected' || deviceState === 'streaming';
  const isRealConnected = statusInfo.isRealHardwareConnected;

  const handleConnectToggle = async () => {
    setIsBusy(true);
    try {
      if (isConnected) {
        await onDisconnect();
      } else {
        await onConnect();
      }
    } catch {
      // Error handled via state
    } finally {
      setIsBusy(false);
    }
  };

  const handleReconnect = async () => {
    setIsBusy(true);
    try {
      if (isConnected) {
        await onDisconnect();
      }
      await onConnect();
    } catch {
      // Error handled via state
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveAdvanced = () => {
    onUpdateConfig(tempConfig);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  // Check platform support for active transport
  const webBleSupport = WebBleTransport.isSupported();
  const nativeBleSupport = NativeBleTransport.isSupported();

  return (
    <div className="flex-1 flex flex-col min-h-full">
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-primary tracking-tight">
            Connect My StethoNova &amp; Transports
          </h1>
          <p className="text-xs sm:text-sm text-navy-secondary mt-1">
            Power on your StethoNova ESP32-S3 nearby and choose Bluetooth, Wi‑Fi, or labelled Demo simulation.
          </p>
        </div>

        {/* Transport Type Selector Tabs */}
        <section
          aria-label="Hardware transport mode"
          className="bg-surface rounded-2xl border border-border p-2 shadow-card"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Select transport">
            {/* 1. Demo Simulator */}
            <button
              type="button"
              onClick={() => onSwitchTransport('demo')}
              aria-pressed={currentConfig.transport === 'demo'}
              className={`min-h-[68px] p-3 rounded-xl text-left border transition-all ${
                currentConfig.transport === 'demo'
                  ? 'bg-primary-soft border-primary text-primary font-bold shadow-subtle'
                  : 'bg-surface border-transparent hover:bg-slate-50 text-navy-secondary'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Activity className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs font-bold">Demo Simulator</span>
              </div>
              <p className="text-[11px] text-navy-muted leading-snug">Self-contained PCG audio</p>
            </button>

            {/* 2. Web Bluetooth LE */}
            <button
              type="button"
              onClick={() => onSwitchTransport('web_ble')}
              aria-pressed={currentConfig.transport === 'web_ble'}
              className={`min-h-[68px] p-3 rounded-xl text-left border transition-all ${
                currentConfig.transport === 'web_ble'
                  ? 'bg-primary-soft border-primary text-primary font-bold shadow-subtle'
                  : 'bg-surface border-transparent hover:bg-slate-50 text-navy-secondary'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Bluetooth className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-bold">Web Bluetooth</span>
              </div>
              <p className="text-[11px] text-navy-muted leading-snug">Chrome/Edge desktop &amp; mobile</p>
            </button>

            {/* 3. Native BLE (Capacitor) */}
            <button
              type="button"
              onClick={() => onSwitchTransport('native_ble')}
              aria-pressed={currentConfig.transport === 'native_ble'}
              className={`min-h-[68px] p-3 rounded-xl text-left border transition-all ${
                currentConfig.transport === 'native_ble'
                  ? 'bg-primary-soft border-primary text-primary font-bold shadow-subtle'
                  : 'bg-surface border-transparent hover:bg-slate-50 text-navy-secondary'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Bluetooth className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="text-xs font-bold">Native BLE</span>
              </div>
              <p className="text-[11px] text-navy-muted leading-snug">Android &amp; iOS app builds</p>
            </button>

            {/* 4. Wi-Fi WebSocket */}
            <button
              type="button"
              onClick={() => onSwitchTransport('wifi')}
              aria-pressed={currentConfig.transport === 'wifi'}
              className={`min-h-[68px] p-3 rounded-xl text-left border transition-all ${
                currentConfig.transport === 'wifi'
                  ? 'bg-primary-soft border-primary text-primary font-bold shadow-subtle'
                  : 'bg-surface border-transparent hover:bg-slate-50 text-navy-secondary'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Wifi className="w-4 h-4 text-accent-green shrink-0" />
                <span className="text-xs font-bold">Wi-Fi WebSocket</span>
              </div>
              <p className="text-[11px] text-navy-muted leading-snug">Continuous high-speed socket</p>
            </button>
          </div>
        </section>

        {/* Platform Support Notices */}
        {currentConfig.transport === 'web_ble' && !webBleSupport.supported && (
          <div className="bg-accent-orange-soft border border-accent-orange/40 rounded-2xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-accent-orange shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950">
              <span className="font-bold">Web Bluetooth Notice:</span>
              <p className="mt-1 leading-relaxed">{webBleSupport.reason}</p>
            </div>
          </div>
        )}

        {currentConfig.transport === 'native_ble' && !nativeBleSupport.supported && (
          <div className="bg-primary-soft/60 border border-brand-200 rounded-2xl p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="text-xs text-navy-primary">
              <span className="font-bold">Native Capacitor BLE Container:</span>
              <p className="mt-1 leading-relaxed text-navy-secondary">{nativeBleSupport.reason}</p>
            </div>
          </div>
        )}

        {/* Device Status & Connect Control Card */}
        <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/80">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-subtle shrink-0 ${
                  isRealConnected
                    ? 'bg-emerald-50 text-accent-green border border-emerald-200'
                    : currentConfig.transport === 'demo' && isConnected
                    ? 'bg-accent-orange-soft text-accent-orange border border-accent-orange/40'
                    : deviceState === 'error'
                    ? 'bg-red-50 text-red-600 border border-red-200'
                    : 'bg-slate-100 text-navy-secondary border border-border'
                }`}
              >
                {currentConfig.transport === 'wifi' ? (
                  <Wifi className="w-7 h-7" />
                ) : currentConfig.transport === 'demo' ? (
                  <Activity className="w-7 h-7" />
                ) : (
                  <Bluetooth className="w-7 h-7" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center flex-wrap gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-navy-primary truncate">{deviceInfo.name}</h2>
                  <span
                    data-testid="device-view-status-badge"
                    className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${toneClasses.badge}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${toneClasses.dot}`} aria-hidden="true" />
                    {statusInfo.label}
                  </span>
                </div>
                <p className="text-xs text-navy-secondary mt-1">{statusInfo.description}</p>
                <p className="text-[11px] text-navy-muted mt-0.5">
                  Protocol: <span className="font-mono font-medium text-navy-primary">{deviceInfo.protocolVersion}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end shrink-0">
              {currentConfig.transport === 'demo' && (
                <button
                  type="button"
                  onClick={() => onSwitchTransport(nativeBleSupport.supported ? 'native_ble' : 'web_ble')}
                  className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-sm transition-all active:scale-95 touch-target"
                >
                  Connect My StethoNova
                </button>
              )}

              {isConnected ? (
                <>
                  <button
                    type="button"
                    onClick={handleReconnect}
                    disabled={isBusy}
                    className="px-4 py-2.5 rounded-xl border border-border bg-surface hover:bg-slate-50 text-navy-primary font-bold text-xs transition-all active:scale-95 flex items-center gap-1.5 touch-target"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reconnect</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleConnectToggle}
                    disabled={isBusy}
                    className="px-5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs transition-all active:scale-95 touch-target"
                  >
                    {isBusy
                      ? 'Processing...'
                      : currentConfig.transport === 'demo'
                      ? 'Stop Demo'
                      : 'Disconnect'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleConnectToggle}
                  disabled={isBusy}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-xs shadow-sm transition-all active:scale-95 touch-target bg-primary hover:bg-primary-hover text-white"
                >
                  {isBusy
                    ? 'Connecting...'
                    : deviceState === 'error'
                    ? 'Retry Connection'
                    : currentConfig.transport === 'demo'
                    ? 'Start Demo Simulator'
                    : 'Connect My StethoNova'}
                </button>
              )}
            </div>
          </div>

          {/* Real Telemetry Readout Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
            {/* Firmware */}
            <div className="bg-background rounded-xl p-3.5 border border-border/70">
              <span className="text-[11px] font-medium text-navy-secondary block">Firmware Version</span>
              <p className="text-xs font-bold font-mono text-navy-primary mt-1 truncate">
                {deviceInfo.firmwareVersion || '--'}
              </p>
            </div>

            {/* Sample Rate */}
            <div className="bg-background rounded-xl p-3.5 border border-border/70">
              <span className="text-[11px] font-medium text-navy-secondary block">PCM Audio Sampling</span>
              <p className="text-xs font-bold font-mono text-navy-primary mt-1 tabular-nums">
                {deviceInfo.sampleRate} Hz (Mono 16-bit)
              </p>
            </div>

            {/* Battery Level */}
            <div className="bg-background rounded-xl p-3.5 border border-border/70">
              <span className="text-[11px] font-medium text-navy-secondary block">Battery Level</span>
              <p className="text-xs font-bold font-mono text-navy-primary mt-1 flex items-center gap-1.5 tabular-nums">
                {deviceInfo.batteryLevel !== undefined ? (
                  <>
                    <Battery className="w-3.5 h-3.5 text-accent-green shrink-0" />
                    <span>{deviceInfo.batteryLevel}%</span>
                  </>
                ) : (
                  <span className="text-navy-muted">--</span>
                )}
              </p>
            </div>

            {/* Signal Strength (RSSI) */}
            <div className="bg-background rounded-xl p-3.5 border border-border/70">
              <span className="text-[11px] font-medium text-navy-secondary block">Signal Strength</span>
              <p className="text-xs font-bold font-mono text-navy-primary mt-1 flex items-center gap-1.5 tabular-nums">
                {deviceInfo.signalRssi !== undefined ? (
                  <>
                    <Signal className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{deviceInfo.signalRssi} dBm</span>
                  </>
                ) : (
                  <span className="text-navy-muted">--</span>
                )}
              </p>
            </div>
          </div>

          {/* Stream Diagnostics Footer */}
          <div className="mt-5 pt-4 border-t border-border/80 flex flex-wrap items-center justify-between gap-3 text-xs text-navy-secondary">
            <div className="tabular-nums">
              <span>Packets Received: </span>
              <span className="font-mono font-bold text-navy-primary">{deviceInfo.packetsReceived}</span>
              <span className="mx-2" aria-hidden="true">•</span>
              <span>Gaps/Dropped: </span>
              <span className="font-mono font-bold text-navy-primary">{deviceInfo.droppedPackets}</span>
            </div>

            {deviceInfo.lastPacketTimestamp && (
              <span className="text-[11px] text-navy-muted tabular-nums">
                Last Packet: {new Date(deviceInfo.lastPacketTimestamp).toLocaleTimeString()}
              </span>
            )}
          </div>
        </section>

        {/* Error / Alert notification banner */}
        {errorMessage && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Connection Failed — Hardware Setup Check:</p>
                <p className="mt-1 leading-relaxed">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleConnectToggle}
              disabled={isBusy}
              className="px-4 py-2 rounded-xl bg-white border border-red-200 hover:bg-red-100/70 text-red-700 font-bold text-xs shrink-0 touch-target self-start sm:self-auto"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* ESP32-S3 Firmware & Setup Checklist */}
        <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-subtle space-y-3">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1.5 text-xs">
              <h3 className="font-bold text-navy-primary">
                ESP32-S3 Firmware &amp; Hardware Setup Requirements
              </h3>
              <p className="text-navy-secondary leading-relaxed">
                Live readings show <strong>Connected</strong> only after your StethoNova ESP32-S3 completes its Bluetooth LE GATT or Wi‑Fi WebSocket handshake.
                If your device firmware is not flashed or powered on nearby yet, setup on the hardware side is required — switch to <strong>Demo Simulator</strong> above to explore sample heart &amp; lung audio safely.
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] text-navy-secondary">
                <li className="bg-background border border-border/80 rounded-xl p-2.5">
                  <strong className="text-navy-primary block">Bluetooth LE Pairing:</strong>
                  Device name prefix <code className="font-mono text-primary">{currentConfig.devicePrefix || 'STETHO-'}</code> • Service UUID configured below
                </li>
                <li className="bg-background border border-border/80 rounded-xl p-2.5">
                  <strong className="text-navy-primary block">Wi‑Fi Audio Socket:</strong>
                  Same Wi‑Fi network or AP mode at <code className="font-mono text-primary">{currentConfig.wifiWsUrl}</code>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Collapsible Advanced Device Settings */}
        <section className="bg-surface rounded-2xl border border-border shadow-card overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            aria-expanded={showAdvanced}
            className="w-full px-5 sm:px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors touch-target"
          >
            <div className="flex items-center gap-2.5">
              <Sliders className="w-4 h-4 text-primary shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-navy-primary">Advanced Device &amp; GATT UUIDs</span>
            </div>
            {showAdvanced ? <ChevronUp className="w-4 h-4 text-navy-muted shrink-0" /> : <ChevronDown className="w-4 h-4 text-navy-muted shrink-0" />}
          </button>

          {showAdvanced && (
            <div className="p-5 sm:p-6 border-t border-border/80 bg-background/50 space-y-4">
              <p className="text-xs text-navy-secondary leading-relaxed">
                Configure firmware GATT characteristics, advertised prefixes, or Wi-Fi WebSocket endpoints matching your ESP32 build.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gatt-service-uuid" className="clinical-label">
                    GATT Service UUID
                  </label>
                  <input
                    id="gatt-service-uuid"
                    type="text"
                    value={tempConfig.serviceUuid}
                    onChange={(e) => setTempConfig({ ...tempConfig, serviceUuid: e.target.value })}
                    className="clinical-input font-mono bg-surface"
                  />
                </div>

                <div>
                  <label htmlFor="gatt-audio-uuid" className="clinical-label">
                    Audio Notify Characteristic UUID
                  </label>
                  <input
                    id="gatt-audio-uuid"
                    type="text"
                    value={tempConfig.audioCharUuid}
                    onChange={(e) => setTempConfig({ ...tempConfig, audioCharUuid: e.target.value })}
                    className="clinical-input font-mono bg-surface"
                  />
                </div>

                <div>
                  <label htmlFor="gatt-control-uuid" className="clinical-label">
                    Control Write Characteristic UUID
                  </label>
                  <input
                    id="gatt-control-uuid"
                    type="text"
                    value={tempConfig.controlCharUuid}
                    onChange={(e) => setTempConfig({ ...tempConfig, controlCharUuid: e.target.value })}
                    className="clinical-input font-mono bg-surface"
                  />
                </div>

                <div>
                  <label htmlFor="gatt-device-prefix" className="clinical-label">
                    Advertised Device Name Prefix
                  </label>
                  <input
                    id="gatt-device-prefix"
                    type="text"
                    value={tempConfig.devicePrefix}
                    onChange={(e) => setTempConfig({ ...tempConfig, devicePrefix: e.target.value })}
                    placeholder="e.g. STETHO-"
                    className="clinical-input font-mono bg-surface"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="wifi-ws-url" className="clinical-label">
                    Wi-Fi WebSocket Endpoint URL
                  </label>
                  <input
                    id="wifi-ws-url"
                    type="text"
                    value={tempConfig.wifiWsUrl}
                    onChange={(e) => setTempConfig({ ...tempConfig, wifiWsUrl: e.target.value })}
                    placeholder="ws://192.168.4.1:8080/audio or ws://localhost:8080/audio"
                    className="clinical-input font-mono bg-surface"
                  />
                  <p className="text-[11px] text-navy-muted mt-1.5">
                    Note: For HTTPS environments, use the local secure proxy (gateway/gateway.js) or wss://.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                {saveSuccess && (
                  <span className="text-xs text-accent-green font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    Settings Saved
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSaveAdvanced}
                  className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 touch-target"
                >
                  Save Advanced Settings
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
