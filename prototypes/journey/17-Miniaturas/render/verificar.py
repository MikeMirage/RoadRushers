"""Comprueba las imágenes ya codificadas. Solo lectura."""
from pathlib import Path
import json
from PIL import Image
ROOT=Path(__file__).resolve().parent
poses=['portada','ataque','recta','fuga','vertice','horquilla','salida','pole']
hd_ids=['fairwind','gold992','neun','kaze240','borough']
records=json.loads((ROOT/'qa.json').read_text())
catalog={d['id']:d for d in records}
assert len(records)==len(catalog)==104
for i,paint in enumerate(('#327d9c','#c44a32','#61913b')):
    d=catalog[f'fairwind-r{i}']
    assert d['paint']==paint and d['chassis']=='s15'
assert catalog['gold992']['skin']=='c992-racing-vektor'
assert catalog['neun']['paint']=='#1065df'
for hd,ids in ((False,catalog),(True,hd_ids)):
    base=ROOT/'hd' if hd else ROOT
    W,H=(902,545) if hd else (328,198)
    min_border=999
    max_shift=0.0
    n=size=0
    for car in ids:
        folder=base/car
        data=json.loads((folder/'qa.json').read_text())
        assert [f['pose'] for f in data['frames']]==poses
        unique=set()
        for j,frame in enumerate(data['frames']):
            path=folder/(frame['pose']+'.webp')
            assert frame['bytes']==path.stat().st_size
            unique.add(path.read_bytes())
            size+=frame['bytes']
            with Image.open(path) as im:
                assert im.format=='WEBP' and im.size==(W,H) and im.mode=='RGBA', path
                alpha=im.getchannel('A')
                assert alpha.getextrema()==(0,255),path
                L,T,R,B=alpha.getbbox()
                assert [L,T,R-1,B-1]==frame['box'],path
                border=min(L,T,W-R,H-B)
                min_border=min(min_border,border)
                assert border>1 and frame['sourceBorder']>1,path
                assert max((R-L)/W,(B-T)/H)>.90,path
                if hd:
                    ref=catalog[car]['frames'][j]['box']
                    shift=max(abs(p/(W if i%2==0 else H)-ref[i]/(328 if i%2==0 else 198)) for i,p in enumerate(frame['box']))
                    max_shift=max(max_shift,shift)
            n+=1
        assert len(unique)==8,car
    print(f'{n} WebP {W} × {H} con transparencia, {size} bytes, margen mínimo {min_border}px, diferencia máxima entre bordes normalizados {max_shift:.3%}')
