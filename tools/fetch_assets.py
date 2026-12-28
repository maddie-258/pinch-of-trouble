"""Download the CC0 source assets (Poly Haven) used by the Blender scenes into .cache/ph."""
import json, os, sys, urllib.request, concurrent.futures as cf
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.cache', 'ph')
UA = {'User-Agent': 'pinch-of-trouble-asset-fetch/1.0'}
MODELS = '''seadogs_compass lambis_shell Camera_01 wooden_cutting_board food_apple_01 lemon yellow_onion croissant bananas food_avocado_01 food_lime_01
food_pomegranate_01 sweet_potato potted_plant_04 calathea_orbifolia_01 wooden_bowl_01 wooden_bowl_02 ceramic_vase_01
ceramic_vase_03 jug_01 wooden_spoon tea_set_01 pot_enamel_01 bar_chair_round_01 modern_ceiling_lamp_01 carrot_cake
wine_bottles_01 carved_wooden_elephant vintage_pocket_watch brass_goblets wicker_basket_01 planter_pot_clay
Ukulele_01 cassette_player mantel_clock_01 throw_pillows_01 modern_arm_chair_01 pachira_aquatica_01 ceramic_vase_02 ceramic_vase_04
rubber_duck_toy wooden_stool_01 wicker_basket_02'''.split()
TEX = '''oak_veneer_01 marble_01 white_plaster_02 herringbone_parquet laminate_floor_02 grey_plaster_03 wool_boucle curly_teddy_natural cotton_jersey rough_linen long_white_tiles interior_tiles floor_tiles_06'''.split()
HDRI = {'suburban_garden': '2k', 'golf_course_sunrise': '2k'}

def get(url, headers=UA):
    for i in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=60).read()
        except Exception as e:
            err = e
    raise RuntimeError(f'{url}: {err}')

def save(url, path):
    path = os.path.normpath(path)
    if not path.startswith(os.path.normpath(ROOT)): raise RuntimeError('bad path ' + path)
    if os.path.exists(path): return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = get(url)
    open(path, 'wb').write(data)

def jobs():
    def files(a): return a, json.loads(get(f'https://api.polyhaven.com/files/{a}'))
    with cf.ThreadPoolExecutor(12) as ex:
        for a, d in ex.map(files, MODELS + TEX + list(HDRI)):
            if a in HDRI:
                yield d['hdri'][HDRI[a]]['hdr']['url'], f'{ROOT}/hdri/{a}.hdr'
            elif a in TEX:
                for k in d:
                    kl = k.lower()
                    if kl in ('diffuse', 'rough', 'nor_gl', 'arm') and '2k' in d[k]:
                        yield d[k]['2k']['jpg']['url'], f'{ROOT}/tex/{a}/{kl}.jpg'
            else:
                g = d['gltf']['1k']['gltf']
                yield g['url'], f'{ROOT}/models/{a}/{a}.gltf'
                for rel, f in g['include'].items():
                    yield f['url'], f'{ROOT}/models/{a}/{rel}'

if __name__ == '__main__':
    js = list(jobs())
    with cf.ThreadPoolExecutor(16) as ex:
        list(ex.map(lambda j: save(*j), js))
    print(len(js), 'files ok')
