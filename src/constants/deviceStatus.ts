import { TransportState, TransportType } from '../types/stethonova';

export type StatusTone = 'neutral' | 'blue' | 'green' | 'orange' | 'red';

export interface DeviceStatusPresentation {
  /** Concise label shown in status badges and pills */
  label: string;
  /** Semantic color tone aligned with StethoNova palette */
  tone: StatusTone;
  /** True ONLY when an actual hardware link (BLE/Wi-Fi) is confirmed */
  isRealHardwareConnected: boolean;
  /** True when currently operating in synthetic Demo mode */
  isDemoMode: boolean;
  /** Plain-language guidance for first-time users */
  description: string;
}

/**
 * Shared presenter ensuring consistent, honest device state labels everywhere.
 * Demo simulator state is never presented as a live hardware connection.
 */
export function getDeviceStatusPresentation(
  deviceState: TransportState,
  transportType: TransportType
): DeviceStatusPresentation {
  if (transportType === 'demo') {
    switch (deviceState) {
      case 'streaming':
        return {
          label: 'Demo Streaming',
          tone: 'orange',
          isRealHardwareConnected: false,
          isDemoMode: true,
          description: 'Playing synthetic Demo heart/lung audio (not a live patient device).',
        };
      case 'connecting':
      case 'searching':
        return {
          label: 'Starting Demo...',
          tone: 'blue',
          isRealHardwareConnected: false,
          isDemoMode: true,
          description: 'Preparing synthetic Demo simulator audio.',
        };
      case 'connected':
        return {
          label: 'Demo Mode',
          tone: 'orange',
          isRealHardwareConnected: false,
          isDemoMode: true,
          description: 'Demo audio ready. Connect your StethoNova ESP32-S3 for live listening.',
        };
      default:
        return {
          label: 'Disconnected (Demo)',
          tone: 'neutral',
          isRealHardwareConnected: false,
          isDemoMode: true,
          description: 'Demo simulator paused. Connect your StethoNova hardware or start Demo.',
        };
    }
  }

  switch (deviceState) {
    case 'searching':
      return {
        label: 'Searching...',
        tone: 'blue',
        isRealHardwareConnected: false,
        isDemoMode: false,
        description: 'Looking for powered-on StethoNova ESP32-S3 devices nearby.',
      };
    case 'connecting':
      return {
        label: 'Connecting...',
        tone: 'blue',
        isRealHardwareConnected: false,
        isDemoMode: false,
        description: 'Completing handshake with your StethoNova stethoscope.',
      };
    case 'reconnecting':
      return {
        label: 'Reconnecting...',
        tone: 'orange',
        isRealHardwareConnected: false,
        isDemoMode: false,
        description: 'Restoring the connection to your StethoNova stethoscope.',
      };
    case 'connected':
      return {
        label: 'Connected',
        tone: 'green',
        isRealHardwareConnected: true,
        isDemoMode: false,
        description: 'Hardware handshake confirmed. Ready for live heart and lung listening.',
      };
    case 'streaming':
      return {
        label: 'Streaming PCG',
        tone: 'orange',
        isRealHardwareConnected: true,
        isDemoMode: false,
        description: 'Receiving live acoustic frames from your StethoNova stethoscope.',
      };
    case 'error':
      return {
        label: 'Connection Failed',
        tone: 'red',
        isRealHardwareConnected: false,
        isDemoMode: false,
        description: 'Could not reach hardware. Check power, proximity, and firmware setup, then retry.',
      };
    case 'permission_needed':
      return {
        label: 'Permission Needed',
        tone: 'orange',
        isRealHardwareConnected: false,
        isDemoMode: false,
        description: 'Allow Bluetooth or local network access to pair your StethoNova device.',
      };
    case 'disconnected':
    default:
      return {
        label: 'Disconnected',
        tone: 'neutral',
        isRealHardwareConnected: false,
        isDemoMode: false,
        description: 'Power on your StethoNova ESP32-S3 nearby and select Connect My StethoNova.',
      };
  }
}

export function getToneClasses(tone: StatusTone): {
  badge: string;
  dot: string;
} {
  switch (tone) {
    case 'green':
      return {
        badge: 'bg-emerald-50 text-accent-green border-emerald-200',
        dot: 'bg-accent-green',
      };
    case 'orange':
      return {
        badge: 'bg-accent-orange-soft text-amber-900 border-accent-orange/40',
        dot: 'bg-accent-orange',
      };
    case 'blue':
      return {
        badge: 'bg-primary-soft text-primary border-primary/30',
        dot: 'bg-primary animate-pulse',
      };
    case 'red':
      return {
        badge: 'bg-red-50 text-red-700 border-red-200',
        dot: 'bg-red-600',
      };
    case 'neutral':
    default:
      return {
        badge: 'bg-slate-100 text-navy-secondary border-border',
        dot: 'bg-slate-400',
      };
  }
}
