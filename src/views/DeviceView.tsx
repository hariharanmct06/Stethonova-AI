import React, { useState } from 'react';
import { DeviceConfig, DeviceInfo, TransportState, TransportType } from '../types/stethonova';
import {
  Radio,
  Bluetooth,
  Wifi,
  Activity,
  Battery,
  Signal,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sliders,
  ChevronDown,
  ChevronUp,
  Cpu,
  Info,
  ExternalLink,
} from 'lucide-react';
import { WebBleTransport } from '../services/transports/WebBleTransport';
import { NativeBleTransport } from '../services/transports/NativeBleTransport';
import { MandatoryCredit } from '../components/MandatoryCredit';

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

  const isConnected = deviceState === 'connected' || deviceState === 'streaming';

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
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-primary tracking-tight">
            Device &amp; Hardware Transports
          </h1>
          <p className="text-xs sm:text-sm text-navy-secondary mt-0.5">
            Connect an ESP32 digital stethoscope sensor or switch to demo simulation.
          </p>
        </div>

        {/* Transport Type Selector Tabs */}
        <div className="bg-surface rounded-2xl border border-border p-2 shadow-card">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {/* 1. Demo Simulator */}
            <button
              type="button"
              onClick={() => onSwitchTransport('demo')}
              className={`p-3 rounded-xl text-left border transition-all ${
                currentConfig.transport === 'demo'
                  ? 'bg-primary-soft border-primary text-primary font-bold shadow-sm'
                  : 'bg-surface border-transparent hover:bg-slate-50 text-navy-secondary'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Activity className="w-4 h-4 text-primary" />
                <span className="text-xs font-bold">Demo Simulator</span>
              </div>
              <p className="text-[10px] text-navy-muted">Self-contained PCG audio</p>
            </button>

            {/* 2. Web Bluetooth LE */}
            <button
              type="button"
              onClick={() => onSwitchTransport('web_ble')}
              className={`p-3 rounded-xl text-left border transition-all ${
                currentConfig.transport === 'web_ble'
                  ? 'bg-primary-soft border-primary text-primary font-bold shadow-sm'
                  : 'bg-surface border-transparent hover:bg-slate-50 text-navy-secondary'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Bluetooth className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold">Web Bluetooth</span>
              </div>
              <p className="text-[10px] text-navy-muted">Chrome/Edge desktop &amp; mobile</p>
            </button>

            {/* 3. Native BLE (Capacitor) */}
            <button
              type="button"
              onClick={() => onSwitchTransport('native_ble')}
              className={`p-3 rounded-xl text-left border transition-all ${
                currentConfig.transport === 'native_ble'
                  ? 'bg-primary-soft border-primary text-primary font-bold shadow-sm'
                  : 'bg-surface border-transparent hover:bg-slate-50 text-navy-secondary'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Bluetooth className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-bold">Native BLE</span>
              </div>
              <p className="text-[10px] text-navy-muted">Android &amp; iOS app builds</p>
            </button>

            {/* 4. Wi-Fi WebSocket */}
            <button
              type="button"
              onClick={() => onSwitchTransport('wifi')}
              className={`p-3 rounded-xl text-left border transition-all ${
                currentConfig.transport === 'wifi'
                  ? 'bg-primary-soft border-primary text-primary font-bold shadow-sm'
                  : 'bg-surface border-transparent hover:bg-slate-50 text-navy-secondary'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Wifi className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold">Wi-Fi WebSocket</span>
              </div>
              <p className="text-[10px] text-navy-muted">Continuous high-speed socket</p>
            </button>
          </div>
        </div>

        {/* Platform Support Notices */}
        {currentConfig.transport === 'web_ble' && !webBleSupport.supported && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-accent-orange shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900">
              <span className="font-bold">Web Bluetooth Notice:</span>
              <p className="mt-1 leading-relaxed">{webBleSupport.reason}</p>
            </div>
          </div>
        )}

        {currentConfig.transport === 'native_ble' && !nativeBleSupport.supported && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="text-xs text-blue-900">
              <span className="font-bold">Native Capacitor BLE Container:</span>
              <p className="mt-1 leading-relaxed">{nativeBleSupport.reason}</p>
            </div>
          </div>
        )}

        {/* Device Status & Connect Control Card */}
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/80">
            <div className="flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner ${
                  isConnected ? 'bg-emerald-50 text-accent-green' : 'bg-slate-100 text-navy-secondary'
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

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-navy-primary">{deviceInfo.name}</h2>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full capitalize ${
                      deviceState === 'connected'
                        ? 'bg-green-100 text-accent-green'
                        : deviceState === 'streaming'
                        ? 'bg-amber-100 text-accent-orange animate-pulse'
                        : deviceState === 'connecting'
                        ? 'bg-blue-100 text-primary'
                        : 'bg-slate-100 text-navy-secondary'
                    }`}
                  >
                    {deviceState}
                  </span>
                </div>
                <p className="text-xs text-navy-secondary mt-0.5">
                  Protocol: <span className="font-mono font-medium">{deviceInfo.protocolVersion}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConnectToggle}
              disabled={isBusy}
              className={`px-6 py-3 rounded-xl font-bold text-xs shadow-md transition-all active:scale-95 touch-target ${
                isConnected
                  ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                  : 'bg-primary hover:bg-primary-hover text-white'
              }`}
            >
              {isBusy
                ? 'Processing...'
                : isConnected
                ? 'Disconnect Device'
                : currentConfig.transport === 'demo'
                ? 'Connect Demo Simulator'
                : 'Scan & Connect'}
            </button>
          </div>

          {/* Real Telemetry Readout Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5">
            {/* Firmware */}
            <div>
              <span className="text-[11px] text-navy-secondary">Firmware Version</span>
              <p className="text-xs font-bold font-mono text-navy-primary mt-0.5">
                {deviceInfo.firmwareVersion || '--'}
              </p>
            </div>

            {/* Sample Rate */}
            <div>
              <span className="text-[11px] text-navy-secondary">PCM Audio Sampling</span>
              <p className="text-xs font-bold font-mono text-navy-primary mt-0.5">
                {deviceInfo.sampleRate} Hz (Mono 16-bit)
              </p>
            </div>

            {/* Battery Level (Shown only when real battery level is available) */}
            <div>
              <span className="text-[11px] text-navy-secondary">Battery Level</span>
              <p className="text-xs font-bold font-mono text-navy-primary mt-0.5 flex items-center gap-1.5">
                {deviceInfo.batteryLevel !== undefined ? (
                  <>
                    <Battery className="w-3.5 h-3.5 text-accent-green" />
                    <span>{deviceInfo.batteryLevel}%</span>
                  </>
                ) : (
                  <span className="text-navy-muted">--</span>
                )}
              </p>
            </div>

            {/* Signal Strength (RSSI) */}
            <div>
              <span className="text-[11px] text-navy-secondary">Signal Strength</span>
              <p className="text-xs font-bold font-mono text-navy-primary mt-0.5 flex items-center gap-1.5">
                {deviceInfo.signalRssi !== undefined ? (
                  <>
                    <Signal className="w-3.5 h-3.5 text-primary" />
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
            <div>
              <span>Packets Received: </span>
              <span className="font-mono font-bold text-navy-primary">{deviceInfo.packetsReceived}</span>
              <span className="mx-2">•</span>
              <span>Gaps/Dropped: </span>
              <span className="font-mono font-bold text-navy-primary">{deviceInfo.droppedPackets}</span>
            </div>

            {deviceInfo.lastPacketTimestamp && (
              <span className="text-[11px] text-navy-muted">
                Last Packet: {new Date(deviceInfo.lastPacketTimestamp).toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>

        {/* Error / Alert notification banner */}
        {errorMessage && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-800 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Hardware Connection Alert:</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Collapsible Advanced Device Settings */}
        <div className="bg-surface rounded-2xl border border-border shadow-card overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors touch-target"
          >
            <div className="flex items-center gap-2.5">
              <Sliders className="w-4 h-4 text-primary" />
              <span className="text-xs font-bold text-navy-primary">Advanced Device &amp; GATT UUIDs</span>
            </div>
            {showAdvanced ? <ChevronUp className="w-4 h-4 text-navy-muted" /> : <ChevronDown className="w-4 h-4 text-navy-muted" />}
          </button>

          {showAdvanced && (
            <div className="p-5 border-t border-border/80 bg-background/50 space-y-4">
              <p className="text-xs text-navy-secondary">
                Configure firmware GATT characteristics, advertised prefixes, or Wi-Fi WebSocket endpoints matching your ESP32 build.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-navy-primary mb-1">
                    GATT Service UUID
                  </label>
                  <input
                    type="text"
                    value={tempConfig.serviceUuid}
                    onChange={(e) => setTempConfig({ ...tempConfig, serviceUuid: e.target.value })}
                    className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs font-mono text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-navy-primary mb-1">
                    Audio Notify Characteristic UUID
                  </label>
                  <input
                    type="text"
                    value={tempConfig.audioCharUuid}
                    onChange={(e) => setTempConfig({ ...tempConfig, audioCharUuid: e.target.value })}
                    className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs font-mono text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-navy-primary mb-1">
                    Control Write Characteristic UUID
                  </label>
                  <input
                    type="text"
                    value={tempConfig.controlCharUuid}
                    onChange={(e) => setTempConfig({ ...tempConfig, controlCharUuid: e.target.value })}
                    className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs font-mono text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-navy-primary mb-1">
                    Advertised Device Name Prefix
                  </label>
                  <input
                    type="text"
                    value={tempConfig.devicePrefix}
                    onChange={(e) => setTempConfig({ ...tempConfig, devicePrefix: e.target.value })}
                    placeholder="e.g. STETHO-"
                    className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs font-mono text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-navy-primary mb-1">
                    Wi-Fi WebSocket Endpoint URL
                  </label>
                  <input
                    type="text"
                    value={tempConfig.wifiWsUrl}
                    onChange={(e) => setTempConfig({ ...tempConfig, wifiWsUrl: e.target.value })}
                    placeholder="ws://192.168.4.1:8080/audio or ws://localhost:8080/audio"
                    className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs font-mono text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <p className="text-[10px] text-navy-muted mt-1">
                    Note: For HTTPS environments, use the local secure proxy (gateway/gateway.js) or wss://.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                {saveSuccess && (
                  <span className="text-xs text-accent-green font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Settings Saved
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSaveAdvanced}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95"
                >
                  Save Advanced Settings
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
