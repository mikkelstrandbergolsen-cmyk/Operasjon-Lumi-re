"""Bygger hele spillet til én fil.
Bruk (fra prosjektmappa):  python3 tools/build.py index.html          -> three.js fra CDN (for GitHub Pages)
                           python3 tools/build.py test.html --local  -> alt bakt inn (fungerer uten nett)"""
import sys, json, base64, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = lambda *a: os.path.join(R, *a)
out = sys.argv[1] if len(sys.argv) > 1 else 'index.html'; local = '--local' in sys.argv
three = ('<script>' + open(p('vendor/three/three.min.js'), encoding='utf-8').read() + '</script>') if local else \
        '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
av = {k: base64.b64encode(open(p('assets', f), 'rb').read()).decode() for k, f in [('man', 'ubc_m.glb'), ('woman', 'ubc_f.glb'), ('anims', 'anims.glb')]}
for k, v in json.load(open(p('assets', 'ubc_skin.json'), encoding='utf-8')).items(): av['skin_' + k] = v  # mørk hudtekstur (JPEG)
s = three
gl = open(p('vendor/three/GLTFLoader.js'), encoding='utf-8').read()
old_blob = '''					isObjectURL = true;
					const blob = new Blob( [ bufferView ], {
						type: source.mimeType
					} );
					sourceURI = URL.createObjectURL( blob );
					return sourceURI;'''
assert old_blob in gl
gl = gl.replace(old_blob, '''					isObjectURL = false;
					const blob = new Blob( [ bufferView ], { type: source.mimeType } );
					return new Promise( function ( ok, no ) { const fr = new FileReader(); fr.onload = function () { sourceURI = fr.result; ok( sourceURI ); }; fr.onerror = no; fr.readAsDataURL( blob ); } );''')
gl = gl.replace("if ( typeof createImageBitmap !== 'undefined' && /Firefox/.test( navigator.userAgent ) === false ) {", "if ( false ) {")
s += '\n<script>' + gl + '\n' + open(p('vendor/three/SkeletonUtils.js'), encoding='utf-8').read() + '</script>'
s += '\n<script>' + '\n'.join(open(p('vendor/three/post', f + '.js'), encoding='utf-8').read() for f in ['CopyShader', 'EffectComposer', 'RenderPass', 'ShaderPass']) + '</script>'
s += '\n<script>const AV3_DATA = ' + json.dumps(av) + ';</script>'
lm = {f[:-4]: base64.b64encode(open(p('assets', 'landmarks', f), 'rb').read()).decode() for f in sorted(os.listdir(p('assets', 'landmarks'))) if f.endswith('.glb')}
s += '\n<script>const LM_DATA = ' + json.dumps(lm) + ';</script>'
# regioner: byen (Kvadraturen/Odderøya) og Flekkerøya (akt 2). Samme origo; lk-fri-region i localStorage velger hvilken som bygges.
# engangskopi av lagringer fra kasino-utgaven (lk-*) til lk-fri-*, så spillere på den gamle lenken beholder fremdriften
s += '\n<script>try { if (!localStorage.getItem("lk-fri-migr")) { if (!localStorage.getItem("lk-fri-save") && !localStorage.getItem("lk-fri-look")) for (const k of Object.keys(localStorage)) if (k.startsWith("lk-") && !k.startsWith("lk-fri-")) localStorage.setItem("lk-fri-" + k.slice(3), localStorage.getItem(k)); localStorage.setItem("lk-fri-migr", "1"); } } catch (e) {}</script>'
s += '\n<script>const REGION = (() => { try { return localStorage.getItem("lk-fri-region") === "flekk" ? "flekk" : "by"; } catch (e) { return "by"; } })();'
s += '\nconst CITY_BY = ' + open(p('data/city.json'), encoding='utf-8').read() + ';'
s += '\nconst CITY_FLEKK = ' + open(p('data/flekk.json'), encoding='utf-8').read() + ';'
s += '\nconst CITY = REGION === "flekk" ? CITY_FLEKK : CITY_BY;</script>'
tr = lambda suf: ('{ meta: ' + open(p('data/terrain' + suf + '.json'), encoding='utf-8').read() + ', png: "' + base64.b64encode(open(p('data/terrain' + suf + '.png'), 'rb').read()).decode() + '" }')
s += '\n<script>const TERR_ALL = { by: ' + tr('') + ', flekk: ' + tr('_flekk') + ' }; const TERR_META = TERR_ALL[REGION].meta, TERR_PNG = TERR_ALL[REGION].png;</script>'
# teksturer fra assets/textures som motoren bruker direkte (Poly Haven, CC0), som data-URL-er
s += '\n<script>const TEXJ = {' + ','.join(n + ': "data:image/jpeg;base64,' + base64.b64encode(open(p('assets', 'textures', n + '.jpg'), 'rb').read()).decode() + '"' for n in ['asfalt_farge', 'asfalt_normal', 'berg_farge']) + '};</script>'
s += '\n<script>const KYST = '+open(p('assets','kyst.json'), encoding='utf-8').read()+';</script>'
for f in ['engine.js' ,'geometry.js', 'landmarks.js', 'actors.js', 'life.js', 'story.js', 'home.js', 'casino.js', 'drive.js', 'audio.js', 'season.js', 'street.js', 'post.js', 'lobby.js', 'main.js', 'phone.js', 'homelife.js', 'shop.js', 'people.js', 'lore.js', 'side.js', 'heat.js', 'region.js','kyst.js']: s += '\n<script>\n' + open(p('src', f), encoding='utf-8').read() + '\n</script>'
h = open(p('src/page.html'), encoding='utf-8').read().replace('<!--SCRIPTS-->', s)
if local:
    h = h.replace('<head>', '<head>\n<link rel="icon" href="data:,">', 1)
open(p(out), 'w', encoding='utf-8', newline='\n').write(h); print(out, len(h))
