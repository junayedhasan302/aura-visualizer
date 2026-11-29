export type CosmicScaleId =
  | 'earth'
  | 'solar-system'
  | 'nearby-stars'
  | 'milky-way'
  | 'local-group'
  | 'galaxy-clusters'
  | 'cosmic-web'
  | 'observable-universe'
  | 'multiverse';

export type RepresentationType =
  | 'OBSERVATIONAL DATA'
  | 'SCIENTIFIC MODEL'
  | 'ARTISTIC / SPECULATIVE';

export type CosmicCategory =
  | 'Star'
  | 'Exoplanet System'
  | 'Nebula'
  | 'Black Hole'
  | 'Pulsar'
  | 'Galaxy'
  | 'Galaxy Cluster'
  | 'Supercluster'
  | 'Spacecraft'
  | 'Theoretical Concept';

export interface CosmicObjectEntry {
  id: string;
  name: string;
  catalogId: string;
  category: CosmicCategory;
  scaleLevel: CosmicScaleId;
  representation: RepresentationType;
  distance: string;
  uncertainty: string;
  coordinates: string;
  spectralOrType: string;
  massOrSize: string;
  temperature: string;
  description: string;
  provenance: string;
  position: [number, number, number];
  color: string;
  radius: number;
}

export interface CosmicScaleInfo {
  id: CosmicScaleId;
  level: number;
  name: string;
  shortName: string;
  spanLabel: string;
  isSpeculative?: boolean;
}

export const COSMIC_SCALES: CosmicScaleInfo[] = [
  { id: 'earth', level: 1, name: 'Earth & Moon', shortName: 'Earth', spanLabel: '~384,400 km' },
  { id: 'solar-system', level: 2, name: 'Solar System', shortName: 'Solar System', spanLabel: '~100 AU' },
  { id: 'nearby-stars', level: 3, name: 'Nearby Stars & Exoplanets', shortName: 'Nearby Stars', spanLabel: '~50 ly' },
  { id: 'milky-way', level: 4, name: 'Milky Way Galaxy', shortName: 'Milky Way', spanLabel: '~105,700 ly' },
  { id: 'local-group', level: 5, name: 'Local Group', shortName: 'Local Group', spanLabel: '~10 Mly' },
  { id: 'galaxy-clusters', level: 6, name: 'Galaxy Clusters', shortName: 'Clusters', spanLabel: '~300 Mly' },
  { id: 'cosmic-web', level: 7, name: 'Cosmic Web', shortName: 'Cosmic Web', spanLabel: '~2 Gly' },
  { id: 'observable-universe', level: 8, name: 'Observable Universe', shortName: 'Observable', spanLabel: '~93 Gly (Diameter)' },
  { id: 'multiverse', level: 9, name: 'Theoretical Multiverse', shortName: 'Multiverse', spanLabel: 'Speculative', isSpeculative: true },
];

export const DATA_SOURCE_REGISTRY = [
  { provider: 'NASA / JPL HORIZONS', dataset: 'Solar System Ephemerides & Planetary Data', license: 'Public Domain (U.S. Gov)' },
  { provider: 'ESA Gaia Archive', dataset: 'Gaia DR3 Stellar Positions & Parallaxes', license: 'CC BY-SA 3.0 IGO' },
  { provider: 'NASA Exoplanet Archive', dataset: 'Confirmed Exoplanets & Host Stars', license: 'Public Domain' },
  { provider: 'SIMBAD / CDS Strasbourg', dataset: 'Deep-Sky & Extragalactic Identifiers', license: 'Open Academic' },
  { provider: 'Event Horizon Telescope', dataset: 'Sgr A* & M87* Horizon-Scale Models', license: 'CC BY 4.0' },
  { provider: 'Planck Collaboration / ESA', dataset: 'Cosmological Baseline (ΛCDM) & CMB', license: 'Open Scientific Data' },
];

export const COSMIC_CATALOG: CosmicObjectEntry[] = [
  // Nearby Stars & Exoplanet Systems
  {
    id: 'proxima-centauri',
    name: 'Proxima Centauri',
    catalogId: 'Gaia DR3 5853498713190525696',
    category: 'Exoplanet System',
    scaleLevel: 'nearby-stars',
    representation: 'OBSERVATIONAL DATA',
    distance: '4.2465 ly',
    uncertainty: '±0.0003 ly',
    coordinates: 'RA 14h 29m 42.9s · Dec -62° 40′ 46″ (ICRS)',
    spectralOrType: 'M5.5Ve Red Dwarf · Hosts Proxima b (confirmed)',
    massOrSize: '0.122 M☉ · 0.154 R☉',
    temperature: '3,042 K',
    description: 'Nearest known star to the Sun; hosts terrestrial-mass exoplanet Proxima Centauri b in its habitable zone.',
    provenance: 'ESA Gaia DR3 & NASA Exoplanet Archive (2024)',
    position: [-14, 4, 12],
    color: '#ff6b4a',
    radius: 1.4,
  },
  {
    id: 'alpha-centauri',
    name: 'Alpha Centauri AB',
    catalogId: 'HIP 71683 / HD 128620',
    category: 'Star',
    scaleLevel: 'nearby-stars',
    representation: 'OBSERVATIONAL DATA',
    distance: '4.37 ly',
    uncertainty: '±0.02 ly',
    coordinates: 'RA 14h 39m 36.5s · Dec -60° 50′ 02″',
    spectralOrType: 'G2V + K1V Binary System',
    massOrSize: '1.10 M☉ + 0.91 M☉',
    temperature: '5,790 K / 5,260 K',
    description: 'Closest sun-like binary star system to Earth.',
    provenance: 'ESA Gaia DR3 / Hipparcos',
    position: [-18, 2, 16],
    color: '#fde68a',
    radius: 2.1,
  },
  {
    id: 'sirius',
    name: 'Sirius A & B',
    catalogId: 'HD 48915 / HIP 32349',
    category: 'Star',
    scaleLevel: 'nearby-stars',
    representation: 'OBSERVATIONAL DATA',
    distance: '8.60 ly',
    uncertainty: '±0.04 ly',
    coordinates: 'RA 06h 45m 08.9s · Dec -16° 42′ 58″',
    spectralOrType: 'A1V Main Sequence + DA2 White Dwarf',
    massOrSize: '2.06 M☉ · 1.71 R☉',
    temperature: '9,940 K',
    description: 'Brightest star in Earth’s night sky; binary pair with a dense white dwarf companion.',
    provenance: 'SIMBAD / ESA Hipparcos',
    position: [22, -6, 18],
    color: '#bae6fd',
    radius: 2.5,
  },
  {
    id: 'trappist-1',
    name: 'TRAPPIST-1',
    catalogId: '2MASS J23062928-0502285',
    category: 'Exoplanet System',
    scaleLevel: 'nearby-stars',
    representation: 'OBSERVATIONAL DATA',
    distance: '40.66 ly',
    uncertainty: '±0.04 ly',
    coordinates: 'RA 23h 06m 29.3s · Dec -05° 02′ 29″',
    spectralOrType: 'M8V Ultra-cool Dwarf · 7 Confirmed Earth-sized Planets',
    massOrSize: '0.089 M☉ · 0.119 R☉',
    temperature: '2,566 K',
    description: 'Compact planetary system with seven confirmed temperate terrestrial exoplanets (b–h).',
    provenance: 'NASA Exoplanet Archive / JWST',
    position: [34, 10, -26],
    color: '#ef4444',
    radius: 1.3,
  },
  {
    id: 'vega',
    name: 'Vega',
    catalogId: 'HD 172167 / α Lyrae',
    category: 'Star',
    scaleLevel: 'nearby-stars',
    representation: 'OBSERVATIONAL DATA',
    distance: '25.04 ly',
    uncertainty: '±0.07 ly',
    coordinates: 'RA 18h 36m 56.3s · Dec +38° 47′ 01″',
    spectralOrType: 'A0Va Blue-White Main Sequence',
    massOrSize: '2.135 M☉ · 2.36 R☉',
    temperature: '9,602 K',
    description: 'Rapidly rotating photometric reference star surrounded by a dusty debris disk.',
    provenance: 'ESA Gaia DR3 / SIMBAD',
    position: [-28, 18, -22],
    color: '#e0f2fe',
    radius: 2.3,
  },
  {
    id: 'betelgeuse',
    name: 'Betelgeuse',
    catalogId: 'HD 39801 / α Orionis',
    category: 'Star',
    scaleLevel: 'nearby-stars',
    representation: 'OBSERVATIONAL DATA',
    distance: '~548 ly',
    uncertainty: '+90 / -49 ly',
    coordinates: 'RA 05h 55m 10.3s · Dec +07° 24′ 25″',
    spectralOrType: 'M1-2 Ia-ab Red Supergiant',
    massOrSize: '~16.5–19 M☉ · ~764 R☉',
    temperature: '~3,600 K',
    description: 'Evolved red supergiant in Orion expected to undergo core-collapse supernova within ~100,000 years.',
    provenance: 'Joyce et al. (2020) / SIMBAD',
    position: [48, 14, 36],
    color: '#f97316',
    radius: 4.2,
  },
  {
    id: 'polaris',
    name: 'Polaris',
    catalogId: 'HD 8890 / α Ursae Minoris',
    category: 'Star',
    scaleLevel: 'nearby-stars',
    representation: 'OBSERVATIONAL DATA',
    distance: '~447 ly',
    uncertainty: '±10 ly',
    coordinates: 'RA 02h 31m 49.1s · Dec +89° 15′ 51″',
    spectralOrType: 'F7Ib Cepheid Variable Supergiant (Triple)',
    massOrSize: '5.4 M☉ · 37.5 R☉',
    temperature: '6,015 K',
    description: 'Earth’s northern pole star and closest Cepheid variable.',
    provenance: 'ESA Gaia DR3 / SIMBAD',
    position: [0, 44, -24],
    color: '#fef08a',
    radius: 2.9,
  },

  // Nebulae & Remnants
  {
    id: 'orion-nebula',
    name: 'Orion Nebula',
    catalogId: 'M42 / NGC 1976',
    category: 'Nebula',
    scaleLevel: 'nearby-stars',
    representation: 'OBSERVATIONAL DATA',
    distance: '1,344 ly',
    uncertainty: '±20 ly',
    coordinates: 'RA 05h 35m 17.3s · Dec -05° 23′ 28″',
    spectralOrType: 'Diffuse H II Star-Forming Region',
    massOrSize: '~24 ly across · ~2,000 M☉',
    temperature: '~10,000 K (ionized core)',
    description: 'Nearest massive star-forming nebula visible to the naked eye.',
    provenance: 'Hubble / JWST / SIMBAD',
    position: [38, -16, 42],
    color: '#ec4899',
    radius: 4.8,
  },
  {
    id: 'crab-nebula',
    name: 'Crab Nebula & Pulsar',
    catalogId: 'M1 / NGC 1952 / PSR B0531+21',
    category: 'Pulsar',
    scaleLevel: 'milky-way',
    representation: 'OBSERVATIONAL DATA',
    distance: '~6,500 ly',
    uncertainty: '±1,600 ly',
    coordinates: 'RA 05h 34m 31.9s · Dec +22° 00′ 52″',
    spectralOrType: 'Supernova Remnant (SN 1054) + 30.2 Hz Pulsar',
    massOrSize: '~11 ly diameter · Pulsar ~1.4 M☉',
    temperature: '>10⁶ K (Pulsar surface)',
    description: 'Expanding remnant of the 1054 AD supernova powered by a rapidly spinning neutron star (33 ms period).',
    provenance: 'Chandra / Hubble / ATNF Pulsar Catalog',
    position: [-32, 8, 28],
    color: '#38bdf8',
    radius: 3.0,
  },

  // Milky Way & Black Holes
  {
    id: 'sgr-a',
    name: 'Sagittarius A*',
    catalogId: 'Sgr A* (EHT)',
    category: 'Black Hole',
    scaleLevel: 'milky-way',
    representation: 'SCIENTIFIC MODEL',
    distance: '26,670 ly',
    uncertainty: '±115 ly',
    coordinates: 'RA 17h 45m 40.0s · Dec -29° 00′ 28″',
    spectralOrType: 'Supermassive Black Hole (Galactic Center)',
    massOrSize: '4.154 × 10⁶ M☉ · Rs ≈ 12 million km',
    temperature: '~10¹⁰ K (accretion plasma model)',
    description: 'Supermassive black hole at the dynamical center of the Milky Way. Visualized with relativistic Doppler beaming & photon ring.',
    provenance: 'Event Horizon Telescope Collaboration (2022) & GRAVITY/VLT',
    position: [0, 0, 0],
    color: '#f97316',
    radius: 4.5,
  },
  {
    id: 'cygnus-x1',
    name: 'Cygnus X-1',
    catalogId: 'HDE 226868 / Cyg X-1',
    category: 'Black Hole',
    scaleLevel: 'milky-way',
    representation: 'SCIENTIFIC MODEL',
    distance: '~7,200 ly',
    uncertainty: '+600 / -500 ly',
    coordinates: 'RA 19h 58m 21.7s · Dec +35° 12′ 06″',
    spectralOrType: 'Stellar-Mass Accreting Black Hole Binary',
    massOrSize: '21.2 M☉ (±2.2 M☉)',
    temperature: '>10⁷ K (X-ray accretion disk)',
    description: 'High-mass X-ray binary accreting stellar wind from blue supergiant HDE 226868.',
    provenance: 'Miller-Jones et al. (2021) / Chandra',
    position: [26, 12, -18],
    color: '#60a5fa',
    radius: 2.2,
  },

  // Local Group
  {
    id: 'andromeda',
    name: 'Andromeda Galaxy',
    catalogId: 'M31 / NGC 224',
    category: 'Galaxy',
    scaleLevel: 'local-group',
    representation: 'OBSERVATIONAL DATA',
    distance: '2.537 Mly',
    uncertainty: '±0.07 Mly',
    coordinates: 'RA 00h 42m 44.3s · Dec +41° 16′ 09″',
    spectralOrType: 'SA(s)b Barred Spiral Galaxy',
    massOrSize: '~1.5 × 10¹² M☉ · ~152,000 ly',
    temperature: 'Integrated stellar + dust spectrum',
    description: 'Largest spiral galaxy in the Local Group; projected to interact with the Milky Way in ~4.5 billion years.',
    provenance: 'NASA/IPAC Extragalactic Database (NED) / Hubble',
    position: [36, 14, -28],
    color: '#a855f7',
    radius: 7.5,
  },
  {
    id: 'triangulum',
    name: 'Triangulum Galaxy',
    catalogId: 'M33 / NGC 598',
    category: 'Galaxy',
    scaleLevel: 'local-group',
    representation: 'OBSERVATIONAL DATA',
    distance: '2.73 Mly',
    uncertainty: '±0.10 Mly',
    coordinates: 'RA 01h 33m 50.9s · Dec +30° 39′ 36″',
    spectralOrType: 'SA(s)cd Spiral Galaxy',
    massOrSize: '~5 × 10¹⁰ M☉ · ~61,100 ly',
    temperature: 'Active H II star formation',
    description: 'Third-largest member of the Local Group.',
    provenance: 'NED / SIMBAD',
    position: [48, 8, -12],
    color: '#38bdf8',
    radius: 4.5,
  },
  {
    id: 'lmc',
    name: 'Large Magellanic Cloud',
    catalogId: 'LMC / PGC 17223',
    category: 'Galaxy',
    scaleLevel: 'local-group',
    representation: 'OBSERVATIONAL DATA',
    distance: '163,000 ly',
    uncertainty: '±4,000 ly',
    coordinates: 'RA 05h 23m 34.5s · Dec -69° 45′ 22″',
    spectralOrType: 'SB(s)m Irregular Satellite Galaxy',
    massOrSize: '~1.38 × 10¹¹ M☉ · ~32,200 ly',
    temperature: 'Hosts Tarantula Nebula',
    description: 'Brightest satellite galaxy orbiting the Milky Way.',
    provenance: 'Pietrzyński et al. (2019) / NED',
    position: [-14, -10, 14],
    color: '#f472b6',
    radius: 3.2,
  },

  // Clusters, Superclusters & Extragalactic Black Holes
  {
    id: 'virgo-cluster',
    name: 'Virgo Cluster (M87*)',
    catalogId: 'Abell S0740 / M87',
    category: 'Galaxy Cluster',
    scaleLevel: 'galaxy-clusters',
    representation: 'OBSERVATIONAL DATA',
    distance: '53.5 Mly (z ≈ 0.0038)',
    uncertainty: '±1.2 Mly',
    coordinates: 'RA 12h 30m 49.4s · Dec +12° 23′ 28″',
    spectralOrType: 'Rich Galaxy Cluster (~1,300–2,000 galaxies) · M87* SMBH',
    massOrSize: '~1.2 × 10¹⁵ M☉ · M87* = 6.5 × 10⁹ M☉',
    temperature: '~10⁷–10⁸ K (X-ray intracluster gas)',
    description: 'Nearest massive galaxy cluster; its central giant elliptical M87 hosts the first black hole directly imaged by EHT.',
    provenance: 'EHT Collaboration / NASA NED',
    position: [28, 10, -22],
    color: '#f59e0b',
    radius: 6.5,
  },
  {
    id: 'laniakea',
    name: 'Laniakea Supercluster',
    catalogId: 'Laniakea Basin (Tully et al. 2014)',
    category: 'Supercluster',
    scaleLevel: 'cosmic-web',
    representation: 'SCIENTIFIC MODEL',
    distance: 'Home Basin (~520 Mly span)',
    uncertainty: 'Boundary depends on velocity-flow definition',
    coordinates: 'Centered near Great Attractor flow',
    spectralOrType: 'Gravitational Velocity-Flow Supercluster',
    massOrSize: '~10¹⁷ M☉ · ~100,000 galaxies',
    temperature: 'Large-scale filamentary structure',
    description: 'Watershed of peculiar galaxy velocities encompassing the Milky Way, Virgo, and Hydra-Centaurus.',
    provenance: 'Cosmicflows-2 (Tully et al. 2014)',
    position: [0, 0, 0],
    color: '#22d3ee',
    radius: 8,
  },

  // Space Missions
  {
    id: 'voyager-1',
    name: 'Voyager 1',
    catalogId: 'NSSDC ID: 1977-084A',
    category: 'Spacecraft',
    scaleLevel: 'solar-system',
    representation: 'OBSERVATIONAL DATA',
    distance: '~166+ AU (Interstellar Space)',
    uncertainty: 'Ephemeris time-dependent (JPL HORIZONS)',
    coordinates: 'Heliocentric outward trajectory (~35° N ecliptic)',
    spectralOrType: 'Active Interstellar Probe (Launched Sep 5, 1977)',
    massOrSize: '721.9 kg dry mass',
    temperature: 'Interstellar medium plasma',
    description: 'Farthest human-made object from Earth; crossed the heliopause into interstellar space in August 2012.',
    provenance: 'NASA / JPL HORIZONS',
    position: [95, 38, -70],
    color: '#fde047',
    radius: 0.9,
  },

  // Theoretical Multiverse (Strictly Speculative)
  {
    id: 'eternal-inflation',
    name: 'Eternal Inflation Bubbles',
    catalogId: 'SPECULATIVE-MODEL-01',
    category: 'Theoretical Concept',
    scaleLevel: 'multiverse',
    representation: 'ARTISTIC / SPECULATIVE',
    distance: 'Unobserved / Outside Causal Horizon',
    uncertainty: 'Not observationally confirmed',
    coordinates: 'Conceptual parameter space',
    spectralOrType: 'Theoretical Cosmological Hypothesis',
    massOrSize: 'Hypothetical vacuum bubbles',
    temperature: 'Hypothetical vacuum energy states',
    description: 'Conceptual illustration of eternal inflation bubble universes. Speculative theoretical physics — not an observed astronomical map.',
    provenance: 'Theoretical Cosmology Literature (Guth, Linde, Vilenkin)',
    position: [0, 0, 0],
    color: '#e879f9',
    radius: 6.0,
  },
];
