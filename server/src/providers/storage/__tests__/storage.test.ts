import { randomBytes } from 'node:crypto';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { AppError } from '../../../common/errors';

const { env } = vi.hoisted(() => {
  const env: Record<string, string | undefined> = {
    PROVIDERS_MODE: 'fake',
    NODE_ENV: 'test',
    LOG_LEVEL: 'error',
  };
  return { env };
});
vi.mock('../../../config/env', () => ({ env }));

import {
  assertSafeStorageDir,
  createLocalStorage,
  createMemoryStorage,
  fakeStorage,
  getStorageProvider,
  type StorageProvider,
} from '..';

const PLAIN = Buffer.from('PASSPORT-PHOTO-BYTES \u0000\u00ff binary');
const KEY = 'kyc/user-1/verification-1/selfie.jpg';

const code = async (call: Promise<unknown>) => {
  try {
    await call;
  } catch (error) {
    return error instanceof AppError ? error.code : 'other';
  }
  return 'resolved';
};

let root: string;
beforeAll(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), 'wallecta-storage-'));
});
afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

const adapters: [string, () => StorageProvider][] = [
  ['in-memory', () => createMemoryStorage()],
  [
    'local encrypted',
    () =>
      createLocalStorage({
        dir: path.join(root, randomBytes(4).toString('hex')),
        encryptionKey: randomBytes(32),
      }),
  ],
];

describe.each(adapters)('%s adapter contract', (_name, make) => {
  let storage: StorageProvider;
  beforeEach(() => {
    storage = make();
  });

  it('reads back what was saved, byte for byte', async () => {
    await storage.save(KEY, PLAIN);
    expect((await storage.read(KEY)).equals(PLAIN)).toBe(true);
  });

  it('replaces an object saved under the same key', async () => {
    await storage.save(KEY, Buffer.from('first'));
    await storage.save(KEY, Buffer.from('second'));
    expect((await storage.read(KEY)).toString()).toBe('second');
  });

  it('keeps objects apart', async () => {
    await storage.save('kyc/a/id.jpg', Buffer.from('A'));
    await storage.save('kyc/b/id.jpg', Buffer.from('B'));
    expect((await storage.read('kyc/a/id.jpg')).toString()).toBe('A');
    expect((await storage.read('kyc/b/id.jpg')).toString()).toBe('B');
  });

  it('answers NOT_FOUND for a key that was never saved', async () => {
    expect(await code(storage.read(KEY))).toBe('NOT_FOUND');
    expect(await code(storage.getAccessUrl(KEY))).toBe('NOT_FOUND');
  });

  it('gives an access reference only for an object that exists', async () => {
    await storage.save(KEY, PLAIN);
    const url = await storage.getAccessUrl(KEY);
    expect(url).toMatch(/^(local|memory):\/\//);
    expect(url).toContain(KEY);
  });

  it('deletes, and deleting a missing key is not an error', async () => {
    await storage.save(KEY, PLAIN);
    await storage.delete(KEY);
    expect(await code(storage.read(KEY))).toBe('NOT_FOUND');
    await expect(storage.delete(KEY)).resolves.toBeUndefined();
  });

  it.each([
    '../escape',
    'kyc/../../escape',
    'a/..',
    'a..b',
    '/etc/passwd',
    '/abs',
    'kyc\\win',
    'kyc//double',
    'kyc/',
    '',
    '.hidden',
    'kyc/.hidden',
    'sp ace',
    'nul\u0000byte',
    'x'.repeat(201),
  ])('rejects the key %j on every method', async (bad) => {
    expect(await code(storage.save(bad, PLAIN))).toBe('INTERNAL_ERROR');
    expect(await code(storage.read(bad))).toBe('INTERNAL_ERROR');
    expect(await code(storage.getAccessUrl(bad))).toBe('INTERNAL_ERROR');
    expect(await code(storage.delete(bad))).toBe('INTERNAL_ERROR');
  });

  it('hands back copies, so a caller cannot change what is stored', async () => {
    const input = Buffer.from('original');
    await storage.save(KEY, input);
    input.fill(0);
    const out = await storage.read(KEY);
    out.fill(0);
    expect((await storage.read(KEY)).toString()).toBe('original');
  });
});

describe('local encrypted adapter', () => {
  const dirOf = () =>
    path.join(root, `local-${randomBytes(4).toString('hex')}`);
  const walk = async (dir: string): Promise<string[]> => {
    const out: string[] = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...(await walk(full)));
      else out.push(full);
    }
    return out;
  };

  it('never writes the plain bytes to disk', async () => {
    const dir = dirOf();
    const storage = createLocalStorage({ dir, encryptionKey: randomBytes(32) });
    await storage.save(KEY, PLAIN);
    const files = await walk(dir);
    expect(files).toEqual([path.join(dir, `${KEY}.enc`)]);
    const raw = await readFile(files[0]!);
    expect(raw.includes(PLAIN)).toBe(false);
    expect(raw.subarray(0, 4).toString()).toBe('WLK1');
    expect(raw.length).toBe(4 + 12 + 16 + PLAIN.length);
  });

  it('encrypts the same bytes differently each time', async () => {
    const dir = dirOf();
    const storage = createLocalStorage({ dir, encryptionKey: randomBytes(32) });
    await storage.save('a.bin', PLAIN);
    const first = await readFile(path.join(dir, 'a.bin.enc'));
    await storage.save('a.bin', PLAIN);
    const second = await readFile(path.join(dir, 'a.bin.enc'));
    expect(first.equals(second)).toBe(false);
  });

  it('cannot be read with another key', async () => {
    const dir = dirOf();
    await createLocalStorage({ dir, encryptionKey: randomBytes(32) }).save(
      KEY,
      PLAIN
    );
    const other = createLocalStorage({ dir, encryptionKey: randomBytes(32) });
    expect(await code(other.read(KEY))).toBe('INTERNAL_ERROR');
  });

  it('refuses a file that was edited on disk', async () => {
    const dir = dirOf();
    const storage = createLocalStorage({ dir, encryptionKey: randomBytes(32) });
    await storage.save(KEY, PLAIN);
    const file = path.join(dir, `${KEY}.enc`);
    const raw = await readFile(file);
    raw[raw.length - 1] = raw[raw.length - 1]! ^ 0xff;
    await writeFile(file, raw);
    expect(await code(storage.read(KEY))).toBe('INTERNAL_ERROR');
  });

  it('refuses a truncated file and a file that is not ours', async () => {
    const dir = dirOf();
    const storage = createLocalStorage({ dir, encryptionKey: randomBytes(32) });
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'short.enc'), Buffer.from('WLK1'));
    await writeFile(path.join(dir, 'plain.enc'), Buffer.alloc(80, 1));
    expect(await code(storage.read('short'))).toBe('INTERNAL_ERROR');
    expect(await code(storage.read('plain'))).toBe('INTERNAL_ERROR');
  });

  it("refuses a file copied to another user's key", async () => {
    const dir = dirOf();
    const storage = createLocalStorage({ dir, encryptionKey: randomBytes(32) });
    await storage.save('kyc/alice/id.jpg', PLAIN);
    await mkdir(path.join(dir, 'kyc/bob'), { recursive: true });
    await rename(
      path.join(dir, 'kyc/alice/id.jpg.enc'),
      path.join(dir, 'kyc/bob/id.jpg.enc')
    );
    expect(await code(storage.read('kyc/bob/id.jpg'))).toBe('INTERNAL_ERROR');
  });

  it('writes nothing outside its folder when given a climbing key', async () => {
    const dir = dirOf();
    const storage = createLocalStorage({ dir, encryptionKey: randomBytes(32) });
    await code(storage.save('../outside', PLAIN));
    await code(storage.save('a/../../outside', PLAIN));
    await expect(
      stat(path.join(path.dirname(dir), 'outside.enc'))
    ).rejects.toThrow();
    await expect(stat(dir)).rejects.toThrow(); // not even created
  });

  it('keeps files and folders private to the server user', async () => {
    if (process.platform === 'win32') return;
    const dir = dirOf();
    const storage = createLocalStorage({ dir, encryptionKey: randomBytes(32) });
    await storage.save(KEY, PLAIN);
    expect((await stat(path.join(dir, `${KEY}.enc`))).mode & 0o777).toBe(0o600);
    expect((await stat(path.join(dir, 'kyc/user-1'))).mode & 0o077).toBe(0);
  });

  it('leaves no temporary file behind', async () => {
    const dir = dirOf();
    const storage = createLocalStorage({ dir, encryptionKey: randomBytes(32) });
    await Promise.all([
      storage.save(KEY, Buffer.from('one')),
      storage.save(KEY, Buffer.from('two')),
      storage.save('other.bin', Buffer.from('three')),
    ]);
    const files = await walk(dir);
    expect(files.some((f) => f.endsWith('.tmp'))).toBe(false);
    expect(['one', 'two']).toContain((await storage.read(KEY)).toString());
  });

  it('needs a 32-byte key', () => {
    expect(() =>
      createLocalStorage({ dir: dirOf(), encryptionKey: randomBytes(16) })
    ).toThrow(/32 bytes/);
  });
});

describe('assertSafeStorageDir', () => {
  it('accepts an absolute folder outside any web root', () => {
    expect(() => assertSafeStorageDir('/var/lib/wallecta/kyc')).not.toThrow();
  });

  it('refuses a relative path', () => {
    expect(() => assertSafeStorageDir('data/kyc')).toThrow(/absolute/);
  });

  it('refuses a folder that looks served', () => {
    for (const dir of [
      '/var/www/wallecta/kyc',
      '/srv/app/public/kyc',
      '/srv/app/Public/kyc',
      '/usr/share/nginx/html/kyc',
      '/srv/static',
    ]) {
      expect(() => assertSafeStorageDir(dir), dir).toThrow(/served folder/);
    }
  });

  it('is applied when the local adapter is built', () => {
    expect(() =>
      createLocalStorage({
        dir: '/srv/app/public/kyc',
        encryptionKey: randomBytes(32),
      })
    ).toThrow(/served folder/);
  });
});

describe('getStorageProvider', () => {
  beforeEach(() => {
    env.PROVIDERS_MODE = 'fake';
    delete env.KYC_STORAGE_DIR;
    delete env.KYC_STORAGE_KEY;
  });

  it('gives the shared in-memory store in fake mode', () => {
    expect(getStorageProvider()).toBe(fakeStorage);
    expect(getStorageProvider()).toBe(getStorageProvider());
  });

  it('gives a review sandbox account the in-memory store even in live mode', () => {
    env.PROVIDERS_MODE = 'live';
    expect(getStorageProvider({ sandbox: true })).toBe(fakeStorage);
  });

  it('in live mode it refuses to start without the directory and key', () => {
    env.PROVIDERS_MODE = 'live';
    expect(() => getStorageProvider({ sandbox: false })).toThrow(
      /KYC_STORAGE_DIR and KYC_STORAGE_KEY/
    );
  });
});
