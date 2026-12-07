import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { updateExtensions, updatePi } from '../src/pi.ts';

test('updates all installed packages and propagates failures', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'evergreen-update-'));
  const oldPath = process.env.PATH;
  try {
    for (const program of ['pi', 'mise']) {
      await writeFile(join(dir, program),
        `#!/bin/sh\nprintf '%s\\n' "${program} $*" >> calls\n`, { mode: 0o700 });
    }
    process.env.PATH = `${dir}:${oldPath ?? ''}`;
    await updatePi(dir);
    await updateExtensions(dir);
    assert.equal(await readFile(join(dir, 'calls'), 'utf8'),
      'mise upgrade pi\npi update --extensions\npi update --extensions\n');

    await writeFile(join(dir, 'pi'), '#!/bin/sh\nexit 7\n', { mode: 0o700 });
    await assert.rejects(updateExtensions(dir), /pi update --extensions exited 7/);
  } finally {
    if (oldPath === undefined) delete process.env.PATH;
    else process.env.PATH = oldPath;
    await rm(dir, { recursive: true, force: true });
  }
});
