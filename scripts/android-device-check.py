#!/usr/bin/env python3
"""Capture Android test readiness without installing, launching or erasing anything.

Usage: python3 scripts/android-device-check.py --out NEW_EVIDENCE_DIRECTORY [--serial SERIAL]
The generated checklist requires a tester; enumeration cannot approve a game gate.
"""
import argparse
import datetime
import hashlib
import json
import os
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
PACKAGE = 'dev.pocketracingleague.offline'


def fingerprint(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--serial')
    args = parser.parse_args()
    if args.out.exists():
        parser.error('--out must be a new directory; previous evidence is preserved')
    expected = json.loads((ROOT / 'artifacts/android-release-work/apk/verification.json').read_text())
    apk = Path(expected['apk'])
    actual_hash = fingerprint(apk)
    if actual_hash != expected['sha256'] or expected['applicationId'] != PACKAGE:
        parser.error('APK differs from the verified native test candidate')
    args.out.mkdir(parents=True)
    adb = ROOT / 'artifacts/android-toolchain/android-sdk/platform-tools/adb'
    env = dict(os.environ, ANDROID_USER_HOME=str(ROOT / 'artifacts/android-toolchain/android-user'),
               ADB_VENDOR_KEYS=str(ROOT / 'artifacts/android-toolchain/android-user'))
    # A dedicated local server avoids interfering with an existing development session.
    base = [str(adb), '-P', '5047']
    commands = []

    def run(*parts):
        result = subprocess.run(base + list(parts), env=env, capture_output=True, text=True, timeout=25)
        commands.append({'arguments': list(parts), 'returncode': result.returncode,
                         'stdout': result.stdout, 'stderr': result.stderr})
        return result

    record = {'atBangkok': datetime.datetime.now(ZoneInfo('Asia/Bangkok')).isoformat(),
              'apkSha256': actual_hash, 'apk': str(apk), 'package': PACKAGE,
              'status': 'probe_pending', 'device': None, 'physicalExecution': 'not_run',
              'playTest': 'pending', 'publicRelease': 'pending', 'commands': commands}
    cases = [
        ('NATIVE-01', 'Arranque sin conexión', 'En un perfil de pruebas, activar modo avión manualmente y comprobar también Wi-Fi apagado. Abrir PRL y llegar a una carrera; registrar pantalla y errores.'),
        ('NATIVE-02', 'Control y cámara', 'Completar una vuelta, girar a ambos lados, frenar y soltar cada dedo. Comprobar cancelación multitáctil, encuadre y zonas seguras en ambas orientaciones.'),
        ('NATIVE-03', 'Recompensa y mejora', 'Registrar saldo antes y después de terminar una carrera, cobrar una sola recompensa y mejorar un coche elegible. Si faltan cartas o moneda, registrar el bloqueo sin alterar el guardado.'),
        ('NATIVE-04', 'Siguiente carrera', 'Desde los resultados identificar y abrir la siguiente competición de las nueve ligas existentes. Registrar si se entiende sin ayuda.'),
        ('NATIVE-05', 'Persistencia', 'Anotar saldo, nivel del coche y liga; cerrar la aplicación y reabrir sin red. Comprobar que el progreso se conserva y no se repite la recompensa.'),
        ('NATIVE-06', 'Pausa y audio', 'Enviar al fondo 30 segundos durante cuenta atrás y carrera; bloquear y desbloquear. Comprobar pausa, ausencia de salto temporal, controles liberados y audio silenciado en segundo plano.'),
        ('NATIVE-07', 'Estabilidad', 'Jugar tres carreras consecutivas. Registrar cierres, recursos ausentes, temperatura y caídas de rendimiento; guardar vídeo y logs de la aplicación.'),
    ]
    record['humanChecklist'] = [{'id': key, 'area': title, 'steps': steps, 'result': 'not_run',
                                'observed': None, 'evidencePaths': []} for key, title, steps in cases]
    record['preconditions'] = ['Usar perfil de pruebas; no borrar progreso personal.',
        'La instalación y el arranque se ejecutan en una tarea aparte, después de seleccionar el dispositivo.',
        'Registrar tester, modelo, SO, WebView, orientación y condiciones de energía.',
        'Un emulador no acredita tacto, rendimiento físico ni aceptación de conducción.',
        'Miquel aprueba los gates; este script solo captura evidencia técnica.']
    try:
        result = run('devices', '-l')
        devices = []
        for line in result.stdout.splitlines():
            parts = line.split()
            if len(parts) >= 2 and not line.startswith(('List of devices', '*')):
                devices.append({'serial': parts[0], 'state': parts[1]})
        record['devices'] = devices
        if result.returncode:
            record['status'] = 'adb_failed'
        elif args.serial and not any(d['serial'] == args.serial for d in devices):
            record['status'] = 'requested_device_missing'
        elif not devices:
            record['status'] = 'no_device_connected'
        elif len(devices) > 1 and not args.serial:
            record['status'] = 'explicit_device_selection_required'
        else:
            device = next(d for d in devices if not args.serial or d['serial'] == args.serial)
            record['device'] = dict(device)
            if device['state'] != 'device':
                record['status'] = 'device_not_authorized_or_offline'
            else:
                serial = device['serial']
                properties = {}
                for name in ['ro.product.model', 'ro.build.version.release', 'ro.build.version.sdk', 'ro.kernel.qemu']:
                    response = run('-s', serial, 'shell', 'getprop', name)
                    properties[name] = response.stdout.strip() if response.returncode == 0 else None
                record['device']['properties'] = properties
                record['device']['kind'] = ('emulator' if serial.startswith('emulator-') or properties['ro.kernel.qemu'] == '1'
                                            else 'physical_candidate')
                webview = run('-s', serial, 'shell', 'dumpsys', 'webviewupdate')
                (args.out / 'webview.txt').write_text(webview.stdout + webview.stderr)
                package = run('-s', serial, 'shell', 'pm', 'path', PACKAGE)
                record['device']['packageInstalled'] = package.returncode == 0 and package.stdout.startswith('package:')
                record['status'] = ('device_metadata_captured' if all(properties[n] for n in
                    ['ro.product.model', 'ro.build.version.release', 'ro.build.version.sdk']) else 'device_metadata_incomplete')
    except (OSError, subprocess.TimeoutExpired) as error:
        record['status'] = 'probe_error'
        record['error'] = str(error)
    finally:
        try:
            stopped = run('kill-server')
            record['privateServerStopReturncode'] = stopped.returncode
        except (OSError, subprocess.TimeoutExpired) as error:
            record['privateServerStopError'] = str(error)
        (args.out / 'readiness.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'status': record['status'], 'evidence': str(args.out / 'readiness.json'),
                      'physicalExecution': 'not_run'}, ensure_ascii=False))
    return 1 if record['status'] in ['adb_failed', 'probe_error'] else 0


if __name__ == '__main__':
    raise SystemExit(main())
