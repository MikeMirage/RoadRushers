# Racha de acceso y diarias

**En D365, acceder cada día sin correr da derecho a 2.762 cartas.** Equivalen al 34,89 % de las 7.916 necesarias antes de regalos. Con tres tandas diarias sube a 7.142 cartas, el 90,22 %. La racha por sí sola aporta el 65,42 % de las cartas del jugador de una tanda diaria. Si queremos que correr pese más que entrar, probaría trasladar parte de los sobres de acceso a la primera tanda antes de subir requisitos.

[Quince escenarios](Racha.csv) · [Capacidad de las nueve zonas](Racha-zonas.csv) · [Cálculo](racha.mjs) · [Pruebas](racha.test.mjs)

## Acumulado sin gastos

| Día | CR por acceso | Small / Big por acceso | Cartas con 0 tandas | Cartas con 1 tanda al día | Cartas con 3 tandas al día |
|---|---:|---:|---:|---:|---:|
| 7 | 700 | 1 / 0 | 4 | 32 | 88 |
| 15 | 2.176 | 8 / 1 | 62 | 122 | 242 |
| 30 | 5.116 | 21 / 3 | 174 | 294 | 534 |
| 90 | 19.126 | 73 / 11 | 622 | 982 | 1.702 |
| 365 | 129.401 | 308 / 51 | 2.762 | 4.222 | 7.142 |

En este prototipo cada acceso cobrado suma además 10 XP. Desde D7 se añade una gema diaria y desde D15 se dan dos en total por día. Con 365 cobros son 3.650 XP y 710 gemas solo por la racha. En D7 son 70 XP y 1 gema, en D15 son 150 XP y 10 gemas, en D30 son 300 XP y 40 gemas, y en D90 son 900 XP y 160 gemas. Estas cantidades están incluidas en el CSV.

Se asume que se recoge cada bono y se termina siempre el número asignado de tandas. La demo permite sumar 280 CR y 200 XP por tanda sin ganar. Incluyendo esas carreras, los saldos brutos anuales son 129.401, 231.601 y 436.001 CR respectivamente. El CSV separa ambas fuentes. Se excluyen cartera inicial, victorias, Pase, copas, torneos, anuncios, tienda y gastos.

## El primer límite es la zona disponible

Club admite **280 cartas** entre cuatro coches. En el ejemplo de la demo, el Silver S15 ya pertenece al piloto y tiene 12 cartas, de modo que admite otras 48 para mejoras. El Kaze 240 del día 15 añade capacidad para 60 cartas aun con Montaña cerrada, porque la tienda admite modelos propios. Solo con Club y esos coches, la capacidad teórica pasa de 328 a 388. Se supera por primera vez en **D58, D39 y D23** para 0, 1 y 3 tandas diarias. En D30, con tres tandas, al menos 146 cartas exceden esa capacidad.

La cifra es un techo de utilidad. Un Big necesita tres modelos distintos que puedan recibir diez cartas cada uno. Puede quedar pendiente antes de alcanzar el límite agregado. Los cálculos no simulan aperturas, repeticiones, desbloqueos ni asignación por coche. El CSV de zonas muestra hasta dónde habría que abrir el catálogo para que cupiesen las cartas en teoría. La XP por sí sola no abre otra zona. Conservaría los sobres pendientes y mostraría el próximo requisito de apertura.

## Fórmulas y alcance

- Los primeros siete accesos dan 60, 70, 80, 90, 100, 120 y 180 CR. Para el día D desde D7, con `k = D − 7`, los CR de acceso acumulados son `700 + 180k + k(k + 1)/2`. En D365 el pago diario alcanza 538 CR.
- Desde D7 se concede un sobre al día. El Big de tres grupos de diez sustituye al Small de cuatro en D15 y cada múltiplo de siete desde D21. Si `B = indicador(D ≥ 15) + máx(0, suelo(D/7) − 2)` y `T` son las tandas diarias, las cartas acumuladas son `4 × (máx(0, D − 6) + DT) + 26B`.
- El Kaze se regala una vez en D15. Ahorra 20 cartas de adquisición si faltaba el coche y no se contabiliza como cartas emitidas. El escenario parte sin Kaze. Si ya se posee, la interfaz concede 20 cartas de mejora en su lugar. La referencia de [Garaje](../02-Garaje/comparativa.csv) mantiene 2.360 cartas de adquisición y 5.556 de rendimiento. Las proporciones expresan presión de emisión, sin estimar porcentaje de colección completada ni retención.
- Las zonas y el contenido de los sobres proceden de [Tienda](../07-Tienda/catalogo.json). Ejecutar `node racha.mjs --comprobar` y `node --test racha.test.mjs` desde esta carpeta para verificar los CSV y los escenarios.
