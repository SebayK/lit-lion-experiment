#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Parse CLI arguments for analyze-stats.
 * @param {string[]} argv
 * @returns {{ statsPath: string | null, entry: string | null, top: number, json: boolean, help: boolean }}
 */
function parseArgs(argv) {
  const options = { statsPath: null, entry: null, top: 10, json: false, help: false };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--json') {
      options.json = true;
    } else if (arg === '--entry' && argv[i + 1]) {
      options.entry = argv[++i];
    } else if (arg === '--top' && argv[i + 1]) {
      const parsed = Number.parseInt(argv[++i], 10);
      if (Number.isFinite(parsed) && parsed > 0) options.top = parsed;
    } else if (!arg.startsWith('-') && !options.statsPath) {
      options.statsPath = arg;
    }
  }

  return options;
}

/**
 * Format byte count into human-readable KiB/MiB string.
 * @param {number} bytes
 * @returns {string}
 */
function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kib = bytes / 1024;
  if (kib < 1024) return `${kib.toFixed(1)} KiB`;
  return `${(kib / 1024).toFixed(2)} MiB`;
}

/**
 * Extract npm package name and its physical install root from a Webpack module identifier/name.
 * Handles Windows/POSIX separators, pnpm/.pnpm layouts, and webpack loader prefixes.
 * @param {string} rawName
 * @returns {{ pkgName: string, installRoot: string } | null}
 */
function extractPackageInfo(rawName) {
  if (!rawName) return null;
  const clean = rawName.split('!').pop() ?? rawName;
  const normalized = clean.replaceAll('\\', '/');
  const marker = 'node_modules/';
  const lastIdx = normalized.lastIndexOf(marker);
  if (lastIdx === -1) return null;

  const afterMarker = normalized.slice(lastIdx + marker.length);
  const parts = afterMarker.split('/');
  if (parts.length === 0 || !parts[0]) return null;

  const pkgName = parts[0].startsWith('@') && parts[1] ? `${parts[0]}/${parts[1]}` : parts[0];
  const installRoot = normalized.slice(0, lastIdx + marker.length) + pkgName;
  return { pkgName, installRoot };
}

/**
 * Normalize single-compiler or multi-compiler Webpack stats into an array of compilations.
 * @param {Record<string, unknown>} rawStats
 * @returns {Array<Record<string, unknown>>}
 */
function collectCompilations(rawStats) {
  if (Array.isArray(rawStats.children) && rawStats.children.length > 0 && !rawStats.chunks && !rawStats.assets) {
    return rawStats.children;
  }
  return [rawStats];
}

/**
 * Build a concise diagnostic summary for one Webpack compilation.
 * @param {Record<string, any>} compilation
 * @param {{ entry: string | null, top: number }} options
 */
function summarizeCompilation(compilation, options) {
  const assetSizeByName = new Map();
  for (const asset of compilation.assets ?? []) {
    if (asset?.name) assetSizeByName.set(asset.name, asset.size ?? 0);
  }

  const entrypoints = [];
  for (const [name, entry] of Object.entries(compilation.entrypoints ?? {})) {
    if (options.entry && name !== options.entry) continue;
    const assets = (entry?.assets ?? []).map((a) => (typeof a === 'string' ? a : a?.name)).filter(Boolean);
    const totalBytes = assets.reduce((sum, file) => sum + (assetSizeByName.get(file) ?? 0), 0);
    entrypoints.push({
      name,
      assetCount: assets.length,
      totalBytes,
      assets,
    });
  }
  entrypoints.sort((a, b) => b.totalBytes - a.totalBytes);

  const chunks = (compilation.chunks ?? [])
    .map((chunk) => {
      const chunkNames = Array.isArray(chunk.names) && chunk.names.length > 0 ? chunk.names.join(',') : String(chunk.id ?? 'unnamed');
      return {
        label: chunkNames,
        id: chunk.id,
        initial: Boolean(chunk.initial),
        entry: Boolean(chunk.entry),
        size: chunk.size ?? 0,
        moduleCount: Array.isArray(chunk.modules) ? chunk.modules.length : 0,
        files: chunk.files ?? [],
      };
    })
    .sort((a, b) => b.size - a.size);

  const chunkLabelById = new Map();
  for (const chunk of compilation.chunks ?? []) {
    const label = Array.isArray(chunk.names) && chunk.names.length > 0 ? chunk.names.join(',') : String(chunk.id ?? 'unnamed');
    chunkLabelById.set(chunk.id, label);
  }

  /** @type {Map<string, { roots: Set<string>, chunks: Set<string>, totalSize: number }>} */
  const pkgStats = new Map();
  const topModules = [];

  const allModules = new Map();
  const inferredChunksByKey = new Map();
  const addInferredChunk = (key, chunkId) => {
    let set = inferredChunksByKey.get(key);
    if (!set) {
      set = new Set();
      inferredChunksByKey.set(key, set);
    }
    set.add(chunkId);
  };

  for (const mod of compilation.modules ?? []) {
    const key = mod.identifier ?? mod.name;
    if (key) allModules.set(key, mod);
  }
  for (const chunk of compilation.chunks ?? []) {
    for (const mod of chunk.modules ?? []) {
      const key = mod.identifier ?? mod.name;
      if (!key) continue;
      if (!allModules.has(key)) allModules.set(key, mod);
      if (chunk.id !== undefined) addInferredChunk(key, chunk.id);
    }
  }

  for (const [key, mod] of allModules.entries()) {
    const name = mod.nameForCondition || mod.name || mod.identifier || '';
    const size = mod.size ?? 0;
    const rawChunkIds = Array.isArray(mod.chunks) && mod.chunks.length > 0
      ? mod.chunks
      : [...(inferredChunksByKey.get(key) ?? [])];
    const modChunks = rawChunkIds.map((id) => chunkLabelById.get(id) ?? String(id));

    const pkgInfo = extractPackageInfo(name);
    if (pkgInfo) {
      let record = pkgStats.get(pkgInfo.pkgName);
      if (!record) {
        record = { roots: new Set(), chunks: new Set(), totalSize: 0 };
        pkgStats.set(pkgInfo.pkgName, record);
      }
      record.roots.add(pkgInfo.installRoot);
      for (const ch of modChunks) record.chunks.add(ch);
      record.totalSize += size;
    }

    const reasons = (mod.reasons ?? [])
      .map((r) => r.moduleName || r.userRequest || r.type)
      .filter(Boolean)
      .slice(0, 3);

    topModules.push({
      name,
      size,
      chunks: modChunks,
      reasons: [...new Set(reasons)],
    });
  }

  topModules.sort((a, b) => b.size - a.size);

  const duplicateRoots = [];
  const multiChunkPackages = [];
  for (const [pkgName, info] of pkgStats.entries()) {
    if (info.roots.size > 1) {
      duplicateRoots.push({
        pkgName,
        copyCount: info.roots.size,
        totalSize: info.totalSize,
        roots: [...info.roots],
      });
    }
    if (info.chunks.size > 1) {
      multiChunkPackages.push({
        pkgName,
        chunkCount: info.chunks.size,
        totalSize: info.totalSize,
        chunks: [...info.chunks].slice(0, 8),
      });
    }
  }

  duplicateRoots.sort((a, b) => b.totalSize - a.totalSize);
  multiChunkPackages.sort((a, b) => b.totalSize - a.totalSize);

  return {
    name: compilation.name || 'default',
    timeMs: compilation.time ?? null,
    errorsCount: Array.isArray(compilation.errors) ? compilation.errors.length : 0,
    warningsCount: Array.isArray(compilation.warnings) ? compilation.warnings.length : 0,
    entrypoints,
    topChunks: chunks.slice(0, options.top),
    duplicatePackageCopies: duplicateRoots.slice(0, options.top),
    multiChunkPackages: multiChunkPackages.slice(0, options.top),
    topModules: topModules.slice(0, options.top),
  };
}

/**
 * Render summary in concise markdown-friendly text for agent consumption.
 * @param {ReturnType<typeof summarizeCompilation>[]} summaries
 */
function printHumanReport(summaries) {
  for (const summary of summaries) {
    console.log(`=== Compilation: ${summary.name} ===`);
    if (summary.timeMs !== null) console.log(`Build time: ${summary.timeMs} ms`);
    console.log(`Errors: ${summary.errorsCount} | Warnings: ${summary.warningsCount}\n`);

    console.log('Entrypoints (initial assets):');
    if (summary.entrypoints.length === 0) {
      console.log('  (none found — ensure stats.entrypoints is enabled)');
    } else {
      for (const ep of summary.entrypoints) {
        console.log(`  - ${ep.name}: ${formatBytes(ep.totalBytes)} across ${ep.assetCount} asset(s) [${ep.assets.join(', ')}]`);
      }
    }

    console.log('\nLargest Chunks (stat size):');
    for (const ch of summary.topChunks) {
      const kind = ch.initial ? 'initial' : 'async';
      console.log(`  - ${ch.label} (${kind}): ${formatBytes(ch.size)}, ${ch.moduleCount} module(s)`);
    }

    console.log('\nDuplicate Package Copies (multiple install paths / versions):');
    if (summary.duplicatePackageCopies.length === 0) {
      console.log('  (none detected)');
    } else {
      for (const dup of summary.duplicatePackageCopies) {
        console.log(`  - ${dup.pkgName} (${dup.copyCount} copies, ${formatBytes(dup.totalSize)}): ${dup.roots.join(' | ')}`);
      }
    }

    console.log('\nPackages Split Across Multiple Chunks:');
    if (summary.multiChunkPackages.length === 0) {
      console.log('  (none detected — or stats.chunks/modules were omitted)');
    } else {
      for (const pkg of summary.multiChunkPackages) {
        console.log(`  - ${pkg.pkgName} (${pkg.chunkCount} chunks, ${formatBytes(pkg.totalSize)}): [${pkg.chunks.join(', ')}]`);
      }
    }

    console.log('\nTop Modules & Import Reasons:');
    for (const mod of summary.topModules) {
      const reasons = mod.reasons.length > 0 ? mod.reasons.join(', ') : 'n/a';
      console.log(`  - ${formatBytes(mod.size)} | ${mod.name} | chunks=[${mod.chunks.join(', ')}] | imported by: ${reasons}`);
    }
    console.log('');
  }
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help || !options.statsPath) {
    console.log('Usage: node analyze-stats.mjs <stats.json> [--entry <name>] [--top <n>] [--json]');
    process.exit(options.help ? 0 : 1);
  }

  let raw;
  try {
    raw = JSON.parse(readFileSync(resolve(options.statsPath), 'utf8'));
  } catch (err) {
    console.error(`Failed to read Webpack stats JSON at ${options.statsPath}: ${err.message}`);
    process.exit(1);
  }

  const compilations = collectCompilations(raw);
  const summaries = compilations.map((comp) => summarizeCompilation(comp, options));

  if (options.json) {
    console.log(JSON.stringify(summaries, null, 2));
  } else {
    printHumanReport(summaries);
  }
}

main();
