export type VocabularyCategory =
  | 'all'
  | 'emotions'
  | 'dreams'
  | 'nature'
  | 'universe'
  | 'music'
  | 'art'
  | 'philosophy'
  | 'love'
  | 'energy'
  | 'science'
  | 'custom';

export interface VocabularyEntry {
  word: string;
  category: VocabularyCategory;
}

const SEED_WORDS: Record<Exclude<VocabularyCategory, 'all' | 'custom'>, string[]> = {
  emotions: [
    'FEEL', 'EUPHORIA', 'SERENITY', 'WONDER', 'ECSTASY', 'SOLITUDE', 'HOPE',
    'BLISS', 'PASSION', 'NOSTALGIA', 'CALM', 'AWE', 'ELATION', 'YEARNING',
    'TRANQUIL', 'RADIANT', 'TENDER', 'FEARLESS', 'PEACE', 'JOY',
  ],
  dreams: [
    'DREAM', 'IMAGINE', 'REVERIE', 'ILLUSION', 'MIRAGE', 'VISION', 'LUCID',
    'FLOAT', 'DRIFT', 'AWAKEN', 'SLUMBER', 'FANTASY', 'DAYDREAM', 'ETHEREAL',
    'PHANTOM', 'WANDER', 'ASTRAL', 'MYSTIC', 'BEYOND', 'HORIZON',
  ],
  nature: [
    'OCEAN', 'AURORA', 'BREEZE', 'THUNDER', 'RAIN', 'FOREST', 'RIVER',
    'MOUNTAIN', 'PETAL', 'LOTUS', 'MOONLIGHT', 'SUNRISE', 'TIDE', 'STORM',
    'STARLIGHT', 'CLOUD', 'MIST', 'EMBER', 'FLAME', 'BLOOM',
  ],
  universe: [
    'UNIVERSE', 'COSMIC', 'INFINITE', 'GALAXY', 'NEBULA', 'ETERNITY', 'STARDUSK',
    'GRAVITY', 'ORBIT', 'SUPERNOVA', 'QUASAR', 'ECLIPSE', 'DIMENSION', 'VOID',
    'CONSTELLATION', 'SOLSTICE', 'COMET', 'METEOR', 'CELESTIAL', 'INFINITY',
  ],
  music: [
    'MUSIC', 'RHYTHM', 'HARMONY', 'MELODY', 'RESONANCE', 'VIBRATION', 'ECHO',
    'CADENCE', 'SYMPHONY', 'CHORD', 'TEMPO', 'PULSE', 'CRESCENDO', 'SONIC',
    'FREQUENCY', 'ACOUSTIC', 'LYRIC', 'BASSLINE', 'OVERTONE', 'REVERB',
  ],
  art: [
    'COLOR', 'LIGHT', 'CANVAS', 'SPECTRUM', 'PRISM', 'CHROMA', 'SHIMMER',
    'LUMINOUS', 'RADIANCE', 'STROKE', 'TEXTURE', 'MOSAIC', 'FRACTAL', 'KALEIDOSCOPE',
    'BRILLIANCE', 'IRIDESCENT', 'GLOW', 'SILHOUETTE', 'AURA', 'FORM',
  ],
  philosophy: [
    'SOUL', 'BEING', 'TRUTH', 'WISDOM', 'ESSENCE', 'CONSCIOUS', 'EXISTENCE',
    'PRESENCE', 'STILLNESS', 'TRANSCEND', 'ETERNAL', 'SPIRIT', 'FREEDOM',
    'DESTINY', 'REFLECTION', 'BREATHE', 'ALIVE', 'MIND', 'CLARITY', 'NOW',
  ],
  love: [
    'LOVE', 'HEARTBEAT', 'EMBRACE', 'DEVOTION', 'WARMTH', 'BELOVED', 'AFFECTION',
    'SOULMATE', 'CHERISH', 'GRACE', 'GENTLE', 'INTIMATE', 'FOREVER', 'HARMONIZE',
  ],
  energy: [
    'ENERGY', 'FLOW', 'WAVE', 'KINETIC', 'SURGE', 'SPARK', 'VELOCITY',
    'MOMENTUM', 'IGNITE', 'DANCE', 'MOTION', 'ELECTRIC', 'VORTEX', 'RADIATE',
    'DYNAMICS', 'POWER', 'ALIVE', 'ACCELERATE', 'EXPAND', 'ASCEND',
  ],
  science: [
    'QUANTUM', 'PHOTON', 'WAVEFORM', 'SPECTRUM', 'ATOM', 'NEURAL', 'SYNAPSE',
    'ENTROPY', 'RESONATE', 'ELECTRON', 'PLASMA', 'PRISM', 'SIGNAL', 'FIELD',
    'HORIZON', 'MATRIX', 'WAVELENGTH', 'AMPLITUDE', 'PHASE', 'COHERENCE',
  ],
};

const DB_NAME = 'aura-vocabulary-db';
const STORE_NAME = 'words';
const DB_VERSION = 1;

/**
 * Local IndexedDB-backed English vocabulary database for 3D Kinetic Typography.
 * Supports millions of imported words (TXT/CSV) while keeping a fast in-memory pool.
 */
class VocabularyDatabase {
  private pool: VocabularyEntry[] = [];
  private recent: string[] = [];
  private activeCategory: VocabularyCategory = 'all';
  private initialized = false;

  constructor() {
    // Immediate in-memory seed so first frame is never empty
    this.seedMemoryPool();
    void this.initIndexedDB();
  }

  private seedMemoryPool(): void {
    const entries: VocabularyEntry[] = [];
    for (const [cat, words] of Object.entries(SEED_WORDS)) {
      for (const word of words) {
        entries.push({ word, category: cat as VocabularyCategory });
      }
    }
    this.pool = entries;
  }

  private openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'word' });
          store.createIndex('category', 'category', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private async initIndexedDB(): Promise<void> {
    if (this.initialized) return;
    try {
      const db = await this.openDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);

      const countReq = store.count();
      countReq.onsuccess = () => {
        if (countReq.result === 0) {
          for (const entry of this.pool) {
            store.put(entry);
          }
        } else {
          // Load custom + stored words up to 25,000 into fast memory pool
          const allReq = store.getAll(undefined, 25000);
          allReq.onsuccess = () => {
            if (Array.isArray(allReq.result) && allReq.result.length > 0) {
              this.pool = allReq.result as VocabularyEntry[];
            }
          };
        }
      };
      this.initialized = true;
    } catch {
      // Fallback gracefully to in-memory seed pool
    }
  }

  public setCategory(category: VocabularyCategory): void {
    this.activeCategory = category;
  }

  public getCategory(): VocabularyCategory {
    return this.activeCategory;
  }

  public getTotalCount(): number {
    return this.pool.length;
  }

  public nextWord(): string {
    const filtered =
      this.activeCategory === 'all'
        ? this.pool
        : this.pool.filter((e) => e.category === this.activeCategory);

    const source = filtered.length > 0 ? filtered : this.pool;
    let pick = source[Math.floor(Math.random() * source.length)]?.word ?? 'AURA';

    // Duplicate prevention across last 18 words
    for (let attempt = 0; attempt < 6; attempt++) {
      if (!this.recent.includes(pick)) break;
      pick = source[Math.floor(Math.random() * source.length)]?.word ?? pick;
    }

    this.recent.push(pick);
    if (this.recent.length > 18) this.recent.shift();
    return pick;
  }

  public async importFromText(rawText: string): Promise<number> {
    const tokens = rawText
      .split(/[\r\n,;|\t]+/)
      .map((w) => w.trim().toUpperCase())
      .filter((w) => w.length >= 2 && w.length <= 32);

    const unique = Array.from(new Set(tokens));
    if (unique.length === 0) return 0;

    const newEntries: VocabularyEntry[] = unique.map((word) => ({
      word,
      category: 'custom',
    }));

    // Merge into in-memory pool
    const existing = new Set(this.pool.map((e) => e.word));
    for (const entry of newEntries) {
      if (!existing.has(entry.word)) {
        this.pool.push(entry);
        existing.add(entry.word);
      }
    }

    try {
      const db = await this.openDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const entry of newEntries) {
        store.put(entry);
      }
    } catch {
      // In-memory import still works even if IndexedDB is blocked
    }

    this.activeCategory = 'custom';
    return unique.length;
  }
}

export const vocabularyDB = new VocabularyDatabase();
