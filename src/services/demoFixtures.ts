import { Patient, Recording, Encounter, AuscultationSite } from '../types/stethonova';
import {
  encodeWAV,
  extractWaveformPeaks,
  assessSignalQuality,
  estimateHeartRateFromPCG,
} from './audioEngine';
import { HEART_SITES, LUNG_SITES } from '../constants/auscultation';

const SAMPLE_RATE = 8000; // 8 kHz high-grade PCG sampling

/**
 * Synthesizes realistic Phonocardiogram (PCG) heart sounds with S1, S2, and optional murmur
 */
export function generateSyntheticHeartSound(
  durationSec: number = 15,
  bpm: number = 72,
  murmur: boolean = false,
  sampleRate: number = SAMPLE_RATE
): Float32Array {
  const totalSamples = Math.floor(sampleRate * durationSec);
  const samples = new Float32Array(totalSamples);
  const beatPeriodSec = 60 / bpm;
  const beatPeriodSamples = Math.floor(beatPeriodSec * sampleRate);

  let beatIndex = 0;
  while (beatIndex * beatPeriodSamples < totalSamples) {
    const s1Start = beatIndex * beatPeriodSamples;
    const s1Duration = Math.floor(sampleRate * 0.11); // 110ms

    // S1 component (Lub): 100 Hz down to 75 Hz
    for (let i = 0; i < s1Duration && s1Start + i < totalSamples; i++) {
      const t = i / sampleRate;
      const env = Math.sin((Math.PI * i) / s1Duration) * Math.exp(-18 * t);
      const freq = 105 - 250 * t;
      const val = 0.75 * env * Math.sin(2 * Math.PI * freq * t);
      samples[s1Start + i] += val;
    }

    // Optional systolic murmur between S1 and S2
    if (murmur) {
      const murmurStart = s1Start + Math.floor(sampleRate * 0.12);
      const murmurDur = Math.floor(sampleRate * 0.16);
      for (let i = 0; i < murmurDur && murmurStart + i < totalSamples; i++) {
        const env = Math.sin((Math.PI * i) / murmurDur); // diamond crescendo-decrescendo
        const noise = (Math.random() * 2 - 1) * 0.28;
        samples[murmurStart + i] += noise * env;
      }
    }

    // S2 component (Dub): ~300ms after S1, higher frequency 130 Hz down to 95 Hz
    const s2Start = s1Start + Math.floor(sampleRate * Math.min(0.32, beatPeriodSec * 0.38));
    const s2Duration = Math.floor(sampleRate * 0.085); // 85ms
    for (let i = 0; i < s2Duration && s2Start + i < totalSamples; i++) {
      const t = i / sampleRate;
      const env = Math.sin((Math.PI * i) / s2Duration) * Math.exp(-24 * t);
      const freq = 135 - 320 * t;
      const val = 0.62 * env * Math.sin(2 * Math.PI * freq * t);
      samples[s2Start + i] += val;
    }

    beatIndex++;
  }

  // Add subtle acoustic ambient background
  for (let i = 0; i < totalSamples; i++) {
    samples[i] += (Math.random() * 2 - 1) * 0.015;
  }

  return samples;
}

/**
 * Synthesizes realistic pulmonary breath sounds (vesicular with optional wheezes/crackles)
 */
export function generateSyntheticLungSound(
  durationSec: number = 15,
  breathRate: number = 15, // 15 breaths per min
  wheeze: boolean = false,
  sampleRate: number = SAMPLE_RATE
): Float32Array {
  const totalSamples = Math.floor(sampleRate * durationSec);
  const samples = new Float32Array(totalSamples);
  const breathPeriodSec = 60 / breathRate;
  const breathPeriodSamples = Math.floor(breathPeriodSec * sampleRate);

  let breathIdx = 0;
  while (breathIdx * breathPeriodSamples < totalSamples) {
    const cycleStart = breathIdx * breathPeriodSamples;
    const inspDuration = Math.floor(sampleRate * 1.6); // 1.6s inhalation
    const pauseDur = Math.floor(sampleRate * 0.25);
    const expDuration = Math.floor(sampleRate * 1.5); // 1.5s exhalation

    // Inspiration (louder, higher frequency turbulent flow)
    for (let i = 0; i < inspDuration && cycleStart + i < totalSamples; i++) {
      const tNorm = i / inspDuration;
      const env = Math.sin(Math.PI * tNorm);
      const noise = (Math.random() * 2 - 1) * 0.35;
      samples[cycleStart + i] += noise * env;

      if (wheeze && tNorm > 0.4) {
        // High pitched musical wheeze ~440 Hz
        const t = i / sampleRate;
        const wVal = 0.22 * Math.sin(2 * Math.PI * 440 * t) * env;
        samples[cycleStart + i] += wVal;
      }
    }

    // Expiration (softer, lower pitch)
    const expStart = cycleStart + inspDuration + pauseDur;
    for (let i = 0; i < expDuration && expStart + i < totalSamples; i++) {
      const tNorm = i / expDuration;
      const env = Math.sin(Math.PI * tNorm) * Math.exp(-1.5 * tNorm);
      const noise = (Math.random() * 2 - 1) * 0.18;
      samples[expStart + i] += noise * env;

      if (wheeze && tNorm < 0.6) {
        const t = i / sampleRate;
        const wVal = 0.18 * Math.sin(2 * Math.PI * 420 * t) * env;
        samples[expStart + i] += wVal;
      }
    }

    breathIdx++;
  }

  // Low baseline rush
  for (let i = 0; i < totalSamples; i++) {
    samples[i] += (Math.random() * 2 - 1) * 0.02;
  }

  return samples;
}

/**
 * Synthesizes noisy/artifact audio with dropouts & clipping
 */
export function generateNoisyArtifactSound(
  durationSec: number = 15,
  sampleRate: number = SAMPLE_RATE
): Float32Array {
  const totalSamples = Math.floor(sampleRate * durationSec);
  const samples = new Float32Array(totalSamples);

  // Very faint heartbeat buried in motion artifact
  const faintHeart = generateSyntheticHeartSound(durationSec, 70, false, sampleRate);
  for (let i = 0; i < totalSamples; i++) {
    samples[i] = faintHeart[i] * 0.15 + (Math.random() * 2 - 1) * 0.08;
  }

  // Add random motion friction thumps with clipping
  const thumpInterval = Math.floor(sampleRate * 1.5);
  for (let t = 0; t < totalSamples; t += thumpInterval) {
    const thumpLen = Math.floor(sampleRate * 0.25);
    for (let i = 0; i < thumpLen && t + i < totalSamples; i++) {
      const sign = Math.random() > 0.5 ? 1 : -1;
      samples[t + i] = sign * 0.99; // definite clipping artifact
    }
  }

  // Add dropouts (flat zeros)
  const dropStart = Math.floor(sampleRate * 6);
  const dropLen = Math.floor(sampleRate * 1.2);
  for (let i = 0; i < dropLen && dropStart + i < totalSamples; i++) {
    samples[dropStart + i] = 0;
  }

  return samples;
}

/**
 * Builds a complete Recording entity from synthetic samples
 */
export function buildDemoRecording(
  id: string,
  patientId: string,
  encounterId: string,
  examType: 'heart' | 'lungs',
  site: AuscultationSite,
  timestamp: string,
  durationSec: number,
  samples: Float32Array,
  sampleRate: number,
  analysisStatus: 'sample_demo' | 'not_configured',
  notes: string,
  findingSeverity: 'normal' | 'observation' | 'attention',
  findingTitle: string,
  findingDetail: string
): Recording {
  const blob = encodeWAV(samples, sampleRate);
  const audioUrl = URL.createObjectURL(blob);
  const waveformPeaks = extractWaveformPeaks(samples, 280);
  const signalQuality = assessSignalQuality(samples, sampleRate);
  const hrResult = estimateHeartRateFromPCG(samples, sampleRate, examType);

  const siteInfo = (examType === 'heart' ? HEART_SITES : LUNG_SITES).find(s => s.id === site);

  return {
    id,
    patientId,
    encounterId,
    examType,
    site,
    siteLabel: siteInfo?.name || site,
    timestamp,
    durationSeconds: durationSec,
    sampleRate,
    source: 'demo',
    audioBlob: blob,
    audioUrl,
    waveformPeaks,
    estimatedHeartRate: hrResult.bpm,
    heartRateSource: hrResult.source,
    signalQuality,
    notes,
    appliedFilter: examType === 'heart' ? 'bell' : 'pulmonary',
    analysis: {
      status: analysisStatus,
      headline: findingTitle,
      observations: [
        {
          title: findingTitle,
          detail: findingDetail,
          severity: findingSeverity,
        },
      ],
      cadenceDescription:
        examType === 'heart'
          ? (hrResult.bpm ? `Regular S1/S2 cardiac cadence estimated at ${hrResult.bpm} BPM.` : 'Heart rate cadence pending clearer acoustic tracing.')
          : 'Vesicular airflow pattern observed during resting respiratory phases.',
      clinicianDisclaimer: 'Prototype – clinician review required. Sample AI Result.',
      analysisTimestamp: timestamp,
      modelIdentifier: 'StethoNova-PCG-Net-v1.4 (Demo Fixture)',
    },
  };
}

/**
 * Creates the initial 5 fictional patients matching all user specifications
 */
export function createDefaultFictionalPatients(): Patient[] {
  // 1. Primary Detailed Profile: Karthik S (STN-DEMO-001)
  const karthikId = 'pat-stn-demo-001';

  // Encounter 1: 10 Nov 2026 - Normal S1/S2, No Flag
  const enc1Id = 'enc-karthik-1';
  const heart1Samples = generateSyntheticHeartSound(15, 72, false);
  const lung1Samples = generateSyntheticLungSound(15, 14, false);

  const rec1Heart = buildDemoRecording(
    'rec-karthik-1-h',
    karthikId,
    enc1Id,
    'heart',
    'mitral',
    '2026-11-10T09:30:00Z',
    15,
    heart1Samples,
    SAMPLE_RATE,
    'sample_demo',
    'Clear apical S1/S2 heart sound. No murmurs or gallops noted. Stable baseline.',
    'normal',
    'Normal S1/S2 Rhythm (No Flag)',
    'Sample AI Result: Clear valve closures observed. Regular cadence without audible diastolic rumbles or high-pitch clicks.'
  );

  const rec1Lung = buildDemoRecording(
    'rec-karthik-1-l',
    karthikId,
    enc1Id,
    'lungs',
    'anterior_lung_upper_r',
    '2026-11-10T09:33:00Z',
    15,
    lung1Samples,
    SAMPLE_RATE,
    'sample_demo',
    'Bilateral vesicular breath sounds, no adventitious sounds.',
    'normal',
    'Normal Vesicular Breath Sounds',
    'Sample AI Result: Clean inspiratory and expiratory airflow. No bronchial breath sounds or crackles.'
  );

  const enc1: Encounter = {
    id: enc1Id,
    patientId: karthikId,
    date: '2026-11-10T09:30:00Z',
    title: 'Routine Cardiology Follow-up',
    clinicianNotes: 'Patient asymptomatic. BP 134/86 mmHg. Auscultation baseline recorded.',
    recordings: [rec1Heart, rec1Lung],
    status: 'completed',
  };

  // Encounter 2: 17 Nov 2026 - Systolic Murmur / Review Required
  const enc2Id = 'enc-karthik-2';
  const heart2Samples = generateSyntheticHeartSound(15, 84, true); // Murmur present
  const lung2Samples = generateSyntheticLungSound(15, 16, false);

  const rec2Heart = buildDemoRecording(
    'rec-karthik-2-h',
    karthikId,
    enc2Id,
    'heart',
    'aortic',
    '2026-11-17T14:15:00Z',
    15,
    heart2Samples,
    SAMPLE_RATE,
    'sample_demo',
    'Grade II/VI systolic ejection murmur audible at 2nd right intercostal space. Clinician review advised.',
    'attention',
    'Systolic Murmur Pattern (Review Required)',
    'Sample AI Result: Mid-systolic acoustic turbulence detected between S1 and S2. Suggested correlation with echocardiogram.'
  );

  const rec2Lung = buildDemoRecording(
    'rec-karthik-2-l',
    karthikId,
    enc2Id,
    'lungs',
    'posterior_lung_lower_r',
    '2026-11-17T14:18:00Z',
    15,
    lung2Samples,
    SAMPLE_RATE,
    'sample_demo',
    'Posterior lung bases clear to auscultation.',
    'normal',
    'Normal Posterior Lung Auscultation',
    'Sample AI Result: Normal vesicular sounds at right posterior lung base.'
  );

  const enc2: Encounter = {
    id: enc2Id,
    patientId: karthikId,
    date: '2026-11-17T14:15:00Z',
    title: 'Hypertension Review & Cardiac Check',
    clinicianNotes: 'Mild fatigue reported. Auscultation reveals systolic murmur at aortic area.',
    recordings: [rec2Heart, rec2Lung],
    status: 'completed',
  };

  // Encounter 3: 24 Nov 2026 - Insufficient Signal Quality
  const enc3Id = 'enc-karthik-3';
  const heart3Samples = generateNoisyArtifactSound(15);
  const lung3Samples = generateSyntheticLungSound(15, 15, true); // with mild wheeze

  const rec3Heart = buildDemoRecording(
    'rec-karthik-3-h',
    karthikId,
    enc3Id,
    'heart',
    'tricuspid',
    '2026-11-24T11:00:00Z',
    15,
    heart3Samples,
    SAMPLE_RATE,
    'sample_demo',
    'Patient moved chestpiece during examination. Waveform shows motion artifacts and clipping.',
    'attention',
    'Insufficient Signal Quality (Motion Artifact)',
    'Sample AI Result: Tracing compromised by probe repositioning friction and acoustic dropouts. Recording should be repeated.'
  );

  const rec3Lung = buildDemoRecording(
    'rec-karthik-3-l',
    karthikId,
    enc3Id,
    'lungs',
    'anterior_lung_lower_l',
    '2026-11-24T11:05:00Z',
    15,
    lung3Samples,
    SAMPLE_RATE,
    'sample_demo',
    'Expiratory wheeze observed at left lower base.',
    'observation',
    'Expiratory Wheeze Pattern',
    'Sample AI Result: Musical acoustic component (~420-440 Hz) observed during mid-expiration.'
  );

  const enc3: Encounter = {
    id: enc3Id,
    patientId: karthikId,
    date: '2026-11-24T11:00:00Z',
    title: 'Follow-up Auscultation Visit',
    clinicianNotes: 'Repeat auscultation performed. Chest acoustic contact intermittent on cardiac site.',
    recordings: [rec3Heart, rec3Lung],
    status: 'completed',
  };

  const karthik: Patient = {
    id: karthikId,
    displayId: 'STN-DEMO-001',
    name: 'Karthik S',
    age: 42,
    sex: 'Male',
    location: 'Coimbatore',
    medicalHistory: ['Hypertension'],
    allergies: ['None documented'],
    clinicianNotes: 'Longstanding follow-up for essential hypertension. Compliant with prescribed medications.',
    isFictionalDemo: true,
    encounters: [enc3, enc2, enc1],
    createdAt: '2026-11-10T09:00:00Z',
    updatedAt: '2026-11-24T11:30:00Z',
  };

  // 2. Meena R, 36, routine follow-up
  const meenaId = 'pat-stn-demo-002';
  const meenaHeart = generateSyntheticHeartSound(15, 68, false);
  const meenaLung = generateSyntheticLungSound(15, 15, false);
  const encMeena: Encounter = {
    id: 'enc-meena-1',
    patientId: meenaId,
    date: '2026-11-20T10:00:00Z',
    title: 'Annual Physical Follow-up',
    clinicianNotes: 'Routine wellness assessment. Vital signs normal.',
    recordings: [
      buildDemoRecording(
        'rec-meena-1-h',
        meenaId,
        'enc-meena-1',
        'heart',
        'mitral',
        '2026-11-20T10:05:00Z',
        15,
        meenaHeart,
        SAMPLE_RATE,
        'sample_demo',
        'Normal apex heart sound.',
        'normal',
        'Regular Cardiac Cycle',
        'Sample AI Result: Normal resting rhythm with physiological S1/S2 intervals.'
      ),
      buildDemoRecording(
        'rec-meena-1-l',
        meenaId,
        'enc-meena-1',
        'lungs',
        'anterior_lung_upper_l',
        '2026-11-20T10:08:00Z',
        15,
        meenaLung,
        SAMPLE_RATE,
        'sample_demo',
        'Normal vesicular breathing.',
        'normal',
        'Clear Lung Auscultation',
        'Sample AI Result: Uniform airflow without adventitious sounds.'
      ),
    ],
    status: 'completed',
  };

  const meena: Patient = {
    id: meenaId,
    displayId: 'STN-DEMO-002',
    name: 'Meena R',
    age: 36,
    sex: 'Female',
    location: 'Chennai',
    medicalHistory: ['Routine wellness check'],
    allergies: ['Penicillin (mild rash)'],
    clinicianNotes: 'Annual preventive exam. Healthy baseline auscultation.',
    isFictionalDemo: true,
    encounters: [encMeena],
    createdAt: '2026-11-20T09:45:00Z',
    updatedAt: '2026-11-20T10:15:00Z',
  };

  // 3. Ravi K, 61, documented hypertension history
  const raviId = 'pat-stn-demo-003';
  const raviHeart = generateSyntheticHeartSound(15, 78, true);
  const raviLung = generateSyntheticLungSound(15, 17, false);
  const encRavi: Encounter = {
    id: 'enc-ravi-1',
    patientId: raviId,
    date: '2026-11-18T16:00:00Z',
    title: 'Cardiovascular Risk Assessment',
    clinicianNotes: 'Hypertension monitored for 8 years. Blood pressure today 142/88 mmHg.',
    recordings: [
      buildDemoRecording(
        'rec-ravi-1-h',
        raviId,
        'enc-ravi-1',
        'heart',
        'aortic',
        '2026-11-18T16:05:00Z',
        15,
        raviHeart,
        SAMPLE_RATE,
        'sample_demo',
        'Prominent A2 component with mild systolic flow murmur.',
        'observation',
        'Aortic Valve Auscultation Observation',
        'Sample AI Result: Augmented aortic component sound consistent with systemic arterial pressure.'
      ),
      buildDemoRecording(
        'rec-ravi-1-l',
        raviId,
        'enc-ravi-1',
        'lungs',
        'posterior_lung_lower_l',
        '2026-11-18T16:09:00Z',
        15,
        raviLung,
        SAMPLE_RATE,
        'sample_demo',
        'Clear breath sounds bilaterally at bases.',
        'normal',
        'Normal Basilar Breath Sounds',
        'Sample AI Result: Clear alveolar air exchange without wet rales.'
      ),
    ],
    status: 'completed',
  };

  const ravi: Patient = {
    id: raviId,
    displayId: 'STN-DEMO-003',
    name: 'Ravi K',
    age: 61,
    sex: 'Male',
    location: 'Madurai',
    medicalHistory: ['Hypertension', 'Hyperlipidemia'],
    allergies: ['None documented'],
    clinicianNotes: 'Cardiovascular prevention protocol in place.',
    isFictionalDemo: true,
    encounters: [encRavi],
    createdAt: '2026-11-18T15:30:00Z',
    updatedAt: '2026-11-18T16:15:00Z',
  };

  // 4. Priya N, 28, cough follow-up
  const priyaId = 'pat-stn-demo-004';
  const priyaHeart = generateSyntheticHeartSound(15, 75, false);
  const priyaLung = generateSyntheticLungSound(15, 18, true); // Wheeze
  const encPriya: Encounter = {
    id: 'enc-priya-1',
    patientId: priyaId,
    date: '2026-11-22T11:30:00Z',
    title: 'Post-Viral Cough Evaluation',
    clinicianNotes: 'Persistent dry cough following upper respiratory infection 2 weeks ago.',
    recordings: [
      buildDemoRecording(
        'rec-priya-1-h',
        priyaId,
        'enc-priya-1',
        'heart',
        'pulmonic',
        '2026-11-22T11:35:00Z',
        15,
        priyaHeart,
        SAMPLE_RATE,
        'sample_demo',
        'Normal cardiac auscultation, no murmur.',
        'normal',
        'Normal Pulmonic Heart Sound',
        'Sample AI Result: Normal cardiac sounds during respiratory maneuvers.'
      ),
      buildDemoRecording(
        'rec-priya-1-l',
        priyaId,
        'enc-priya-1',
        'lungs',
        'anterior_lung_upper_r',
        '2026-11-22T11:38:00Z',
        15,
        priyaLung,
        SAMPLE_RATE,
        'sample_demo',
        'Mild bilateral end-expiratory polyphonic wheezing.',
        'attention',
        'High-Frequency Wheezing Pattern',
        'Sample AI Result: Characteristic airway hyperreactivity wheeze pattern observed.'
      ),
    ],
    status: 'completed',
  };

  const priya: Patient = {
    id: priyaId,
    displayId: 'STN-DEMO-004',
    name: 'Priya N',
    age: 28,
    sex: 'Female',
    location: 'Bengaluru',
    medicalHistory: ['Seasonal allergic rhinitis', 'Post-infectious cough'],
    allergies: ['Sulfonamides'],
    clinicianNotes: 'Bronchodilator trial initiated for nocturnal cough.',
    isFictionalDemo: true,
    encounters: [encPriya],
    createdAt: '2026-11-22T11:00:00Z',
    updatedAt: '2026-11-22T11:45:00Z',
  };

  // 5. Arjun V, 19, sample screening visit
  const arjunId = 'pat-stn-demo-005';
  const arjunHeart = generateSyntheticHeartSound(15, 60, false); // Athletic bradycardia
  const arjunLung = generateSyntheticLungSound(15, 12, false);
  const encArjun: Encounter = {
    id: 'enc-arjun-1',
    patientId: arjunId,
    date: '2026-11-23T15:00:00Z',
    title: 'Collegiate Athletic Pre-participation Screening',
    clinicianNotes: 'Collegiate runner. Resting athletic bradycardia noted.',
    recordings: [
      buildDemoRecording(
        'rec-arjun-1-h',
        arjunId,
        'enc-arjun-1',
        'heart',
        'mitral',
        '2026-11-23T15:04:00Z',
        15,
        arjunHeart,
        SAMPLE_RATE,
        'sample_demo',
        'Strong physiological S1/S2, resting sinus bradycardia (~60 BPM). No pathology.',
        'normal',
        'Physiological Athletic Cardiac Rhythm',
        'Sample AI Result: Normal resting cardiac sound profile with clear acoustic intervals.'
      ),
      buildDemoRecording(
        'rec-arjun-1-l',
        arjunId,
        'enc-arjun-1',
        'lungs',
        'posterior_lung_upper_l',
        '2026-11-23T15:08:00Z',
        15,
        arjunLung,
        SAMPLE_RATE,
        'sample_demo',
        'Deep vesicular air entry across all fields.',
        'normal',
        'Excellent Bilateral Lung Ventilation',
        'Sample AI Result: Robust vesicular inspiratory sounds with clear parenchyma.'
      ),
    ],
    status: 'completed',
  };

  const arjun: Patient = {
    id: arjunId,
    displayId: 'STN-DEMO-005',
    name: 'Arjun V',
    age: 19,
    sex: 'Male',
    location: 'Coimbatore',
    medicalHistory: ['None - collegiate athlete'],
    allergies: ['No known drug allergies (NKDA)'],
    clinicianNotes: 'Cleared for sports participation.',
    isFictionalDemo: true,
    encounters: [encArjun],
    createdAt: '2026-11-23T14:45:00Z',
    updatedAt: '2026-11-23T15:15:00Z',
  };

  return [karthik, meena, ravi, priya, arjun];
}
