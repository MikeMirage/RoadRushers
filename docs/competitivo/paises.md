# Sugerencia local de país para Reto mundial

`countryAt({longitude,latitude,accuracy})` de [countries.js](../../web/daily/countries.js) calcula una sugerencia en el dispositivo. Usa grados y precisión horizontal en metros. Entrega solo `zones` y `labels`, ambos vacíos si hay duda. La función carece de solicitudes de red y de persistencia. El código de interfaz debe solicitar permiso antes de consultar el GPS, mostrar la sugerencia y enviar solo los códigos de los ámbitos aceptados. Conviene cargar el módulo bajo demanda cuando falle la cobertura más específica.

## Fuente y alcance

Cartografía de [Natural Earth, Admin 0 Countries 1:10m](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/), versión 5.1.1 con recortes de lagos, modificada y simplificada. [Datos de dominio público](https://www.naturalearthdata.com/about/terms-of-use/). La geometría representa los límites de facto de esta edición. Se incluyen 230 países y territorios con nombre en español, código de dos letras y continente asignable. Se usa ISO_A2_EH, incluidas Francia y Noruega. Se descartan las demás entradas sin ISO_A2 y las que Natural Earth clasifica como océano abierto.

El continente se asigna a la entidad completa según Natural Earth. En países transcontinentales o con territorios de ultramar puede diferir del continente físico. La pertenencia a la UE se decide por código de país con la [lista de los 27 miembros](https://european-union.europa.eu/principles-countries-history/eu-countries_es). Chipre, por ejemplo, obtiene AS y UE. Esta regla de juego no acredita residencia ni determina el régimen jurídico de un territorio.

## Cuándo se descarta la posición

Se exige precisión positiva de hasta 5 km y latitud absoluta de hasta 85°. Se descartan el entorno del antimeridiano, puntos sin coincidencia, polígonos solapados y posiciones a menos de la precisión declarada más 1.250 m de cualquier borde representado. El cálculo usa un plano local con el ancho del grado de longitud reducido hacia el polo. Cada anillo conserva su cierre y los huecos se resuelven por paridad.

La simplificación Douglas-Peucker tolera 0,008° y la cuantización redondea a 0,001°. El margen deja espacio para ambos errores. Es una heurística. El mapa original puede omitir agua interior, islotes o límites y tampoco refleja todos los cambios posteriores a su edición. Muchas costas, islas pequeñas y microestados quedarán sin sugerencia. Se debe mantener el ámbito mundial disponible.

## Regeneración

Desde la raíz, con Python 3 y su biblioteca estándar, ejecutar el bloque extraído de esta guía. Descarga el archivo de Natural Earth y verifica su SHA-256 antes de procesarlo. Para regenerar sin red, sustituir `python3 -` por `python3 - /ruta/al/archivo.zip`.

```sh
sed -n '/^```python$/,/^```$/p' docs/competitivo/paises.md | sed '1d;$d' | python3 -
node --test tests/daily-countries.test.js
```

El [resultado](../../web/daily/countries.json) ocupa 784.398 bytes, unos 539 kB con gzip. La huella SHA-256 de esta edición es `fbf4044ae1299e50986f87ea3e250a956efa415c9b8cbd80179858432c8ba1b8`. Cada fila contiene país, continente, nombre y anillos separados por puntos. Los vértices se guardan como diferencias de longitud y latitud en milésimas de grado con signo codificado en el bit inferior y grupos de cinco bits por carácter.

```python
from zipfile import ZipFile
from struct import unpack_from
from pathlib import Path
from io import BytesIO
from hashlib import sha256
from urllib.request import urlopen
import sys
url='https://naturalearth.s3.amazonaws.com/5.1.1/10m_cultural/ne_10m_admin_0_countries_lakes.zip'
raw=Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urlopen(url, timeout=60).read()
if sha256(raw).hexdigest()!='3f1596b05b4a19bd97f3a54731497cffbb4dbed4cda494084e73dd6dd3d37264':
    raise ValueError('Archivo distinto al revisado')
z=ZipFile(BytesIO(raw))
def data(ext): return z.read('ne_10m_admin_0_countries_lakes.'+ext)
db=data('dbf')
n,offset,size=unpack_from('<IHH',db,4)
fields=[(db[i:i+11].split(b'\0')[0].decode(),db[i+16]) for i in range(32,offset-1,32)]
def record(index):
    a=offset+index*size+1
    r={}
    for name,length in fields:
        r[name]=db[a:a+length].decode().strip('\0 ')
        a+=length
    return r
from struct import iter_unpack
import json
def simplify(ring):
    # Douglas-Peucker con distancia a segmento, incluido el caso de cierre.
    keep={0,len(ring)-1}
    todo=[(0,len(ring)-1)]
    while todo:
        a,b=todo.pop()
        x,y=ring[a]
        u,v=ring[b][0]-x,ring[b][1]-y
        den=u*u+v*v or 1
        worst,index=.008**2,None
        for i in range(a+1,b):
            dx,dy=ring[i][0]-x,ring[i][1]-y
            t=max(0,min(1,(dx*u+dy*v)/den))
            err=(dx-u*t)**2+(dy-v*t)**2
            if err>worst: worst,index=err,i
        if index:
            keep.add(index)
            todo.extend(((a,index),(index,b)))
    return [ring[i] for i in sorted(keep)[:-1]]
def encode(n):
    n=n*2 if n>=0 else -n*2-1
    s=''
    while n>=32:
        s+=chr(95+n%32)
        n//=32
    return s+chr(63+n)

continents={'Europe':'EU','Asia':'AS','Africa':'AF','North America':'NA',
            'South America':'SA','Oceania':'OC','Antarctica':'AN'}
shp=data('shp')
pos=100
result=[]
for index in range(n):
    row=record(index)
    code=row['ISO_A2_EH']
    words=unpack_from('>I',shp,pos+4)[0]
    shape=shp[pos+8:pos+8+2*words]
    pos+=8+2*words
    continent=continents.get(row['CONTINENT'])
    if not continent or len(code)!=2: continue
    if row['ISO_A2']=='-99' and code not in ('FR','NO'): continue
    assert unpack_from('<I',shape)[0]==5
    k,count=unpack_from('<II',shape,36)
    parts=list(unpack_from('<%dI'%k,shape,44))+[count]
    points=list(iter_unpack('<dd',shape[44+4*k:]))
    rings=[]
    for a,b in zip(parts,parts[1:]):
        ring=simplify(points[a:b])
        last=[0,0]
        chunks=[]
        for point in ring:
            for i,angle in enumerate(point):
                value=round(angle*1000)
                chunks.append(encode(value-last[i]))
                last[i]=value
        rings.append(''.join(chunks))
    result.append([code,continent,row['NAME_ES'],'.'.join(rings)])
assert len(result)==len(set(row[0] for row in result))==230
Path('web/daily/countries.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
```
