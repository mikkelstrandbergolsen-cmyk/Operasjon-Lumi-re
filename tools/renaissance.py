"""Lokal utvikling uten endringer i index.html eller eksisterende test.html."""
import argparse
import importlib.util
import json
import platform
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.renaissance'
PUBLIC = CACHE / 'public'
PYTHON = [sys.executable, '-X', 'utf8']
PORT = 8787


def run(*args, cwd=ROOT):
    subprocess.run([*PYTHON, *args], cwd=cwd, check=True)


def build():
    PUBLIC.mkdir(parents=True, exist_ok=True)
    run('tools/build.py', '.renaissance/public/test.html', '--local')


def check():
    print(platform.platform(), sys.version)
    for tool in ('git', 'node', 'blender', 'chrome', 'msedge'):
        print(tool, shutil.which(tool) or 'ikke i PATH')
    for mod in ('playwright', 'numpy', 'shapely', 'tifffile', 'PIL'):
        print(mod, bool(importlib.util.find_spec(mod)))
    if sys.platform == 'win32':
        subprocess.run(['powershell.exe', '-NoProfile', '-Command',
                        'Get-CimInstance Win32_VideoController | Format-List Name,DriverVersion; '
                        'Get-CimInstance Win32_Processor | Format-List Name; '
                        'Get-CimInstance Win32_ComputerSystem | Format-List TotalPhysicalMemory; '
                        'Get-Volume -DriveLetter ($env:SystemDrive[0]) | Format-List Size,SizeRemaining'],
                       check=True)


def tests():
    build()
    work = CACHE / 'tests'
    (work / 'tests' / 'shots').mkdir(parents=True, exist_ok=True)
    shutil.copyfile(PUBLIC / 'test.html', work / 'test.html')
    failures = []
    for name in ['csp_check', 'geo_check', 'playthrough', 'heat_check', 'side_check', 'audit']:
        script = work / 'tests' / (name + '.py')
        shutil.copyfile(ROOT / 'tests' / script.name, script)
        args = [str(CACHE / 'audit')] if name == 'audit' else []
        print(name, flush=True)
        log = CACHE / (name + '.log')
        with log.open('wb') as f:
            subprocess.run([*PYTHON, '-u', str(script), *args], cwd=work, stdout=f,
                           stderr=subprocess.STDOUT, check=True)
        content = log.read_text(encoding='utf-8')
        for marker in {'csp_check': ['AV.ready = True'], 'geo_check': ['STOPP OK', 'TERRENG OK'],
                       'playthrough': ['FERDIG']}.get(name, []):
            if marker not in content:
                raise RuntimeError(f'{name} mangler {marker}')
        if 'PAGEERR' in content or (name == 'heat_check' and not content.rstrip().endswith('[]')):
            failures.append(name)
        if name == 'side_check':
            done = re.findall(r'^s(\d+) ok \{"done":true', content, re.M)
            if set(done) != set(map(str, range(1, 13))):
                failures.append(name)
        if name == 'audit':
            result = json.loads((CACHE / 'audit' / 'rapport.json').read_text(encoding='utf-8'))
            if len(result) != 4 or any(r['errors'] for r in result.values()):
                raise RuntimeError('Kontroller audit/rapport.json')
    if failures:
        raise SystemExit('Kontroller loggene for ' + ', '.join(failures))
    print('Sjekk også tilstandene i heat_check.log og side_check.log.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['check', 'build', 'serve', 'test', 'bench'])
    action = parser.parse_args().action
    if action == 'check':
        check()
    elif action == 'test':
        tests()
    elif action == 'bench':
        from urllib.request import urlopen
        url = f'http://127.0.0.1:{PORT}/test.html'
        with urlopen(url, timeout=10) as response:
            if response.read() != (PUBLIC / 'test.html').read_bytes():
                raise SystemExit('En annen versjon svarer på port 8787.')
        run('tests/visuell.py', '--baseline', 'high')
        gpu = json.loads((CACHE / 'gpu.json').read_text(encoding='utf-8'))
        adapter = gpu['gpu'].lower()
        if any(x in adapter for x in ('swiftshader', 'llvmpipe', 'basic render', 'warp')):
            raise SystemExit('Programvarerendering. Kontroller grafikkdriver og nettleser.')
        if sys.platform == 'win32' and '7900 xtx' not in adapter:
            raise SystemExit('RX 7900 XTX er ikke bekreftet. Se gpu.json og chrome://gpu.')
        print('WebGL-renderer', gpu['gpu'])
    else:
        build()
        if action == 'serve':
            print(f'http://127.0.0.1:{PORT}/test.html', flush=True)
            run('-m', 'http.server', str(PORT), '--bind', '127.0.0.1', cwd=PUBLIC)
