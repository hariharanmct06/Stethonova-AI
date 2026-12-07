import React, { useEffect, useState } from 'react';
import { Patient } from '../types/stethonova';
import {
  Search,
  Plus,
  Calendar,
  Heart,
  Wind,
  ChevronRight,
  Edit2,
  Trash2,
  PlayCircle,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { MandatoryCredit } from '../components/MandatoryCredit';
import { Modal } from '../components/Modal';

interface PatientsViewProps {
  patients: Patient[];
  isLoading?: boolean;
  externalSearchQuery?: string;
  selectedPatientId?: string;
  onSelectPatient: (patientId: string) => void;
  onSelectRecording: (recordingId: string) => void;
  onAddPatient: (patient: Omit<Patient, 'id' | 'createdAt' | 'updatedAt' | 'encounters'>) => void;
  onEditPatient: (patient: Patient) => void;
  onDeletePatient: (patientId: string) => void;
  onNewRecordingForPatient: (patientId: string) => void;
  onRequireAuthForAction?: () => boolean;
}

export const PatientsView: React.FC<PatientsViewProps> = ({
  patients,
  isLoading = false,
  externalSearchQuery = '',
  selectedPatientId,
  onSelectPatient,
  onSelectRecording,
  onAddPatient,
  onEditPatient,
  onDeletePatient,
  onNewRecordingForPatient,
  onRequireAuthForAction,
}) => {
  const [searchFilter, setSearchFilter] = useState<string>(externalSearchQuery);
  const [selectedSexFilter, setSelectedSexFilter] = useState<string>('all');
  const [isAddingPatient, setIsAddingPatient] = useState<boolean>(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);

  useEffect(() => {
    setSearchFilter(externalSearchQuery);
  }, [externalSearchQuery]);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    displayId: '',
    age: 35,
    sex: 'Male' as 'Male' | 'Female' | 'Other',
    location: '',
    medicalHistory: '',
    allergies: '',
    clinicianNotes: '',
    isFictionalDemo: false,
  });

  const activePatient =
    patients.find((p) => p.id === selectedPatientId) || patients[0];

  const filteredPatients = patients.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.displayId.toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.location.toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.medicalHistory.some((m) => m.toLowerCase().includes(searchFilter.toLowerCase()));

    const matchesSex = selectedSexFilter === 'all' || p.sex === selectedSexFilter;
    return matchesSearch && matchesSex;
  });

  const openAddModal = () => {
    if (onRequireAuthForAction?.()) return;
    const nextNum = String(patients.length + 1).padStart(3, '0');
    setFormData({
      name: '',
      displayId: `STN-PAT-${nextNum}`,
      age: 38,
      sex: 'Male',
      location: 'Chennai',
      medicalHistory: 'Hypertension',
      allergies: 'None documented',
      clinicianNotes: 'Routine clinical auscultation encounter.',
      isFictionalDemo: false,
    });
    setEditingPatient(null);
    setIsAddingPatient(true);
  };

  const openEditModal = (p: Patient) => {
    if (onRequireAuthForAction?.()) return;
    setEditingPatient(p);
    setFormData({
      name: p.name,
      displayId: p.displayId,
      age: p.age,
      sex: p.sex,
      location: p.location,
      medicalHistory: p.medicalHistory.join(', '),
      allergies: p.allergies.join(', '),
      clinicianNotes: p.clinicianNotes,
      isFictionalDemo: p.isFictionalDemo,
    });
    setIsAddingPatient(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const historyArray = formData.medicalHistory
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const allergiesArray = formData.allergies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingPatient) {
      onEditPatient({
        ...editingPatient,
        name: formData.name,
        displayId: formData.displayId,
        age: Number(formData.age),
        sex: formData.sex,
        location: formData.location,
        medicalHistory: historyArray,
        allergies: allergiesArray,
        clinicianNotes: formData.clinicianNotes,
      });
    } else {
      onAddPatient({
        name: formData.name,
        displayId: formData.displayId,
        age: Number(formData.age),
        sex: formData.sex,
        location: formData.location,
        medicalHistory: historyArray,
        allergies: allergiesArray,
        clinicianNotes: formData.clinicianNotes,
        isFictionalDemo: false,
      });
    }
    setIsAddingPatient(false);
  };

  return (
    <div className="flex-1 flex flex-col min-h-full">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Header Title & Add Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-primary tracking-tight">
              Patient Profiles &amp; Auscultations
            </h1>
            <p className="text-xs sm:text-sm text-navy-secondary mt-1">
              Review longitudinal cardiac and pulmonary encounter history.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center justify-center gap-2 self-start sm:self-auto touch-target"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add Patient</span>
          </button>
        </div>

        {/* Master-Detail Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Patient List (5 cols on laptop) */}
          <section
            aria-label="Patient Directory"
            className="lg:col-span-5 bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-card flex flex-col"
          >
            {/* Search and Filter Row */}
            <div className="space-y-3 mb-4">
              <div className="relative">
                <Search className="w-4 h-4 text-navy-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  placeholder="Search patient name, ID, history..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  aria-label="Filter patient directory"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 bg-background border border-border rounded-xl text-xs text-navy-primary placeholder:text-navy-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                />
              </div>

              <div className="flex items-center flex-wrap gap-1.5 text-xs" role="group" aria-label="Filter by sex">
                <span className="text-navy-secondary text-xs font-semibold mr-1">Sex:</span>
                {['all', 'Male', 'Female'].map((sex) => (
                  <button
                    key={sex}
                    type="button"
                    onClick={() => setSelectedSexFilter(sex)}
                    aria-pressed={selectedSexFilter === sex}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                      selectedSexFilter === sex
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-background hover:bg-slate-100 text-navy-secondary border border-border/70'
                    }`}
                  >
                    {sex}
                  </button>
                ))}
              </div>
            </div>

            {/* List of Patients */}
            <div className="space-y-2.5 overflow-y-auto max-h-[320px] lg:max-h-[640px] pr-1">
              {isLoading ? (
                <div className="p-8 text-center text-xs text-navy-secondary">
                  Loading patient directory…
                </div>
              ) : filteredPatients.length === 0 ? (
                <div className="p-6 text-center space-y-2.5 bg-background rounded-xl border border-dashed border-border">
                  <p className="text-xs font-semibold text-navy-secondary">
                    {patients.length === 0
                      ? 'No patients saved yet. Create a patient profile to start tracking recordings.'
                      : 'No patients match your current search or sex filter.'}
                  </p>
                  {patients.length === 0 && (
                    <button
                      type="button"
                      onClick={openAddModal}
                      className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold touch-target inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Patient</span>
                    </button>
                  )}
                </div>
              ) : (
                filteredPatients.map((patient) => {
                  const isSelected = activePatient?.id === patient.id;
                  const totalRecs = patient.encounters.reduce(
                    (acc, enc) => acc + enc.recordings.length,
                    0
                  );

                  return (
                    <button
                      key={patient.id}
                      type="button"
                      onClick={() => onSelectPatient(patient.id)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`w-full p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 group touch-target ${
                        isSelected
                          ? 'border-primary bg-primary-soft/60 shadow-subtle'
                          : 'border-border hover:border-border-strong hover:bg-slate-50/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs sm:text-sm text-navy-primary group-hover:text-primary transition-colors truncate">
                            {patient.name}
                          </span>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-navy-secondary shrink-0">
                            {patient.displayId}
                          </span>
                        </div>
                        <p className="text-xs text-navy-secondary truncate mt-1">
                          {patient.age} yrs • {patient.sex} • {patient.location}
                        </p>
                        {patient.isFictionalDemo && (
                          <span className="inline-block mt-1.5 text-[10px] font-semibold text-amber-900 bg-accent-orange-soft border border-accent-orange/30 px-2 py-0.5 rounded-md">
                            Demo patient – fictional
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col items-end shrink-0 gap-1">
                        <span className="text-[11px] font-medium text-navy-muted tabular-nums">
                          {totalRecs} {totalRecs === 1 ? 'recording' : 'recordings'}
                        </span>
                        <ChevronRight className={`w-4 h-4 transition-transform ${isSelected ? 'text-primary translate-x-0.5' : 'text-navy-muted'}`} />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Right Column: Selected Patient Detail & Visit Timeline (7 cols on laptop) */}
          {isLoading ? (
            <div className="lg:col-span-7 bg-surface rounded-2xl border border-border p-12 text-center text-xs text-navy-secondary shadow-card">
              Loading patient clinical history…
            </div>
          ) : activePatient ? (
            <div className="lg:col-span-7 space-y-6">
              {/* Patient Profile Card */}
              <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-border/80">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-lg sm:text-xl font-extrabold text-navy-primary">
                        {activePatient.name}
                      </h2>
                      <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-brand-100 text-brand-700">
                        {activePatient.displayId}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-navy-secondary mt-1.5">
                      <span>{activePatient.age} years old</span>
                      <span aria-hidden="true">•</span>
                      <span>{activePatient.sex}</span>
                      <span aria-hidden="true">•</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-navy-muted shrink-0" />
                        {activePatient.location}
                      </span>
                    </div>

                    {activePatient.isFictionalDemo && (
                      <div className="mt-3 text-xs font-semibold text-amber-900 bg-accent-orange-soft border border-accent-orange/35 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-accent-orange shrink-0" />
                        <span>Demo patient – fictional profile for evaluation</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(activePatient)}
                      className="p-2.5 rounded-xl border border-border hover:bg-slate-50 text-navy-secondary hover:text-navy-primary touch-target flex items-center justify-center transition-colors"
                      title="Edit Patient Details"
                      aria-label={`Edit ${activePatient.name}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (onRequireAuthForAction?.()) return;
                        setPatientToDelete(activePatient);
                      }}
                      className="p-2.5 rounded-xl border border-red-200 bg-red-50/50 hover:bg-red-50 text-red-600 touch-target flex items-center justify-center transition-colors"
                      title="Delete Patient Record"
                      aria-label={`Delete ${activePatient.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onNewRecordingForPatient(activePatient.id)}
                      className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center gap-1.5 touch-target"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>Record Visit</span>
                    </button>
                  </div>
                </div>

                {/* Patient Clinical Background Chips */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 text-xs">
                  <div className="bg-background p-3.5 rounded-xl border border-border/80">
                    <span className="font-bold text-navy-primary block mb-2">
                      Documented Medical History
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activePatient.medicalHistory.length > 0 ? (
                        activePatient.medicalHistory.map((h, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-0.5 rounded-md bg-white border border-border text-[11px] font-medium text-navy-secondary"
                          >
                            {h}
                          </span>
                        ))
                      ) : (
                        <span className="text-navy-muted">None documented</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-background p-3.5 rounded-xl border border-border/80">
                    <span className="font-bold text-navy-primary block mb-2">
                      Documented Allergies
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activePatient.allergies.length > 0 ? (
                        activePatient.allergies.map((a, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-0.5 rounded-md bg-white border border-border text-[11px] font-medium text-red-700"
                          >
                            {a}
                          </span>
                        ))
                      ) : (
                        <span className="text-navy-muted">None documented</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Clinician Notes */}
                <div className="mt-3 bg-background p-3.5 rounded-xl border border-border/80 text-xs">
                  <span className="font-bold text-navy-primary block mb-1">Clinician Notes</span>
                  <p className="text-navy-secondary leading-relaxed">
                    {activePatient.clinicianNotes || 'No notes on file.'}
                  </p>
                </div>
              </div>

              {/* Longitudinal Visit Timeline */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm sm:text-base font-bold text-navy-primary flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <span>Auscultation Visit Encounters ({activePatient.encounters.length})</span>
                  </h3>
                </div>

                {activePatient.encounters.length === 0 ? (
                  <div className="bg-surface rounded-2xl border border-border p-8 text-center text-xs text-navy-muted shadow-card">
                    No auscultation recordings logged yet for this patient. Click "Record Visit" above to capture cardiac or pulmonary audio.
                  </div>
                ) : (
                  activePatient.encounters.map((encounter) => {
                    const dateFormatted = new Date(encounter.date).toLocaleDateString('en-US', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    });

                    return (
                      <div
                        key={encounter.id}
                        className="bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-card space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-3 border-b border-border/80">
                          <div>
                            <span className="text-xs font-bold text-primary block">
                              {dateFormatted}
                            </span>
                            <h4 className="text-sm font-bold text-navy-primary mt-0.5">
                              {encounter.title}
                            </h4>
                            <p className="text-xs text-navy-secondary mt-1 italic">
                              "{encounter.clinicianNotes}"
                            </p>
                          </div>
                          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-accent-green self-start uppercase tracking-wide shrink-0">
                            {encounter.status}
                          </span>
                        </div>

                        {/* Encounter Recordings Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {encounter.recordings.map((rec) => {
                            const isHeart = rec.examType === 'heart';

                            return (
                              <button
                                key={rec.id}
                                type="button"
                                onClick={() => onSelectRecording(rec.id)}
                                className="p-3.5 rounded-xl border border-border hover:border-primary/60 hover:bg-slate-50/80 transition-all text-left flex items-start justify-between gap-2 group touch-target"
                              >
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <div
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                                      isHeart ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-primary'
                                    }`}
                                  >
                                    {isHeart ? (
                                      <Heart className="w-4 h-4 fill-current" />
                                    ) : (
                                      <Wind className="w-4 h-4" />
                                    )}
                                  </div>

                                  <div className="min-w-0 text-xs">
                                    <span className="font-bold text-navy-primary group-hover:text-primary transition-colors block truncate">
                                      {rec.siteLabel}
                                    </span>
                                    <span className="text-[11px] text-navy-secondary block mt-0.5 tabular-nums">
                                      {rec.durationSeconds}s • {rec.sampleRate} Hz
                                    </span>

                                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                      {rec.estimatedHeartRate && (
                                        <span className="inline-block text-[10px] font-mono font-bold text-navy-primary bg-slate-100 px-2 py-0.5 rounded tabular-nums">
                                          {rec.estimatedHeartRate} BPM
                                        </span>
                                      )}

                                      {rec.analysis && (
                                        <span
                                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded ${
                                            rec.analysis.status === 'sample_demo'
                                              ? 'bg-accent-orange-soft text-amber-900 border border-accent-orange/30'
                                              : 'bg-brand-50 text-brand-700 border border-brand-200'
                                          }`}
                                        >
                                          {rec.analysis.status === 'sample_demo'
                                            ? 'Sample AI Result'
                                            : 'Analysis Available'}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <PlayCircle className="w-4 h-4 text-primary group-hover:scale-105 shrink-0 transition-transform mt-1" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="lg:col-span-7 bg-surface rounded-2xl border border-border p-12 text-center text-xs text-navy-muted shadow-card">
              Select a patient from the directory to review clinical history.
            </div>
          )}
        </div>

        {/* Add/Edit Patient Modal Dialog */}
        <Modal
          isOpen={isAddingPatient}
          onClose={() => setIsAddingPatient(false)}
          title={editingPatient ? 'Edit Patient Profile' : 'Add New Patient'}
          subtitle="Enter demographic and clinical background details for this encounter."
          maxWidth="lg"
        >
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="space-y-3">
              <div>
                <label htmlFor="patient-name" className="clinical-label">Full Name</label>
                <input
                  id="patient-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Anandha Kumar"
                  className="clinical-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="patient-display-id" className="clinical-label">Patient ID</label>
                  <input
                    id="patient-display-id"
                    type="text"
                    required
                    value={formData.displayId}
                    onChange={(e) => setFormData({ ...formData, displayId: e.target.value })}
                    placeholder="e.g. STN-PAT-006"
                    className="clinical-input font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="patient-age" className="clinical-label">Age (Years)</label>
                  <input
                    id="patient-age"
                    type="number"
                    required
                    min="1"
                    max="120"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: Number(e.target.value) })}
                    className="clinical-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="patient-sex" className="clinical-label">Sex</label>
                  <select
                    id="patient-sex"
                    value={formData.sex}
                    onChange={(e) =>
                      setFormData({ ...formData, sex: e.target.value as 'Male' | 'Female' | 'Other' })
                    }
                    className="clinical-input"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="patient-location" className="clinical-label">Location</label>
                  <input
                    id="patient-location"
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g. Coimbatore"
                    className="clinical-input"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-border/70">
              <div>
                <label htmlFor="patient-history" className="clinical-label">
                  Medical History (comma separated)
                </label>
                <input
                  id="patient-history"
                  type="text"
                  value={formData.medicalHistory}
                  onChange={(e) => setFormData({ ...formData, medicalHistory: e.target.value })}
                  placeholder="e.g. Hypertension, Mild asthma"
                  className="clinical-input"
                />
              </div>

              <div>
                <label htmlFor="patient-allergies" className="clinical-label">
                  Allergies (comma separated)
                </label>
                <input
                  id="patient-allergies"
                  type="text"
                  value={formData.allergies}
                  onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                  placeholder="e.g. None documented or Penicillin"
                  className="clinical-input"
                />
              </div>

              <div>
                <label htmlFor="patient-notes" className="clinical-label">Clinician Notes</label>
                <textarea
                  id="patient-notes"
                  rows={2}
                  value={formData.clinicianNotes}
                  onChange={(e) => setFormData({ ...formData, clinicianNotes: e.target.value })}
                  placeholder="Enter examination notes or clinical follow-up summary..."
                  className="clinical-input min-h-[76px]"
                />
              </div>
            </div>

            <div className="pt-3 flex items-center justify-end gap-3 border-t border-border/70">
              <button
                type="button"
                onClick={() => setIsAddingPatient(false)}
                className="px-4 py-2.5 rounded-xl border border-border text-navy-secondary hover:bg-slate-50 text-xs font-semibold touch-target"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm touch-target"
              >
                {editingPatient ? 'Save Changes' : 'Create Patient'}
              </button>
            </div>
          </form>
        </Modal>

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={Boolean(patientToDelete)}
          onClose={() => setPatientToDelete(null)}
          title="Delete Patient Record?"
          maxWidth="sm"
        >
          {patientToDelete && (
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
                <Trash2 className="w-6 h-6" />
              </div>
              <p className="text-xs text-navy-secondary leading-relaxed">
                Are you sure you want to delete <strong>{patientToDelete.name}</strong> ({patientToDelete.displayId}) and all associated auscultation recordings?
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPatientToDelete(null)}
                  className="px-4 py-2.5 rounded-xl border border-border text-navy-secondary hover:bg-slate-50 text-xs font-semibold touch-target"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeletePatient(patientToDelete.id);
                    setPatientToDelete(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm touch-target"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          )}
        </Modal>
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
