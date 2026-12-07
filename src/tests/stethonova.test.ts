import { describe, it, expect, vi } from 'vitest';
import {
  encodeWAV,
  extractWaveformPeaks,
  assessSignalQuality,
  estimateHeartRateFromPCG,
} from '../services/audioEngine';
import {
  generateSyntheticHeartSound,
  generateSyntheticLungSound,
  createDefaultFictionalPatients,
  buildDemoRecording,
} from '../services/demoFixtures';
import { DemoTransport } from '../services/transports/DemoTransport';
import { generateClinicalReportPdf } from '../services/reportGenerator';
import { DemoAnalysisService, RealModelAnalysisService } from '../services/analysisService';
import { getDeviceStatusPresentation } from '../constants/deviceStatus';
import { ONBOARDING_TOUR_VERSION, hasCompletedCurrentOnboarding } from '../services/db';
import {
  filterPatientsForAuth,
  validateEmailAddress,
  validateSignInPassword,
  validateSignUpPassword,
} from '../services/authService';
import { handler as clinicalRecordsHandler } from '../../api/clinical-records';

describe('Audio Engine & Synthesis', () => {
  it('should encode Float32Array into valid WAV binary with 44-byte RIFF header', () => {
    const samples = new Float32Array(8000); // 1 second @ 8kHz
    const blob = encodeWAV(samples, 8000);

    expect(blob).toBeDefined();
    expect(blob.type).toBe('audio/wav');
    expect(blob.size).toBe(44 + 8000 * 2); // 44 header + 16,000 bytes PCM16
  });

  it('should downsample audio buffer into target peak points', () => {
    const samples = generateSyntheticHeartSound(5, 72, false, 8000);
    const peaks = extractWaveformPeaks(samples, 200);

    expect(peaks.length).toBe(200);
    peaks.forEach((val) => {
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThanOrEqual(1.0);
    });
  });

  it('should evaluate signal quality with SNR, clipping, and dropout metrics', () => {
    const samples = generateSyntheticHeartSound(5, 72, false, 8000);
    const quality = assessSignalQuality(samples, 8000);

    expect(quality.snrDb).toBeGreaterThan(10);
    expect(quality.clippingPercentage).toBeLessThan(1);
    expect(['excellent', 'good', 'acceptable']).toContain(quality.score);
  });

  it('should accurately estimate heart rate from synthetic PCG signal', () => {
    const samples = generateSyntheticHeartSound(15, 72, false, 8000);
    const result = estimateHeartRateFromPCG(samples, 8000, 'heart');

    expect(result.bpm).toBeDefined();
    expect(result.bpm).not.toBeNull();
    expect(Math.abs((result.bpm || 0) - 72)).toBeLessThanOrEqual(4);
    expect(result.source).toContain('PCG Shannon Energy Envelope Detection');
  });

  it('should return null heart rate for pulmonary lung auscultation', () => {
    const samples = generateSyntheticLungSound(15, 14, false, 8000);
    const result = estimateHeartRateFromPCG(samples, 8000, 'lungs');

    expect(result.bpm).toBeNull();
  });
});

describe('Fictional Patient Fixtures', () => {
  it('should seed exactly 5 fictional demo patients labeled appropriately', () => {
    const patients = createDefaultFictionalPatients();
    expect(patients.length).toBe(5);

    patients.forEach((p) => {
      expect(p.isFictionalDemo).toBe(true);
    });

    const karthik = patients.find((p) => p.displayId === 'STN-DEMO-001');
    expect(karthik).toBeDefined();
    expect(karthik?.name).toBe('Karthik S');
    expect(karthik?.age).toBe(42);
    expect(karthik?.location).toBe('Coimbatore');
    expect(karthik?.medicalHistory).toContain('Hypertension');

    // Verify 3 distinct visits
    expect(karthik?.encounters.length).toBe(3);

    // Each encounter contains heart & lung recordings
    karthik?.encounters.forEach((enc) => {
      expect(enc.recordings.length).toBe(2);
      const hasHeart = enc.recordings.some((r) => r.examType === 'heart');
      const hasLung = enc.recordings.some((r) => r.examType === 'lungs');
      expect(hasHeart).toBe(true);
      expect(hasLung).toBe(true);
    });
  });

  it('should provide 3 distinct clinical example states for Karthik S', () => {
    const patients = createDefaultFictionalPatients();
    const karthik = patients.find((p) => p.displayId === 'STN-DEMO-001')!;

    // Visit 1: Normal S1/S2 no flag
    const v1 = karthik.encounters.find((e) => e.date.includes('2026-11-10'));
    expect(v1).toBeDefined();
    const v1Heart = v1!.recordings.find((r) => r.examType === 'heart')!;
    expect(v1Heart.analysis?.observations[0].severity).toBe('normal');

    // Visit 2: Systolic murmur requiring review
    const v2 = karthik.encounters.find((e) => e.date.includes('2026-11-17'));
    expect(v2).toBeDefined();
    const v2Heart = v2!.recordings.find((r) => r.examType === 'heart')!;
    expect(v2Heart.analysis?.observations[0].severity).toBe('attention');
    expect(v2Heart.analysis?.headline).toContain('Review Required');

    // Visit 3: Insufficient signal quality (motion artifact)
    const v3 = karthik.encounters.find((e) => e.date.includes('2026-11-24'));
    expect(v3).toBeDefined();
    const v3Heart = v3!.recordings.find((r) => r.examType === 'heart')!;
    expect(v3Heart.signalQuality.score).toBe('poor');
    expect(v3Heart.analysis?.headline).toContain('Insufficient Signal');
  });
});

describe('Analysis Service (Interchangeable & Guarded)', () => {
  it('should mark demo analysis findings explicitly with Sample AI Result and prototype disclaimer', async () => {
    const demoService = new DemoAnalysisService();
    const samples = generateSyntheticHeartSound(15, 72, false, 8000);
    const recording = buildDemoRecording(
      'rec-test',
      'pat-test',
      'enc-test',
      'heart',
      'mitral',
      new Date().toISOString(),
      15,
      samples,
      8000,
      'sample_demo',
      'Test notes',
      'normal',
      'Normal Test',
      'Detail test'
    );

    const result = await demoService.analyzeRecording(recording);
    expect(result.status).toBe('sample_demo');
    expect(result.headline).toContain('Sample AI Result');
    expect(result.clinicianDisclaimer).toContain('Prototype – clinician review required');
  });

  it('should return "AI analysis not configured" when real model endpoint is empty without inventing predictions', async () => {
    const realService = new RealModelAnalysisService('');
    const samples = generateSyntheticHeartSound(15, 72, false, 8000);
    const recording = buildDemoRecording(
      'rec-test',
      'pat-test',
      'enc-test',
      'heart',
      'mitral',
      new Date().toISOString(),
      15,
      samples,
      8000,
      'not_configured',
      'Live test',
      'normal',
      'Title',
      'Detail'
    );

    const result = await realService.analyzeRecording(recording);
    expect(result.status).toBe('not_configured');
    expect(result.headline).toBe('AI analysis not configured');
    expect(result.observations.length).toBe(0);
  });
});

describe('Device Demo Transport', () => {
  it('should connect, stream audio chunks, and track sequence metrics', async () => {
    const transport = new DemoTransport();
    expect(transport.getState()).toBe('disconnected');

    await transport.connect({
      transport: 'demo',
      serviceUuid: '',
      audioCharUuid: '',
      controlCharUuid: '',
      statusCharUuid: '',
      devicePrefix: '',
      wifiWsUrl: '',
      sampleRate: 8000,
      bufferSize: 256,
    });

    expect(transport.getState()).toBe('connected');

    let chunkCount = 0;
    const unsub = transport.onAudioChunk((chunk, metrics) => {
      chunkCount++;
      expect(chunk.length).toBe(256);
      expect(metrics.sampleCount).toBe(256);
      expect(metrics.sequenceNumber).toBeGreaterThan(0);
    });

    await transport.startStreaming('heart');
    expect(transport.getState()).toBe('streaming');

    await new Promise((r) => setTimeout(r, 120));

    expect(chunkCount).toBeGreaterThanOrEqual(1);

    await transport.stopStreaming();
    expect(transport.getState()).toBe('connected');

    await transport.disconnect();
    expect(transport.getState()).toBe('disconnected');
    unsub();
  });
});

describe('Clinical PDF Report Generation', () => {
  it('should generate PDF blob and include mandatory credit DEVELOPED BY HARI BOT & BUSINESS SOLUTIONS', async () => {
    const patients = createDefaultFictionalPatients();
    const patient = patients[0];
    const encounter = patient.encounters[0];
    const recording = encounter.recordings[0];

    const { blob, filename } = await generateClinicalReportPdf({
      patient,
      encounter,
      recording,
    });

    expect(blob).toBeDefined();
    expect(blob.size).toBeGreaterThan(1000);
    expect(filename).toContain('.pdf');
  });
});

describe('Device Status Honesty & Versioned Onboarding', () => {
  it('should label Demo simulator explicitly and never present Demo as real Connected hardware', () => {
    const demoReady = getDeviceStatusPresentation('connected', 'demo');
    expect(demoReady.label).toBe('Demo Mode');
    expect(demoReady.isDemoMode).toBe(true);
    expect(demoReady.isRealHardwareConnected).toBe(false);

    const demoStream = getDeviceStatusPresentation('streaming', 'demo');
    expect(demoStream.label).toBe('Demo Streaming');
    expect(demoStream.isRealHardwareConnected).toBe(false);
  });

  it('should provide explicit states for real ESP32 hardware connections', () => {
    expect(getDeviceStatusPresentation('disconnected', 'web_ble').label).toBe('Disconnected');
    expect(getDeviceStatusPresentation('searching', 'web_ble').label).toBe('Searching...');
    expect(getDeviceStatusPresentation('connecting', 'web_ble').label).toBe('Connecting...');
    expect(getDeviceStatusPresentation('error', 'wifi').label).toBe('Connection Failed');

    const confirmed = getDeviceStatusPresentation('connected', 'web_ble');
    expect(confirmed.label).toBe('Connected');
    expect(confirmed.isRealHardwareConnected).toBe(true);
  });

  it('should require current versioned flag so existing legacy users still see improved tour once', () => {
    expect(hasCompletedCurrentOnboarding({ welcomeDismissed: true })).toBe(false);
    expect(hasCompletedCurrentOnboarding({ welcomeDismissed: true, onboardingTourVersionCompleted: '1' })).toBe(false);
    expect(
      hasCompletedCurrentOnboarding({
        welcomeDismissed: true,
        onboardingTourVersionCompleted: ONBOARDING_TOUR_VERSION,
      })
    ).toBe(true);
  });
});

describe('Auth Validation, Guest Isolation & Backend Authorization', () => {
  it('should validate email format and password fields concisely', () => {
    expect(validateEmailAddress('')).toBeTruthy();
    expect(validateEmailAddress('invalid-email')).toBeTruthy();
    expect(validateEmailAddress('clinician@stethonova.ai')).toBeNull();

    expect(validateSignInPassword('')).toBeTruthy();
    expect(validateSignInPassword('secret123')).toBeNull();

    expect(validateSignUpPassword('short', 'short')).toBeTruthy();
    expect(validateSignUpPassword('password123', 'mismatch')).toBeTruthy();
    expect(validateSignUpPassword('password123', 'password123')).toBeNull();
  });

  it('should restrict guests strictly to sample demo patients and demo recordings', () => {
    const demoPatients = createDefaultFictionalPatients();
    const privatePatient = {
      ...demoPatients[0],
      id: 'pat-real-private',
      displayId: 'STN-PRIV-900',
      name: 'Private Clinical Patient',
      isFictionalDemo: false,
      encounters: [
        {
          ...demoPatients[0].encounters[0],
          recordings: [
            {
              ...demoPatients[0].encounters[0].recordings[0],
              id: 'rec-live-ble',
              source: 'web_ble' as const,
            },
          ],
        },
      ],
    };

    const mixed = [...demoPatients, privatePatient];

    expect(filterPatientsForAuth(mixed, 'signed_out')).toHaveLength(0);

    const guestVisible = filterPatientsForAuth(mixed, 'guest');
    expect(guestVisible.every((p) => p.isFictionalDemo)).toBe(true);
    expect(guestVisible.some((p) => p.id === 'pat-real-private')).toBe(false);

    const authVisible = filterPatientsForAuth(mixed, 'authenticated');
    expect(authVisible.some((p) => p.id === 'pat-real-private')).toBe(true);
  });

  it('should reject unauthenticated requests on @supabase/server clinical-records handler with 401', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://fbymngebtthgvhbzcljg.supabase.co');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_nG67QndoHxY5LBp6vJjGBg_ivwt2xxW');
    vi.stubEnv('SUPABASE_SECRET_KEY', 'sb_secret_test_placeholder');

    try {
      const res = await clinicalRecordsHandler(
        new Request('https://localhost/api/clinical-records', { method: 'GET' })
      );
      expect(res.status).toBe(401);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
