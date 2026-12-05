import React, { useState, useEffect } from 'react';
import { Analytics } from '@vercel/analytics/react';
import {
  AppSettings,
  Patient,
  Recording,
  TransportState,
  TransportType,
} from './types/stethonova';
import {
  initDatabase,
  getAllPatients,
  getSettings,
  saveSettings,
  savePatient,
  deletePatient,
  saveRecording,
  getRecordingById,
  DEFAULT_APP_SETTINGS,
  ONBOARDING_TOUR_VERSION,
  hasCompletedCurrentOnboarding,
  setWelcomeTourCompleted,
} from './services/db';
import { DeviceManager } from './services/DeviceManager';
import { NativeBleTransport } from './services/transports/NativeBleTransport';
import { Header } from './components/Header';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { StartupSplash } from './components/StartupSplash';
import { WelcomeView, WelcomeFinishAction } from './views/WelcomeView';
import { HomeView } from './views/HomeView';
import { PatientsView } from './views/PatientsView';
import { RecordView } from './views/RecordView';
import { RecordingDetailView } from './views/RecordingDetailView';
import { ComparisonView } from './views/ComparisonView';
import { DeviceView } from './views/DeviceView';
import { SettingsView } from './views/SettingsView';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab | 'recording_detail'>('home');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [selectedRecordingId, setSelectedRecordingId] = useState<string>('');
  const [activeRecording, setActiveRecording] = useState<Recording | null>(null);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [showWelcome, setShowWelcome] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Device telemetry state
  const [deviceState, setDeviceState] = useState<TransportState>('disconnected');
  const [deviceError, setDeviceError] = useState<string | undefined>(undefined);
  const [transportType, setTransportType] = useState<TransportType>('demo');
  const [deviceInfo, setDeviceInfo] = useState(DeviceManager.getInstance().getDeviceInfo());

  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [showStartupSplash, setShowStartupSplash] = useState<boolean>(true);

  // Initial App Load
  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        await initDatabase();
        const loadedPatients = await getAllPatients();
        const loadedSettings = await getSettings();

        if (!mounted) return;

        setPatients(loadedPatients);
        setSettings(loadedSettings);

        if (loadedPatients.length > 0) {
          setSelectedPatientId(loadedPatients[0].id);
        }

        // Show 6-slide onboarding tour automatically until this version is skipped or completed
        if (!hasCompletedCurrentOnboarding(loadedSettings)) {
          setShowWelcome(true);
        }

        // Initialize DeviceManager with loaded config
        const manager = DeviceManager.getInstance();
        manager.updateConfig(loadedSettings.deviceConfig);
        setTransportType(loadedSettings.deviceConfig.transport);

        // Auto-connect demo transport if configured
        if (loadedSettings.deviceConfig.transport === 'demo') {
          manager.connect().catch(() => {});
        }
      } catch (err) {
        console.error('Failed to initialize Stethonova clinical database:', err);
        if (mounted && !hasCompletedCurrentOnboarding()) {
          setShowWelcome(true);
        }
      } finally {
        if (mounted) setIsInitializing(false);
      }
    }

    bootstrap();

    // Subscribe to DeviceManager state and telemetry
    const manager = DeviceManager.getInstance();
    const unsubState = manager.onStateChange((state, error) => {
      setDeviceState(state);
      setDeviceError(error);
      setDeviceInfo(manager.getDeviceInfo());
    });

    const telemetryInterval = window.setInterval(() => {
      setDeviceInfo(manager.getDeviceInfo());
    }, 1000);

    return () => {
      mounted = false;
      unsubState();
      clearInterval(telemetryInterval);
    };
  }, []);

  // Refresh active recording when selected
  useEffect(() => {
    if (selectedRecordingId) {
      getRecordingById(selectedRecordingId).then((rec) => {
        if (rec) setActiveRecording(rec);
      });
    }
  }, [selectedRecordingId]);

  const reloadData = async () => {
    const loadedPatients = await getAllPatients();
    setPatients(loadedPatients);
    if (!selectedPatientId && loadedPatients.length > 0) {
      setSelectedPatientId(loadedPatients[0].id);
    }
  };

  const handleCompleteWelcomeTour = (action: WelcomeFinishAction) => {
    setShowWelcome(false);
    setWelcomeTourCompleted(true);

    const manager = DeviceManager.getInstance();
    let nextConfig = settings.deviceConfig;

    if (action === 'connect') {
      const hardwareTransport = NativeBleTransport.isSupported().supported ? 'native_ble' : 'web_ble';
      if (settings.deviceConfig.transport === 'demo') {
        manager.switchTransport(hardwareTransport);
        setTransportType(hardwareTransport);
        nextConfig = { ...settings.deviceConfig, transport: hardwareTransport };
      }
      setActiveTab('device');
    } else if (action === 'demo') {
      manager.switchTransport('demo');
      setTransportType('demo');
      nextConfig = { ...settings.deviceConfig, transport: 'demo' };
      manager.connect().catch(() => {});
      setActiveTab('record');
    } else if (action === 'explore') {
      setActiveTab('home');
    }

    const updated: AppSettings = {
      ...settings,
      deviceConfig: nextConfig,
      welcomeDismissed: true,
      onboardingTourVersionCompleted: ONBOARDING_TOUR_VERSION,
    };
    setSettings(updated);
    saveSettings(updated).catch((err) => {
      console.error('Failed to persist welcome tour completion:', err);
    });
  };

  const handleSwitchTransport = (type: TransportType) => {
    const manager = DeviceManager.getInstance();
    manager.switchTransport(type);
    setTransportType(type);
    const updated = {
      ...settings,
      deviceConfig: { ...settings.deviceConfig, transport: type },
    };
    setSettings(updated);
    saveSettings(updated);
  };

  const handleConnect = async () => {
    const manager = DeviceManager.getInstance();
    await manager.connect();
  };

  const handleDisconnect = async () => {
    const manager = DeviceManager.getInstance();
    await manager.disconnect();
  };

  const handleSaveRecording = async (recording: Recording) => {
    await saveRecording(recording);
    await reloadData();
    setSelectedRecordingId(recording.id);
    setActiveRecording(recording);
  };

  const handleUpdateRecording = async (recording: Recording) => {
    await saveRecording(recording);
    await reloadData();
    setActiveRecording(recording);
  };

  const handleAddPatient = async (
    patientData: Omit<Patient, 'id' | 'createdAt' | 'updatedAt' | 'encounters'>
  ) => {
    const newPatient: Patient = {
      ...patientData,
      id: `pat-${Date.now()}`,
      encounters: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await savePatient(newPatient);
    await reloadData();
    setSelectedPatientId(newPatient.id);
  };

  const handleEditPatient = async (patient: Patient) => {
    await savePatient(patient);
    await reloadData();
  };

  const handleDeletePatient = async (id: string) => {
    await deletePatient(id);
    await reloadData();
    if (selectedPatientId === id) {
      const remaining = patients.filter((p) => p.id !== id);
      if (remaining.length > 0) setSelectedPatientId(remaining[0].id);
    }
  };

  const handleSelectRecording = (recordingId: string) => {
    setSelectedRecordingId(recordingId);
    setActiveTab('recording_detail');
  };

  const activePatient =
    patients.find((p) => p.id === selectedPatientId) || patients[0];

  return (
    <div className="h-full flex flex-col lg:flex-row bg-[#F6F9FC] text-[#14243B] selection:bg-brand-100 selection:text-primary">
      {/* Animated Startup Splash (initial startup / full reload only, >= 3.5s min) */}
      {showStartupSplash && (
        <StartupSplash
          isReady={!isInitializing}
          onComplete={() => setShowStartupSplash(false)}
        />
      )}

      {/* Laptop Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab === 'recording_detail' ? 'patients' : activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        onOpenHelpTour={() => setShowWelcome(true)}
        deviceState={deviceState}
        transportType={transportType}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto">
        <Header
          deviceState={deviceState}
          transportType={transportType}
          deviceName={deviceInfo.name}
          onOpenDevice={() => setActiveTab('device')}
          onNewRecording={() => setActiveTab('record')}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (q.trim() && activeTab !== 'patients') setActiveTab('patients');
          }}
        />

        {/* View Switcher */}
        <div className="flex-1 flex flex-col">
          {activeTab === 'home' && (
            <HomeView
              patients={patients}
              isLoading={isInitializing}
              deviceState={deviceState}
              transportType={transportType}
              deviceName={deviceInfo.name}
              deviceError={deviceError}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onSelectPatient={(id) => {
                setSelectedPatientId(id);
                setActiveTab('patients');
              }}
              onSelectRecording={handleSelectRecording}
              onAddPatientModal={() => setActiveTab('patients')}
              onOpenHelpTour={() => setShowWelcome(true)}
              onDisconnectDevice={handleDisconnect}
              onRetryConnect={handleConnect}
            />
          )}

          {activeTab === 'patients' && (
            <PatientsView
              patients={patients}
              isLoading={isInitializing}
              externalSearchQuery={searchQuery}
              selectedPatientId={selectedPatientId}
              onSelectPatient={(id) => setSelectedPatientId(id)}
              onSelectRecording={handleSelectRecording}
              onAddPatient={handleAddPatient}
              onEditPatient={handleEditPatient}
              onDeletePatient={handleDeletePatient}
              onNewRecordingForPatient={(id) => {
                setSelectedPatientId(id);
                setActiveTab('record');
              }}
            />
          )}

          {activeTab === 'record' && (
            <RecordView
              patients={patients}
              selectedPatientId={selectedPatientId}
              onSelectPatientId={(id) => setSelectedPatientId(id)}
              deviceState={deviceState}
              transportType={transportType}
              onConnectDevice={() => setActiveTab('device')}
              onSaveRecording={handleSaveRecording}
              onNavigateDetail={(recId) => handleSelectRecording(recId)}
            />
          )}

          {activeTab === 'recording_detail' && activeRecording && activePatient && (
            <RecordingDetailView
              recording={activeRecording}
              patient={activePatient}
              settings={settings}
              onBack={() => setActiveTab('patients')}
              onUpdateRecording={handleUpdateRecording}
            />
          )}

          {activeTab === 'comparison' && (
            <ComparisonView
              patients={patients}
              selectedPatientId={selectedPatientId}
              onSelectPatientId={(id) => setSelectedPatientId(id)}
              onNavigateDetail={handleSelectRecording}
            />
          )}

          {activeTab === 'device' && (
            <DeviceView
              deviceState={deviceState}
              deviceInfo={deviceInfo}
              currentConfig={settings.deviceConfig}
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
              onSwitchTransport={handleSwitchTransport}
              onUpdateConfig={async (cfg) => {
                const updated = {
                  ...settings,
                  deviceConfig: { ...settings.deviceConfig, ...cfg },
                };
                setSettings(updated);
                await saveSettings(updated);
                DeviceManager.getInstance().updateConfig(cfg);
              }}
              errorMessage={deviceError}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={async (newSettings) => {
                setSettings(newSettings);
                await saveSettings(newSettings);
              }}
              onTriggerWelcome={() => setShowWelcome(true)}
              onDataReset={reloadData}
            />
          )}
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav
        activeTab={activeTab === 'recording_detail' ? 'patients' : activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        deviceState={deviceState}
        transportType={transportType}
      />

      {/* First-Time Welcome Tour */}
      {showWelcome && !showStartupSplash && !isInitializing && (
        <WelcomeView onComplete={handleCompleteWelcomeTour} />
      )}

      {/* Vercel Web Analytics */}
      <Analytics />
    </div>
  );
}

export default App;
