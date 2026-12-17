// Regression check for the module-boundaries rule: `npm run lint:selftest`.
// Lints snippets under virtual file names, with only that rule enabled.
import path from 'node:path';
import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { moduleBoundaries } from './module-boundaries.mjs';

const root = path.resolve(import.meta.dirname, '..');
const srcDir = path.join(root, 'src');

const eslint = new ESLint({
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: [
    {
      files: ['**/*.ts'],
      languageOptions: { parser: tseslint.parser },
      plugins: { local: { rules: { 'module-boundaries': moduleBoundaries } } },
      rules: { 'local/module-boundaries': ['error', { srcDir }] },
    },
  ],
});

// [file, code, expected message id or null]
const cases = [
  [
    'src/modules/bills/bills.service.ts',
    "import { x } from '../wallet';",
    null,
  ],
  [
    'src/modules/bills/bills.service.ts',
    "import { x } from '../wallet/index';",
    null,
  ],
  [
    'src/modules/bills/bills.service.ts',
    "import { x } from './bills.schema';",
    null,
  ],
  [
    'src/modules/bills/bills.service.ts',
    "import { x } from '../../common/utils/money';",
    null,
  ],
  [
    'src/modules/bills/bills.service.ts',
    "import { x } from '../wallet/wallet.service';",
    'internals',
  ],
  [
    'src/modules/bills/bills.service.ts',
    "import type { T } from '../wallet/wallet.schema';",
    'internals',
  ],
  [
    'src/modules/bills/bills.service.ts',
    "import { x } from '../../modules/wallet/wallet.service';",
    'internals',
  ],
  [
    'src/modules/bills/bills.service.ts',
    "export * from '../wallet/wallet.service';",
    'internals',
  ],
  [
    'src/modules/bills/bills.service.ts',
    "export { x } from '../wallet/wallet.service';",
    'internals',
  ],
  [
    'src/modules/bills/bills.service.ts',
    "const x = require('../wallet/wallet.service');",
    'internals',
  ],
  [
    'src/modules/bills/bills.service.ts',
    "const x = await import('../wallet/wallet.service');",
    'internals',
  ],
  [
    'src/modules/bills/bills.service.ts',
    "import { x } from '../index';",
    'registry',
  ],
  [
    'src/modules/bills/services/pay.service.ts',
    "import { x } from '../../wallet/wallet.service';",
    'internals',
  ],
  [
    'src/modules/bills/services/pay.service.ts',
    "import { x } from '../bills.schema';",
    null,
  ],
  [
    'src/modules/bills/__tests__/pay.test.ts',
    "import { x } from '../bills.service';",
    null,
  ],
  [
    'src/modules/bills/__tests__/pay.test.ts',
    "import { x } from '../../wallet/wallet.service';",
    'internals',
  ],
  [
    'tests/flow.test.ts',
    "import { x } from '../src/modules/wallet/wallet.service';",
    'internals',
  ],
  ['tests/flow.test.ts', "import { x } from '../src/modules/wallet';", null],
  ['tests/flow.test.ts', "import { x } from '../src/modules';", null],
  [
    'src/providers/giftcards/vtung.ts',
    "import { x } from '../esims/types';",
    null,
  ],
  ['src/queues/index.ts', "import { x } from '../modules/wallet';", 'layer'],
  [
    'src/common/utils/audit.ts',
    "import { x } from '../../modules/users';",
    'layer',
  ],
  ['src/app.ts', "import { modules } from './modules';", null],
  ['src/worker.ts', "import { modules } from './modules/index';", null],
  ['src/queues/index.ts', "import { x } from '../modules';", 'layer'],
  ['src/modules/index.ts', "import { walletModule } from './wallet';", null],
  [
    'src/modules/index.ts',
    "import { x } from './wallet/wallet.service';",
    'internals',
  ],
  ['src/sockets/index.ts', "import { x } from '../config/logger';", null],
];

let failed = 0;
for (const [file, code, expected] of cases) {
  const [result] = await eslint.lintText(code, {
    filePath: path.join(root, file),
  });
  const ids = result.messages.map((m) => m.messageId ?? m.message);
  const ok =
    expected === null
      ? ids.length === 0
      : ids.length === 1 && ids[0] === expected;
  if (!ok) {
    failed += 1;
    console.error(
      `FAIL ${file}: ${code}\n     expected ${expected}, got ${JSON.stringify(ids)}`
    );
  }
}
console.log(
  `${cases.length - failed}/${cases.length} boundary cases behave as expected`
);
process.exit(failed === 0 ? 0 : 1);
