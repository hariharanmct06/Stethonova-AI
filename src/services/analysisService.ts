import { AnalysisResult, Recording } from '../types/stethonova';

export interface IAnalysisService {
  analyzeRecording(recording: Recording): Promise<AnalysisResult>;
}

export class DemoAnalysisService implements IAnalysisService {
  public async analyzeRecording(recording: Recording): Promise<AnalysisResult> {
    // Artificial latency to simulate realistic local or cloud inference
    await new Promise((r) => setTimeout(r, 650));

    const timestamp = new Date().toISOString();
    const isHeart = recording.examType === 'heart';
    const quality = recording.signalQuality;

    if (quality.score === 'insufficient' || quality.score === 'poor') {
      return {
        status: 'sample_demo',
        headline: 'Sample AI Result: Signal Quality Review Needed',
        observations: [
          {
            title: 'Suboptimal Acoustic Contact',
            detail: `Signal assessment flagged elevated artifact (${quality.clippingPercentage}% clipping/dropouts). Automated acoustic analysis withheld to prevent false observations.`,
            severity: 'attention',
          },
        ],
        cadenceDescription: 'Cadence calculation suspended due to movement friction.',
        clinicianDisclaimer: 'Prototype – clinician review required. Sample AI Result.',
        analysisTimestamp: timestamp,
        modelIdentifier: 'StethoNova-PCG-Net-v1.4 (Demo Service)',
      };
    }

    if (isHeart) {
      const hrText = recording.estimatedHeartRate
        ? `Estimated ventricular rate: ${recording.estimatedHeartRate} BPM (${recording.heartRateSource || 'PCG Detection'}).`
        : 'Heart rate cadence pending clearer acoustic tracing.';

      return {
        status: 'sample_demo',
        headline: 'Sample AI Result: Cardiac Auscultation Pattern',
        observations: [
          {
            title: 'S1 & S2 Acoustic Boundaries',
            detail: 'Normal physiological closure sounds observed. High-frequency click transients absent.',
            severity: 'normal',
          },
          {
            title: 'Systolic Phase Interval',
            detail: 'Even acoustic energy baseline between first and second heart sounds. No significant continuous holo-systolic murmur pattern detected in this segment.',
            severity: 'normal',
          },
        ],
        cadenceDescription: hrText,
        clinicianDisclaimer: 'Prototype – clinician review required. Sample AI Result.',
        analysisTimestamp: timestamp,
        modelIdentifier: 'StethoNova-PCG-Net-v1.4 (Demo Service)',
      };
    } else {
      return {
        status: 'sample_demo',
        headline: 'Sample AI Result: Pulmonary Auscultation Pattern',
        observations: [
          {
            title: 'Vesicular Breath Sound Profile',
            detail: 'Uniform airflow detected across inspiratory cycle. Expiratory sound is softer and shorter, typical of peripheral lung parenchymal acoustics.',
            severity: 'normal',
          },
          {
            title: 'Adventitious Sound Analysis',
            detail: 'No high-pitch continuous musical wheezes (>400 Hz) or discontinuous explosive crackles detected above the acoustic noise floor.',
            severity: 'normal',
          },
        ],
        cadenceDescription: 'Regular respiratory acoustic cycle without prolonged expiratory phase.',
        clinicianDisclaimer: 'Prototype – clinician review required. Sample AI Result.',
        analysisTimestamp: timestamp,
        modelIdentifier: 'StethoNova-Pulmo-v1.2 (Demo Service)',
      };
    }
  }
}

export class RealModelAnalysisService implements IAnalysisService {
  private endpoint: string;
  private apiKey?: string;

  constructor(endpoint: string, apiKey?: string) {
    this.endpoint = endpoint;
    this.apiKey = apiKey;
  }

  public async analyzeRecording(recording: Recording): Promise<AnalysisResult> {
    const timestamp = new Date().toISOString();

    if (!this.endpoint || this.endpoint.trim() === '') {
      return {
        status: 'not_configured',
        headline: 'AI analysis not configured',
        observations: [],
        clinicianDisclaimer: 'No external machine learning endpoint configured. To analyze live patient recordings, configure a compliant clinical inference server in Settings.',
        analysisTimestamp: timestamp,
      };
    }

    try {
      const formData = new FormData();
      if (recording.audioBlob) {
        formData.append('audio', recording.audioBlob, `pcg-${recording.id}.wav`);
      }
      formData.append('examType', recording.examType);
      formData.append('site', recording.site);
      formData.append('sampleRate', String(recording.sampleRate));

      const headers: Record<string, string> = {};
      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
      }

      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!res.ok) {
        throw new Error(`Inference server responded with HTTP ${res.status}`);
      }

      const json = await res.json();
      return {
        status: 'live_observation',
        headline: json.headline || 'Live Acoustic Observations',
        observations: json.observations || [],
        cadenceDescription: json.cadenceDescription,
        clinicianDisclaimer: 'Prototype – clinician review required. Live AI model prediction.',
        analysisTimestamp: timestamp,
        modelIdentifier: json.modelIdentifier || 'Custom Connected Model',
      };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown network error';
      return {
        status: 'not_configured',
        headline: 'Inference Connection Failed',
        observations: [
          {
            title: 'Endpoint Unreachable',
            detail: `Unable to connect to model server (${this.endpoint}): ${errorMsg}`,
            severity: 'attention',
          },
        ],
        clinicianDisclaimer: 'Prototype – clinician review required.',
        analysisTimestamp: timestamp,
      };
    }
  }
}

export function getAnalysisService(
  isDemo: boolean,
  apiEndpoint?: string,
  apiKey?: string
): IAnalysisService {
  if (isDemo || (!apiEndpoint && isDemo)) {
    return new DemoAnalysisService();
  }
  return new RealModelAnalysisService(apiEndpoint || '', apiKey);
}
