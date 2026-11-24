import { AuscultationSite, FilterOption, SiteInfo } from '../types/stethonova';

export const HEART_SITES: SiteInfo[] = [
  {
    id: 'aortic',
    name: 'Aortic Area (2nd Right Intercostal)',
    shortName: 'Aortic',
    type: 'heart',
    description: 'Right 2nd intercostal space at sternal border. Best for S2 closure, aortic stenosis, and regurgitation.',
    coordinates: { x: 42, y: 38 },
  },
  {
    id: 'pulmonic',
    name: 'Pulmonic Area (2nd Left Intercostal)',
    shortName: 'Pulmonic',
    type: 'heart',
    description: 'Left 2nd intercostal space at sternal border. Best for P2 component and pulmonary valve dynamics.',
    coordinates: { x: 58, y: 38 },
  },
  {
    id: 'tricuspid',
    name: 'Tricuspid Area (4th Left Sternal)',
    shortName: 'Tricuspid',
    type: 'heart',
    description: 'Left 4th-5th intercostal space at lower sternal border. Best for tricuspid murmurs and ventricular septal defects.',
    coordinates: { x: 52, y: 55 },
  },
  {
    id: 'mitral',
    name: 'Mitral Area (Cardiac Apex)',
    shortName: 'Mitral / Apex',
    type: 'heart',
    description: 'Left 5th intercostal space at midclavicular line. Best for S1, S3/S4 gallops, and mitral regurgitation/stenosis.',
    coordinates: { x: 65, y: 62 },
  },
];

export const LUNG_SITES: SiteInfo[] = [
  {
    id: 'anterior_lung_upper_r',
    name: 'Right Upper Anterior Lung',
    shortName: 'R Upper Ant.',
    type: 'lungs',
    description: 'Right infraclavicular area. Assesses apical ventilation and upper lobe bronchial sounds.',
    coordinates: { x: 34, y: 28 },
  },
  {
    id: 'anterior_lung_upper_l',
    name: 'Left Upper Anterior Lung',
    shortName: 'L Upper Ant.',
    type: 'lungs',
    description: 'Left infraclavicular area. Assesses left upper lobe breath sounds.',
    coordinates: { x: 66, y: 28 },
  },
  {
    id: 'anterior_lung_lower_r',
    name: 'Right Lower Anterior Lung Base',
    shortName: 'R Lower Ant.',
    type: 'lungs',
    description: 'Right anterior 6th intercostal space. Evaluates basal vesicular sounds and fluid levels.',
    coordinates: { x: 30, y: 70 },
  },
  {
    id: 'anterior_lung_lower_l',
    name: 'Left Lower Anterior Lung Base',
    shortName: 'L Lower Ant.',
    type: 'lungs',
    description: 'Left anterior 6th intercostal space. Evaluates left lung base ventilation.',
    coordinates: { x: 70, y: 70 },
  },
  {
    id: 'posterior_lung_upper_r',
    name: 'Right Upper Posterior Lung',
    shortName: 'R Upper Post.',
    type: 'lungs',
    description: 'Right upper back between scapula and spine.',
    coordinates: { x: 36, y: 32 },
  },
  {
    id: 'posterior_lung_upper_l',
    name: 'Left Upper Posterior Lung',
    shortName: 'L Upper Post.',
    type: 'lungs',
    description: 'Left upper back between scapula and spine.',
    coordinates: { x: 64, y: 32 },
  },
  {
    id: 'posterior_lung_lower_r',
    name: 'Right Lower Posterior Lung Base',
    shortName: 'R Lower Post.',
    type: 'lungs',
    description: 'Right posterior base below 8th rib. Detects dependent crackles and hypoventilation.',
    coordinates: { x: 34, y: 75 },
  },
  {
    id: 'posterior_lung_lower_l',
    name: 'Left Lower Posterior Lung Base',
    shortName: 'L Lower Post.',
    type: 'lungs',
    description: 'Left posterior base below 8th rib. Detects dependent crackles.',
    coordinates: { x: 66, y: 75 },
  },
];

export const LISTENING_FILTERS: Record<string, FilterOption> = {
  bell: {
    id: 'bell',
    name: 'Bell (Low Frequency)',
    band: '20 – 200 Hz',
    description: 'Emphasizes low-pitch cardiac components like S3 and S4 gallops, mitral stenosis rumbles, and venous hums.',
    recommendedFor: 'S3/S4 gallops, low-frequency cardiac murmurs',
  },
  diaphragm: {
    id: 'diaphragm',
    name: 'Diaphragm (High Frequency)',
    band: '100 – 500 Hz',
    description: 'Optimized for high-frequency sounds including S1 and S2 heart valve closures, ejection clicks, and regurgitant murmurs.',
    recommendedFor: 'S1/S2 heart sounds, clicks, systolic murmurs',
  },
  pulmonary: {
    id: 'pulmonary',
    name: 'Pulmonary / Lung',
    band: '100 – 1000 Hz',
    description: 'Tailored for respiratory auscultation: normal vesicular breathing, bronchial sounds, high-pitch wheezes, and fine crackles.',
    recommendedFor: 'Vesicular breathing, wheezing, rhonchi, crackles',
  },
  extended: {
    id: 'extended',
    name: 'Extended Wideband',
    band: '20 – 1000 Hz',
    description: 'Full unattenuated acoustic spectrum for comprehensive digital stethoscope listening and acoustic analysis.',
    recommendedFor: 'General listening and comprehensive waveform review',
  },
};
