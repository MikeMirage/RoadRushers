#!/usr/bin/env python3
"""Build a local test APK with the previously installed SDK; no downloads or paid services."""
import hashlib
import argparse
import json
import os
from pathlib import Path
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parent.parent
HOST = ROOT / 'android-prototype'
SDK = ROOT / 'artifacts/android-toolchain/android-sdk'
JAVA = ROOT / 'artifacts/android-toolchain/jdk-17/Contents/Home'
WEB = ROOT / 'artifacts/android-release-work/player-web'
OUT = ROOT / 'artifacts/android-release-work/apk'
KEY = ROOT / 'artifacts/android-toolchain/debug-signing/prl-debug.p12'
TOOLS = SDK / 'build-tools/36.0.0'
ANDROID = SDK / 'platforms/android-36/android.jar'
ENV = dict(os.environ, JAVA_HOME=str(JAVA), PATH=str(JAVA / 'bin') + os.pathsep + os.environ['PATH'])


def run(*args):
    subprocess.run([str(a) for a in args], env=ENV, check=True)


def sha(path):
    with path.open('rb') as stream:
        return stream_sha(stream)


def stream_sha(stream):
    digest = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b''):
        digest.update(chunk)
    return digest.hexdigest()


def main():
    global OUT, WEB
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=OUT)
    parser.add_argument('--web', type=Path, default=WEB)
    args = parser.parse_args()
    OUT = args.out.resolve()
    WEB = args.web.resolve()
    if not (WEB / 'index.html').is_file() or '/RoadRushers/assets/' in (WEB / 'index.html').read_text():
        raise SystemExit('A root-base player-web build is required.')
    if OUT.exists():
        raise SystemExit('Output already exists; preserve it and choose a fresh build workspace.')
    OUT.mkdir(parents=True)
    classes = OUT / 'classes'
    classes.mkdir()
    dex = OUT / 'dex'
    dex.mkdir()
    run(JAVA / 'bin/javac', '-source', '8', '-target', '8', '-bootclasspath',
        str(ANDROID) + os.pathsep + str(TOOLS / 'core-lambda-stubs.jar'),
        '-d', classes, HOST / 'MainActivity.java')
    test_classes = OUT / 'test-classes'
    test_classes.mkdir()
    run(JAVA / 'bin/javac', '-cp', str(classes) + os.pathsep + str(ANDROID),
        '-d', test_classes, HOST / 'HostChecks.java')
    run(JAVA / 'bin/java', '-cp', os.pathsep.join(map(str, [test_classes, classes, ANDROID])),
        'dev.pocketracingleague.offline.HostChecks')
    run(TOOLS / 'd8', '--min-api', '26', '--lib', ANDROID, '--output', dex, *sorted(classes.rglob('*.class')))
    unsigned = OUT / 'unsigned.apk'
    run(TOOLS / 'aapt2', 'link', '-I', ANDROID, '--manifest', HOST / 'AndroidManifest.xml',
        '-A', WEB, '-0', '', '-o', unsigned)
    with zipfile.ZipFile(unsigned, 'a', compression=zipfile.ZIP_DEFLATED) as apk:
        apk.write(dex / 'classes.dex', 'classes.dex')
    aligned = OUT / 'aligned.apk'
    run(TOOLS / 'zipalign', '-f', '-P', '16', '4', unsigned, aligned)
    KEY.parent.mkdir(parents=True, exist_ok=True)
    if not KEY.exists():
        # Public default Android debug password; never use this key for a store release.
        run(JAVA / 'bin/keytool', '-genkeypair', '-keystore', KEY, '-storepass', 'android',
            '-keypass', 'android', '-alias', 'androiddebugkey', '-keyalg', 'RSA', '-keysize', '2048',
            '-validity', '3650', '-dname', 'CN=PRL Local Debug,O=Development,C=XX')
        KEY.chmod(0o600)
    final = OUT / 'prl-offline-debug.apk'
    run(TOOLS / 'apksigner', 'sign', '--ks', KEY, '--ks-pass', 'pass:android',
        '--ks-key-alias', 'androiddebugkey', '--out', final, aligned)
    run(TOOLS / 'apksigner', 'verify', '--verbose', '--print-certs', final)
    run(TOOLS / 'zipalign', '-c', '-P', '16', '4', final)
    files = sorted(p for p in WEB.rglob('*') if p.is_file())
    with zipfile.ZipFile(final) as apk:
        expected = {'assets/' + str(p.relative_to(WEB)) for p in files}
        actual = {name for name in apk.namelist() if name.startswith('assets/')}
        assert expected == actual, 'Bundled asset list differs'
        for file in files:
            name = 'assets/' + str(file.relative_to(WEB))
            with apk.open(name) as stream:
                assert stream_sha(stream) == sha(file), name
            assert apk.getinfo(name).compress_type == zipfile.ZIP_STORED, name
        assert 'classes.dex' in apk.namelist()
    music = sorted(WEB.glob('audio/suno/ready/*.mp3'))
    assert len(music) == 9, 'Nine prepared music tracks must remain'
    result = {'apk': str(final), 'bytes': final.stat().st_size, 'sha256': sha(final),
              'assetFiles': len(files), 'assetBytes': sum(p.stat().st_size for p in files),
              'allAssetHashesMatch': True, 'musicMp3Count': len(music),
              'signatureVerified': True, 'alignmentVerified': True,
              'signing': 'local debug only', 'applicationId': 'dev.pocketracingleague.offline',
              'deviceInstall': 'pending', 'physicalOfflineFlow': 'pending',
              'playTest': 'pending', 'publicRelease': 'pending',
              'sources': {str(p.relative_to(ROOT)): sha(p) for p in sorted(HOST.glob('*')) if p.is_file()}}
    (OUT / 'verification.json').write_text(json.dumps(result, indent=2) + '\n')
    # Remove only the intermediate APKs created above after final verification.
    unsigned.unlink()
    aligned.unlink()
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
