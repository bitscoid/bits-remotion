/**
 * The Three.js gate (BITS browser-engine requirement).
 *
 *   node qc/three_gate.mjs            # exits 1 on a finding
 *   node qc/three_gate.mjs --report   # print findings, exit 0
 *
 * Three.js is required on every BITS film in the browser engines (Remotion,
 * HyperFrames, Bang Motion): every project must ship and actually render at
 * least one Three.js scene. The rule exists so the motion vocabulary includes
 * real depth/3D where the topic wants it instead of staying on a flat 2D card.
 *
 * Fails on:
 *   1. package.json has no `three` or `@remotion/three` dependency
 *   2. no src/ file imports `three`
 *   3. no rendered src file uses THREE objects (`THREE.`) and <ThreeCanvas>
 *      (a bare import that is never rendered is not a Three.js scene)
 *
 * Measured trap: a file can import three and still render flat 2D; the gate
 * looks for the JSX use, not the import alone.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const PKG = path.join(ROOT, 'package.json');
const findings = [];

function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\/\/.*$/gm, '');
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name === '.git') continue;
      walk(p, out);
    } else if (/\.(tsx?|jsx?|mjs)$/.test(e.name)) out.push(p);
  }
  return out;
}

if (!fs.existsSync(PKG)) {
  findings.push('missing package.json');
} else {
  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(PKG, 'utf8'));
  } catch (e) {
    findings.push(`package.json is not valid JSON: ${e.message}`);
    pkg = null;
  }
  if (pkg) {
    const deps = {...(pkg.dependencies || {}), ...(pkg.devDependencies || {})};
    if (!deps.three) findings.push('package.json has no "three" dependency');
    if (!deps['@remotion/three']) findings.push('package.json has no "@remotion/three" dependency');
  }
}

const files = walk(SRC);
if (!files.length) {
  findings.push('no src/ files found');
} else {
  const bodies = files.map((f) => ({file: path.relative(ROOT, f), text: stripComments(fs.readFileSync(f, 'utf8'))}));
  const importsThree = bodies.filter((b) => /from\s+['"]three['"]|require\(\s*['"]three['"]\s*\)/.test(b.text));
  const usesThree = bodies.filter((b) => /\bTHREE\.[A-Za-z]/.test(b.text));
  const rendersCanvas = bodies.filter((b) => /<ThreeCanvas\b/.test(b.text));
  if (!importsThree.length) findings.push('no src/ file imports three');
  if (!usesThree.length) findings.push('no src/ file uses THREE objects (THREE.*)');
  if (!rendersCanvas.length) findings.push('no src/ file renders <ThreeCanvas> (import alone is not a scene)');
}

const unique = [...new Set(findings)];
if (unique.length) {
  console.log(unique.join('\n'));
  if (!process.argv.includes('--report')) process.exitCode = 1;
} else {
  console.log('three gate OK');
}
