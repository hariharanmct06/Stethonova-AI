import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Patient, Recording, Encounter, AppSettings } from '../types/stethonova';
import { createDefaultFictionalPatients } from './demoFixtures';

interface StethonovaDBSchema extends DBSchema {
  patients: {
    key: string;
    value: Patient;
    indexes: { 'by-name': string; 'by-displayId': string };
  };
  recordings: {
    key: string;
    value: Recording;
    indexes: { 'by-patient': string; 'by-encounter': string };
  };
  settings: {
    key: string;
    value: { key: string; data: unknown };
  };
}

const DB_NAME = 'stethonova_ai_clinical_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<StethonovaDBSchema>> | null = null;

export async function getDb(): Promise<IDBPDatabase<StethonovaDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<StethonovaDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('patients')) {
          const patientStore = db.createObjectStore('patients', { keyPath: 'id' });
          patientStore.createIndex('by-name', 'name');
          patientStore.createIndex('by-displayId', 'displayId');
        }

        if (!db.objectStoreNames.contains('recordings')) {
          const recStore = db.createObjectStore('recordings', { keyPath: 'id' });
          recStore.createIndex('by-patient', 'patientId');
          recStore.createIndex('by-encounter', 'encounterId');
        }

        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function initDatabase(): Promise<void> {
  const db = await getDb();
  const count = await db.count('patients');
  if (count === 0) {
    // Seed initial fictional patients
    const initialPatients = createDefaultFictionalPatients();
    const tx = db.transaction(['patients', 'recordings'], 'readwrite');
    for (const patient of initialPatients) {
      await tx.objectStore('patients').put(patient);
      for (const enc of patient.encounters) {
        for (const rec of enc.recordings) {
          await tx.objectStore('recordings').put(rec);
        }
      }
    }
    await tx.done;
  }
}

export async function getAllPatients(): Promise<Patient[]> {
  const db = await getDb();
  const patients = await db.getAll('patients');
  // Sort with Karthik S (detailed demo) at the top, then newest
  return patients.sort((a, b) => {
    if (a.displayId === 'STN-DEMO-001') return -1;
    if (b.displayId === 'STN-DEMO-001') return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export async function getPatientById(id: string): Promise<Patient | undefined> {
  const db = await getDb();
  return db.get('patients', id);
}

export async function savePatient(patient: Patient): Promise<void> {
  const db = await getDb();
  patient.updatedAt = new Date().toISOString();
  await db.put('patients', patient);
}

export async function deletePatient(id: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['patients', 'recordings'], 'readwrite');
  await tx.objectStore('patients').delete(id);

  // Clean up associated recordings
  const recIndex = tx.objectStore('recordings').index('by-patient');
  let cursor = await recIndex.openCursor(id);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

export async function getRecordingById(id: string): Promise<Recording | undefined> {
  const db = await getDb();
  const rec = await db.get('recordings', id);
  if (rec && rec.audioBlob && !rec.audioUrl) {
    rec.audioUrl = URL.createObjectURL(rec.audioBlob);
  }
  return rec;
}

export async function saveRecording(recording: Recording): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['patients', 'recordings'], 'readwrite');

  // Save recording object
  await tx.objectStore('recordings').put(recording);

  // Update encounter within the patient
  const patient = await tx.objectStore('patients').get(recording.patientId);
  if (patient) {
    let encounter = patient.encounters.find((e) => e.id === recording.encounterId);
    if (!encounter) {
      // Create new encounter for today
      encounter = {
        id: recording.encounterId,
        patientId: recording.patientId,
        date: recording.timestamp,
        title: `Clinical Auscultation (${recording.examType === 'heart' ? 'Cardiac' : 'Pulmonary'})`,
        clinicianNotes: recording.notes || 'Recorded via Stethonova digital companion.',
        recordings: [recording],
        status: 'completed',
      };
      patient.encounters.unshift(encounter);
    } else {
      const existingRecIdx = encounter.recordings.findIndex((r) => r.id === recording.id);
      if (existingRecIdx >= 0) {
        encounter.recordings[existingRecIdx] = recording;
      } else {
        encounter.recordings.unshift(recording);
      }
    }
    patient.updatedAt = new Date().toISOString();
    await tx.objectStore('patients').put(patient);
  }

  await tx.done;
}

export async function addEncounter(patientId: string, encounter: Encounter): Promise<void> {
  const db = await getDb();
  const patient = await db.get('patients', patientId);
  if (patient) {
    patient.encounters.unshift(encounter);
    patient.updatedAt = new Date().toISOString();
    await db.put('patients', patient);
  }
}

export async function resetToDemoFixtures(): Promise<void> {
  const db = await getDb();
  // Remove existing demo patients
  const allPatients = await db.getAll('patients');
  const userPatients = allPatients.filter((p) => !p.isFictionalDemo);

  const tx = db.transaction(['patients', 'recordings'], 'readwrite');
  await tx.objectStore('patients').clear();
  await tx.objectStore('recordings').clear();

  // Restore user-created patients
  for (const userPat of userPatients) {
    await tx.objectStore('patients').put(userPat);
    for (const enc of userPat.encounters) {
      for (const rec of enc.recordings) {
        await tx.objectStore('recordings').put(rec);
      }
    }
  }

  // Reseed default fictional patients
  const freshFixtures = createDefaultFictionalPatients();
  for (const patient of freshFixtures) {
    await tx.objectStore('patients').put(patient);
    for (const enc of patient.encounters) {
      for (const rec of enc.recordings) {
        await tx.objectStore('recordings').put(rec);
      }
    }
  }

  await tx.done;
}

export const ONBOARDING_TOUR_VERSION = '2';
export const WELCOME_TOUR_STORAGE_KEY = 'stethonova_onboarding_tour_v2_completed';

export function getWelcomeTourCompleted(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      window.localStorage?.getItem(WELCOME_TOUR_STORAGE_KEY) === ONBOARDING_TOUR_VERSION
    );
  } catch {
    return false;
  }
}

export function setWelcomeTourCompleted(completed: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (completed) {
      window.localStorage.setItem(WELCOME_TOUR_STORAGE_KEY, ONBOARDING_TOUR_VERSION);
    } else {
      window.localStorage.removeItem(WELCOME_TOUR_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts
  }
}

export function hasCompletedCurrentOnboarding(settings?: Partial<AppSettings>): boolean {
  return (
    settings?.onboardingTourVersionCompleted === ONBOARDING_TOUR_VERSION ||
    getWelcomeTourCompleted()
  );
}

export async function clearAllLocalData(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['patients', 'recordings', 'settings'], 'readwrite');
  await tx.objectStore('patients').clear();
  await tx.objectStore('recordings').clear();
  await tx.objectStore('settings').clear();
  await tx.done;
  setWelcomeTourCompleted(false);
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  defaultDurationSeconds: 15,
  defaultFilter: 'bell',
  welcomeDismissed: false,
  onboardingTourVersionCompleted: '',
  realModelApiEndpoint: '',
  realModelApiKey: '',
  deviceConfig: {
    transport: 'demo',
    serviceUuid: '19b10000-e8f2-537e-4f6c-d104768a1214',
    audioCharUuid: '19b10001-e8f2-537e-4f6c-d104768a1214',
    controlCharUuid: '19b10002-e8f2-537e-4f6c-d104768a1214',
    statusCharUuid: '19b10003-e8f2-537e-4f6c-d104768a1214',
    devicePrefix: 'STETHO-',
    wifiWsUrl: 'ws://192.168.4.1:8080/audio',
    sampleRate: 8000,
    bufferSize: 512,
  },
};

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb();
  const record = await db.get('settings', 'app_config');
  const tourCompletedLocally = getWelcomeTourCompleted();
  if (record && record.data) {
    const merged = { ...DEFAULT_APP_SETTINGS, ...(record.data as Partial<AppSettings>) };
    return {
      ...merged,
      onboardingTourVersionCompleted: tourCompletedLocally
        ? ONBOARDING_TOUR_VERSION
        : merged.onboardingTourVersionCompleted || '',
    };
  }
  return {
    ...DEFAULT_APP_SETTINGS,
    onboardingTourVersionCompleted: tourCompletedLocally ? ONBOARDING_TOUR_VERSION : '',
  };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  if (settings.onboardingTourVersionCompleted === ONBOARDING_TOUR_VERSION) {
    setWelcomeTourCompleted(true);
  } else if (!settings.onboardingTourVersionCompleted) {
    setWelcomeTourCompleted(false);
  }
  const db = await getDb();
  await db.put('settings', { key: 'app_config', data: settings });
}

export async function getStorageEstimate(): Promise<{ usedMb: string; quotaMb: string }> {
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const { usage, quota } = await navigator.storage.estimate();
      const usedMb = ((usage || 0) / (1024 * 1024)).toFixed(2);
      const quotaMb = ((quota || 0) / (1024 * 1024)).toFixed(0);
      return { usedMb, quotaMb };
    } catch {
      // ignore
    }
  }
  return { usedMb: '0.85', quotaMb: 'Available' };
}
