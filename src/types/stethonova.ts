export type ExamType = 'heart' | 'lungs';

export type AuscultationSite =
  | 'aortic'
  | 'pulmonic'
  | 'tricuspid'
  | 'mitral'
  | 'anterior_lung_upper_r'
  | 'anterior_lung_upper_l'
  | 'anterior_lung_lower_r'
  | 'anterior_lung_lower_l'
  | 'posterior_lung_upper_r'
  | 'posterior_lung_upper_l'
  | 'posterior_lung_lower_r'
  | 'posterior_lung_lower_l';

export interface SiteInfo {
  id: AuscultationSite;
  name: string;
  shortName: string;
  type: ExamType;
  description: string;
  coordinates: { x: number; y: number }; // percentage on anatomical chart (0-100)
}

export type ListeningFilter = 'bell' | 'diaphragm' | 'pulmonary' | 'extended';

export interface FilterOption {
  id: ListeningFilter;
  name: string;
  band: string;
  description: string;
  recommendedFor: string;
}

export type TransportType = 'demo' | 'web_ble' | 'native_ble' | 'wifi';

export type TransportState =
  | 'disconnected'
  | 'searching'
  | 'permission_needed'
  | 'connecting'
  | 'connected'
  | 'streaming'
  | 'reconnecting'
  | 'error';

export interface DeviceInfo {
  name: string;
  transport: TransportType;
  firmwareVersion?: string;
  hardwareModel?: string;
  batteryLevel?: number; // 0-100 percentage if available
  signalRssi?: number; // dBm if available
  sampleRate: number; // e.g. 4000, 8000, 16000
  channels: number; // 1 = mono
  bitDepth: number; // 16 bit
  protocolVersion: string;
  lastPacketTimestamp?: number;
  packetsReceived: number;
  droppedPackets: number;
}

export interface DeviceConfig {
  transport: TransportType;
  // BLE configuration
  serviceUuid: string;
  audioCharUuid: string;
  controlCharUuid: string;
  statusCharUuid: string;
  devicePrefix: string;
  // Wi-Fi configuration
  wifiWsUrl: string;
  // Audio configuration
  sampleRate: number;
  bufferSize: number;
}

export interface SignalQuality {
  snrDb: number;
  clippingPercentage: number;
  hasDropouts: boolean;
  score: 'excellent' | 'good' | 'acceptable' | 'poor' | 'insufficient';
  message: string;
}

export interface AnalysisFinding {
  title: string;
  detail: string;
  severity: 'normal' | 'observation' | 'attention';
}

export interface AnalysisResult {
  status: 'sample_demo' | 'live_observation' | 'not_configured';
  headline: string;
  observations: AnalysisFinding[];
  cadenceDescription?: string;
  clinicianDisclaimer: string; // e.g. "Prototype – clinician review required"
  analysisTimestamp: string;
  modelIdentifier?: string;
}

export interface Recording {
  id: string;
  patientId: string;
  encounterId: string;
  examType: ExamType;
  site: AuscultationSite;
  siteLabel: string;
  timestamp: string; // ISO date
  durationSeconds: number;
  sampleRate: number;
  source: 'demo' | 'web_ble' | 'native_ble' | 'wifi';
  audioBlob?: Blob; // Local binary audio
  audioUrl?: string; // Blob or synthetic URL
  waveformPeaks: number[]; // Downsampled PCG points for fast rendering (100-300 points)
  estimatedHeartRate: number | null; // BPM or null if unavailable / lungs
  heartRateSource?: string;
  signalQuality: SignalQuality;
  notes?: string;
  analysis?: AnalysisResult;
  appliedFilter: ListeningFilter;
  isIncomplete?: boolean; // If connection dropped mid-recording
}

export interface Encounter {
  id: string;
  patientId: string;
  date: string; // ISO date
  title: string;
  clinicianNotes: string;
  recordings: Recording[];
  status: 'completed' | 'in_progress';
}

export interface Patient {
  id: string;
  displayId: string; // e.g. STN-DEMO-001
  name: string;
  age: number;
  sex: 'Male' | 'Female' | 'Other';
  location: string;
  medicalHistory: string[];
  allergies: string[];
  clinicianNotes: string;
  isFictionalDemo: boolean;
  encounters: Encounter[];
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  defaultDurationSeconds: number;
  defaultFilter: ListeningFilter;
  deviceConfig: DeviceConfig;
  welcomeDismissed: boolean;
  onboardingTourVersionCompleted?: string;
  realModelApiEndpoint: string;
  realModelApiKey: string;
}
