// Enforces ARCHITECTURE section 4 on import paths. It resolves the path, so
// `../wallet/wallet.service`, `../../modules/wallet/x` and `../src/modules/wallet/x`
// are all caught, and a folder that merely shares a module's name is not.
//
//   internals  another module's files may only be imported through its index
//   registry   `modules/index.ts` is loaded only by app.ts, server.ts, worker.ts (and tests)
//   layer      common, config, providers, queues, sockets never import a module
import path from 'node:path';

const LAYERS = new Set(['common', 'config', 'providers', 'queues', 'sockets']);
const REGISTRY_IMPORTERS = new Set(['app', 'server', 'worker']);

const stripExt = (p) => p.replace(/\.(?:[cm]?[jt]s|json)$/, '');

function segmentsUnder(srcDir, absPath) {
  const rel = path.relative(srcDir, absPath);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return stripExt(rel).split(path.sep);
}

// What an import target is, relative to src/modules.
function describeTarget(srcDir, abs) {
  const segs = segmentsUnder(srcDir, abs);
  if (!segs || segs[0] !== 'modules') return null;
  if (segs.length === 1 || (segs.length === 2 && segs[1] === 'index')) {
    return { kind: 'registry' };
  }
  const rest = segs.slice(2);
  const isIndex =
    rest.length === 0 || (rest.length === 1 && rest[0] === 'index');
  return { kind: isIndex ? 'public' : 'internals', module: segs[1] };
}

const isTestFile = (filename) =>
  /(^|[\\/])(__tests__|tests)[\\/]/.test(filename) ||
  /\.(test|spec)\.[cm]?ts$/.test(filename);

export const moduleBoundaries = {
  meta: {
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: { srcDir: { type: 'string' } },
        required: ['srcDir'],
        additionalProperties: false,
      },
    ],
    messages: {
      internals:
        "Do not import '{{source}}': it is inside the '{{module}}' module. Import it through the module's index.ts (ARCHITECTURE section 4.1).",
      registry:
        "Do not import the module registry ('{{source}}'). Only app.ts, server.ts and worker.ts load it (ARCHITECTURE section 4.3).",
      layer:
        "'{{layer}}' must not import a module ('{{source}}'). Dependencies point from modules to common, config, providers, queues and sockets (ARCHITECTURE section 4.3).",
    },
  },
  create(context) {
    const [{ srcDir }] = context.options;
    const filename = context.filename;
    const fileSegs = segmentsUnder(srcDir, filename);
    const fileModule =
      fileSegs && fileSegs[0] === 'modules' && fileSegs.length > 2
        ? fileSegs[1]
        : null;
    const fileLayer = fileSegs && LAYERS.has(fileSegs[0]) ? fileSegs[0] : null;
    const fileIsRootEntry =
      fileSegs && fileSegs.length === 1 && REGISTRY_IMPORTERS.has(fileSegs[0]);
    const inTest = isTestFile(filename);

    function check(node, source) {
      if (typeof source !== 'string') return;
      if (!source.startsWith('.') && !path.isAbsolute(source)) return;
      const target = describeTarget(
        srcDir,
        path.resolve(path.dirname(filename), source)
      );
      if (!target) return;
      const data = { source };

      if (fileLayer && !inTest) {
        context.report({
          node,
          messageId: 'layer',
          data: { ...data, layer: fileLayer },
        });
        return;
      }
      if (target.kind === 'registry') {
        if (!fileIsRootEntry && !inTest)
          context.report({ node, messageId: 'registry', data });
        return;
      }
      if (target.kind === 'internals' && target.module !== fileModule) {
        context.report({
          node,
          messageId: 'internals',
          data: { ...data, module: target.module },
        });
      }
    }

    const literal = (n) => (n && n.type === 'Literal' ? n.value : undefined);

    return {
      ImportDeclaration: (node) => check(node.source, node.source.value),
      ExportAllDeclaration: (node) => check(node.source, node.source.value),
      ExportNamedDeclaration: (node) => {
        if (node.source) check(node.source, node.source.value);
      },
      ImportExpression: (node) => check(node.source, literal(node.source)),
      TSImportType: (node) =>
        check(node, literal(node.argument?.literal ?? node.argument)),
      TSExternalModuleReference: (node) =>
        check(node, literal(node.expression)),
      CallExpression: (node) => {
        if (
          node.callee.type === 'Identifier' &&
          node.callee.name === 'require'
        ) {
          check(node, literal(node.arguments[0]));
        }
      },
    };
  },
};
