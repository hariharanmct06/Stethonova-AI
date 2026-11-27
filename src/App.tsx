import React, { useState, useEffect } from 'react';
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
} from './services/db';
import { DeviceManager } from './services/DeviceManager';
import { Header } from './components/Header';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { BrandLogo } from './components/BrandLogo';
import { WelcomeView } from './views/WelcomeView';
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

        // Show welcome if not dismissed yet
        if (!loadedSettings.welcomeDismissed) {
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

  const handleOpenDemo = async (remember: boolean) => {
    setShowWelcome(false);
    if (remember) {
      const updated = { ...settings, welcomeDismissed: true };
      setSettings(updated);
      await saveSettings(updated);
    }
    const manager = DeviceManager.getInstance();
    manager.switchTransport('demo');
    setTransportType('demo');
    await manager.connect();
    setActiveTab('home');
  };

  const handleConnectDevice = async (remember: boolean) => {
    setShowWelcome(false);
    if (remember) {
      const updated = { ...settings, welcomeDismissed: true };
      setSettings(updated);
      await saveSettings(updated);
    }
    setActiveTab('device');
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

  if (isInitializing) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#F6F9FC] text-navy-primary p-6">
        <BrandLogo
          variant="full"
          surface="white"
          className="rounded-3xl px-6 py-4 border border-border/70 shadow-card animate-pulse mb-4"
          imgClassName="h-24 sm:h-28 w-auto"
        />
        <h2 className="sr-only">STETHONOVA AI</h2>
        <p className="text-xs text-navy-secondary font-medium mt-1">
          Loading clinical database &amp; acoustic pipelines...
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col lg:flex-row bg-[#F6F9FC] text-[#14243B] selection:bg-brand-100 selection:text-primary">
      {/* Laptop Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab === 'recording_detail' ? 'patients' : activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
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
              deviceState={deviceState}
              transportType={transportType}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onSelectPatient={(id) => {
                setSelectedPatientId(id);
                setActiveTab('patients');
              }}
              onSelectRecording={handleSelectRecording}
              onAddPatientModal={() => setActiveTab('patients')}
            />
          )}

          {activeTab === 'patients' && (
            <PatientsView
              patients={patients}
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
              onConnectDevice={handleConnect}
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
      />

      {/* First-Time Welcome Modal */}
      {showWelcome && (
        <WelcomeView
          onOpenDemo={handleOpenDemo}
          onConnectDevice={handleConnectDevice}
        />
      )}
    </div>
  );
}

export default App;
