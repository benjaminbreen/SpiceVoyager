export type PortClassification = 'coreHub' | 'regionalHub' | 'curiosity';

export const PORT_CLASSIFICATION_LABELS: Record<PortClassification, string> = {
  coreHub: 'Core hub',
  regionalHub: 'Regional hub',
  curiosity: 'Curiosity route',
};

export const PORT_CLASSIFICATION: Record<string, PortClassification> = {
  goa: 'coreHub',
  hormuz: 'coreHub',
  malacca: 'coreHub',
  zanzibar: 'coreHub',
  macau: 'coreHub',
  mombasa: 'coreHub',
  calicut: 'coreHub',
  surat: 'coreHub',
  muscat: 'coreHub',
  bantam: 'coreHub',
  lisbon: 'coreHub',
  amsterdam: 'coreHub',
  seville: 'coreHub',
  london: 'coreHub',
  manila: 'coreHub',

  aden: 'regionalHub',
  mocha: 'regionalHub',
  diu: 'regionalHub',
  venice: 'regionalHub',
  elmina: 'regionalHub',
  luanda: 'regionalHub',
  salvador: 'regionalHub',
  havana: 'regionalHub',
  cartagena: 'regionalHub',
  veracruz: 'regionalHub',
  nagasaki: 'regionalHub',
  masulipatnam: 'regionalHub',
  colombo: 'regionalHub',

  jamestown: 'curiosity',
  socotra: 'curiosity',
  cape: 'curiosity',
};

export function getPortClassification(portId: string): PortClassification {
  return PORT_CLASSIFICATION[portId] ?? 'regionalHub';
}

