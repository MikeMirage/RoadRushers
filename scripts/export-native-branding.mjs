#!/usr/bin/env node
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Raster changes are limited to sips resizing/PNG export/profile metadata.
// The decoder below reads pixels solely to validate alpha and native inset bounds.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SIPS = '/usr/bin/sips';
const PROFILE = '/System/Library/ColorSync/Profiles/sRGB Profile.icc';
const RECEIPT = 'mobile/branding/native-branding-receipt.json';
const INSET = 0.12, SAFE_RADIUS = 33 / 108;
const sources = {
  icon: { path: 'mobile/branding/prl-app-icon-v1.master.png', sha256: '38984facc3467f9b6da6ce0b681d90cd71df5dc1493cbbd81d11c27d1fb28ff9', alpha: false },
  foreground: { path: 'mobile/branding/prl-adaptive-foreground-v1.master.png', sha256: 'c4f3d7c0307757d7ecfe303d4b455f9f15dbc2d1e2e504b1bbd46731379d94bf', alpha: true },
};
const densities = [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]];
const android = 'mobile/android/app/src/main/res';
const ios = 'mobile/ios/App/App';
const exports = [{ source: 'icon', path: `${ios}/Assets.xcassets/PRLAppIcon.appiconset/prl-app-icon-1024.png`, size: 1024 }];
for (const [density, scale] of densities) {
  exports.push(
    { source: 'icon', path: `${android}/mipmap-${density}/prl_launcher.png`, size: 48 * scale },
    { source: 'icon', path: `${android}/mipmap-${density}/prl_launcher_round.png`, size: 48 * scale },
    { source: 'foreground', path: `${android}/mipmap-${density}/prl_launcher_foreground.png`, size: 108 * scale },
    { source: 'foreground', path: `${android}/drawable-${density}/prl_splash_foreground.png`, size: 288 * scale },
  );
}
const templatePaths = [
  ...densities.flatMap(([density]) => ['ic_launcher', 'ic_launcher_round', 'ic_launcher_foreground'].map(name => `${android}/mipmap-${density}/${name}.png`)),
  `${android}/drawable/splash.png`,
  ...['land', 'port'].flatMap(orientation => densities.map(([density]) => `${android}/drawable-${orientation}-${density}/splash.png`)),
  `${android}/mipmap-anydpi-v26/ic_launcher.xml`, `${android}/mipmap-anydpi-v26/ic_launcher_round.xml`,
  `${android}/drawable/ic_launcher_background.xml`, `${android}/drawable-v24/ic_launcher_foreground.xml`,
  `${android}/values/ic_launcher_background.xml`, `${android}/values/styles.xml`,
  `${ios}/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`, `${ios}/Assets.xcassets/AppIcon.appiconset/Contents.json`,
  ...['', '-1', '-2'].map(suffix => `${ios}/Assets.xcassets/Splash.imageset/splash-2732x2732${suffix}.png`),
  `${ios}/Assets.xcassets/Splash.imageset/Contents.json`, `${ios}/Assets.xcassets/Contents.json`,
  `${ios}/Base.lproj/LaunchScreen.storyboard`,
];
const integrationPaths = [
  'mobile/capacitor.config.json', 'mobile/android/app/src/main/AndroidManifest.xml',
  'mobile/android/app/src/main/java/dev/roadrushers/prototype/MainActivity.java',
  `${android}/values/prl_branding.xml`, `${android}/drawable-v26/prl_adaptive_foreground.xml`,
  `${android}/drawable/prl_splash_icon.xml`, `${android}/mipmap-anydpi-v26/prl_launcher.xml`,
  `${android}/mipmap-anydpi-v26/prl_launcher_round.xml`,
  `${ios}/Info.plist`, `${ios}/Base.lproj/PRLLaunchScreen.storyboard`,
  `${ios}/Assets.xcassets/PRLAppIcon.appiconset/Contents.json`,
  'mobile/ios/App/App.xcodeproj/project.pbxproj',
];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const assert = (condition, message) => { if (!condition) throw new Error(message); };

function paeth(a, b, c) {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function pngMetadata(bytes) {
  assert(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'Expected PNG signature.');
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20), depth = bytes[24], colorType = bytes[25];
  assert(depth === 8 && [2, 6].includes(colorType) && bytes[28] === 0, 'Expected non-interlaced 8-bit RGB/RGBA PNG.');
  assert(width > 0 && height > 0 && width * height <= 16_000_000, 'Unexpected image dimensions.');
  const chunks = []; let profile = false;
  for (let offset = 8; offset < bytes.length;) {
    const length = bytes.readUInt32BE(offset), type = bytes.toString('ascii', offset + 4, offset + 8);
    assert(offset + length + 12 <= bytes.length, 'Truncated PNG.');
    if (type === 'IDAT') chunks.push(bytes.subarray(offset + 8, offset + 8 + length));
    if (type === 'iCCP' || type === 'sRGB') profile = true;
    offset += length + 12;
  }
  const result = { width, height, depth, colorType, hasAlpha: colorType === 6, hasColorProfile: profile };
  if (colorType !== 6) return result;
  const bpp = 4, stride = width * bpp;
  const raw = inflateSync(Buffer.concat(chunks), { maxOutputLength: (stride + 1) * height });
  assert(raw.length === (stride + 1) * height, 'Unexpected PNG scanline length.');
  let previous = Buffer.alloc(stride), transparentPixels = 0, faintPixels = 0, faintOutside44PercentRadius = 0;
  let significantPixels = 0, significantRadiusFraction = 0, alphaMin = 255, alphaMax = 0;
  for (let y = 0; y < height; y++) {
    const start = y * (stride + 1), filter = raw[start], row = Buffer.allocUnsafe(stride);
    assert(filter <= 4, 'Unknown PNG scanline filter.');
    for (let x = 0; x < stride; x++) {
      const left = x >= bpp ? row[x - bpp] : 0, up = previous[x], upperLeft = x >= bpp ? previous[x - bpp] : 0;
      const predicted = filter === 0 ? 0 : filter === 1 ? left : filter === 2 ? up : filter === 3 ? Math.floor((left + up) / 2) : paeth(left, up, upperLeft);
      row[x] = (raw[start + 1 + x] + predicted) & 255;
    }
    for (let x = 0; x < width; x++) {
      const alpha = row[x * 4 + 3]; alphaMin = Math.min(alphaMin, alpha); alphaMax = Math.max(alphaMax, alpha);
      if (alpha === 0) { transparentPixels++; continue; }
      const radius = Math.hypot((x + 0.5 - width / 2) / width, (y + 0.5 - height / 2) / height);
      if (alpha < 8) { faintPixels++; if (radius > 0.44) faintOutside44PercentRadius++; }
      else { significantPixels++; significantRadiusFraction = Math.max(significantRadiusFraction, radius); }
    }
    previous = row;
  }
  return { ...result, alphaMin, alphaMax, transparentPixels, faintPixels, faintOutside44PercentRadius,
    significantPixels, significantAlphaThreshold: 8, significantRadiusFraction,
    significantRadiusAfterNativeInset: significantRadiusFraction * (1 - 2 * INSET) };
}

async function fileRecord(path, png = false) {
  const bytes = await readFile(join(ROOT, path));
  return { path, bytes: bytes.length, sha256: digest(bytes), ...(png ? pngMetadata(bytes) : {}) };
}

async function inspectSource(kind) {
  const source = sources[kind], result = await fileRecord(source.path, true);
  assert(result.sha256 === source.sha256, `Master changed: ${source.path}. Create/version a reviewed master before exporting.`);
  assert(result.width === 1254 && result.height === 1254 && result.hasAlpha === source.alpha, `Unexpected master format: ${source.path}`);
  if (source.alpha) {
    assert(result.alphaMin === 0 && result.alphaMax === 255 && result.significantPixels > 0, 'Foreground transparency is missing.');
    assert(result.significantRadiusAfterNativeInset < SAFE_RADIUS, 'Significant foreground pixels exceed the native adaptive safe circle.');
  }
  return result;
}

async function inspectExport(item) {
  const result = await fileRecord(item.path, true), alpha = sources[item.source].alpha;
  assert(result.width === item.size && result.height === item.size && result.hasAlpha === alpha, `Wrong export dimensions/alpha: ${item.path}`);
  assert(result.hasColorProfile, `Missing color profile: ${item.path}`);
  if (alpha) assert(result.alphaMin === 0 && result.alphaMax === 255 && result.significantRadiusAfterNativeInset < SAFE_RADIUS, `Unsafe foreground: ${item.path}`);
  return { ...result, source: sources[item.source].path };
}

async function verifyIntegration() {
  const text = async path => readFile(join(ROOT, path), 'utf8');
  const nativeInset = await text(`${android}/drawable-v26/prl_adaptive_foreground.xml`);
  assert((nativeInset.match(/="12%"/g) || []).length === 4, 'Adaptive inset must remain 12% on four sides.');
  const splash = await text(`${android}/drawable/prl_splash_icon.xml`);
  assert((splash.match(/="34\.56dp"/g) || []).length === 4, 'The 288dp splash inset must remain 34.56dp on four sides.');
  const manifest = await text('mobile/android/app/src/main/AndroidManifest.xml');
  assert(manifest.includes('@mipmap/prl_launcher"') && manifest.includes('@mipmap/prl_launcher_round"') && manifest.includes('@style/PRLLaunchTheme"'), 'Android branding references are not active.');
  const activity = await text('mobile/android/app/src/main/java/dev/roadrushers/prototype/MainActivity.java');
  assert((activity.match(/SplashScreen\.installSplashScreen\(this\)/g) || []).length === 1 && activity.indexOf('SplashScreen.installSplashScreen(this)') < activity.indexOf('super.onCreate(savedInstanceState)'), 'SplashScreen must be installed exactly once before super.onCreate.');
  const theme = await text(`${android}/values/prl_branding.xml`);
  assert(theme.includes('name="postSplashScreenTheme">@style/AppTheme.NoActionBar'), 'Post-splash theme must agree with Capacitor BridgeActivity.');
  assert(theme.includes('#15191e'), 'Native background color changed.');
  assert(JSON.parse(await text('mobile/capacitor.config.json')).backgroundColor === '#15191e', 'Capacitor background differs from native launch.');
  const project = await text('mobile/ios/App/App.xcodeproj/project.pbxproj');
  assert((project.match(/ASSETCATALOG_COMPILER_APPICON_NAME = PRLAppIcon;/g) || []).length === 2 && project.includes('PRLLaunchScreen.storyboard in Resources'), 'iOS target branding references are incomplete.');
  assert((await text(`${ios}/Info.plist`)).includes('<string>PRLLaunchScreen</string>'), 'iOS launch storyboard is not selected.');
  return Promise.all(integrationPaths.map(path => fileRecord(path)));
}

async function run() {
  const args = process.argv.slice(2);
  assert(args.length === 0 || args.length === 1 && args[0] === '--verify', 'Usage: node scripts/export-native-branding.mjs [--verify]');
  const sourceRecords = await Promise.all(Object.keys(sources).map(inspectSource));
  if (args[0] === '--verify') {
    const receipt = JSON.parse(await readFile(join(ROOT, RECEIPT), 'utf8'));
    assert(receipt.schema === 'prl.native-branding.v1' && receipt.exports.length === exports.length, 'Wrong export receipt.');
    const outputRecords = await Promise.all(exports.map(inspectExport));
    const integration = await verifyIntegration();
    for (const saved of [...receipt.sources, ...receipt.exports, ...receipt.integration, ...receipt.preservedTemplates]) {
      assert((await fileRecord(saved.path)).sha256 === saved.sha256, `Receipt mismatch: ${saved.path}`);
    }
    assert(receipt.generator.sha256 === (await fileRecord('scripts/export-native-branding.mjs')).sha256, 'Exporter changed since the receipt.');
    console.log(JSON.stringify({ status: 'verified', exports: outputRecords.length, masters: sourceRecords.length,
      integration: integration.length, preservedTemplates: receipt.preservedTemplates.length, receipt: RECEIPT }));
    return;
  }
  const preservedTemplates = await Promise.all(templatePaths.map(path => fileRecord(path))), commands = [];
  const version = spawnSync(SIPS, ['--version'], { encoding: 'utf8' });
  assert(version.status === 0, 'macOS sips is required for deterministic native asset exports.');
  await readFile(PROFILE);
  for (const item of exports) {
    await mkdir(dirname(join(ROOT, item.path)), { recursive: true });
    const args = ['--setProperty', 'format', 'png', '--resampleHeightWidth', String(item.size), String(item.size),
      '--embedProfileIfNone', PROFILE, sources[item.source].path, '--out', item.path];
    const completed = spawnSync(SIPS, args, { cwd: ROOT, encoding: 'utf8' });
    assert(completed.status === 0, `sips export failed: ${item.path}`);
    commands.push({ executable: SIPS, args });
  }
  await writeFile(join(ROOT, `${ios}/Assets.xcassets/PRLAppIcon.appiconset/Contents.json`), JSON.stringify({
    images: [{ filename: 'prl-app-icon-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }],
    info: { author: 'xcode', version: 1 },
  }, null, 2) + '\n');
  const outputs = await Promise.all(exports.map(inspectExport));
  const integration = await verifyIntegration();
  for (const saved of preservedTemplates) assert((await fileRecord(saved.path)).sha256 === saved.sha256, `Template changed: ${saved.path}`);
  for (const kind of Object.keys(sources)) await inspectSource(kind);
  const receipt = {
    schema: 'prl.native-branding.v1', generatedAt: new Date().toISOString(),
    generator: { ...(await fileRecord('scripts/export-native-branding.mjs')), engine: version.stdout.trim(), profile: PROFILE },
    background: '#15191e', nativeInsetPerSide: INSET, adaptiveSafeRadiusFraction: SAFE_RADIUS,
    significantAlphaThreshold: 8,
    limitation: 'Masters are preserved. Low-alpha residual pixels remain; alpha is not claimed perfectly clean. No native build or device verification is represented by this receipt.',
    sources: sourceRecords, exports: outputs, integration, preservedTemplates, commands,
  };
  await writeFile(join(ROOT, RECEIPT), JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'exported', exports: outputs.length, bytes: outputs.reduce((sum, entry) => sum + entry.bytes, 0),
    preservedTemplates: preservedTemplates.length, receipt: RECEIPT }));
}

try { await run(); }
catch (error) { console.error(`Native branding export failed: ${error.message}`); process.exitCode = 1; }
