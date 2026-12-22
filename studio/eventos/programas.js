// Partitura en segundos. Las cifras de las pantallas son ejemplos de realización.
// El ensayo no lee partidas ni crea marcas de competición.
export const VUELTAS_FANTASMA = 10
const toma = (inicio, plano, nombre, accion, panel) => ({inicio,plano,nombre,accion,panel})
const cierre = (movimiento, texto, mejor, otro, etiquetas=['A favor','En contra']) =>
  ({movimiento,texto,mejor,otro,etiquetas})
const programa = (id, grupo, nombre, regla, color, coches, señal, duracion, sonido, tomas, meta) =>
  ({id,grupo,nombre,regla,color,coches,señal,duracion,sonido,tomas,meta})
const solo='Contra el reloj', pista='En pista', copa='Campeonato', historia='Primeros pasos'
const hielo='#57eaff', azul='#379aff', oro='#ffc154', rojo='#ff364f', lila='#bc9aff'
export const eventos=[
  programa('fantasma',solo,'Fantasma','Tú y tu mejor vuelta · Sin contacto · Máximo '+VUELTAS_FANTASMA+' vueltas',
    hielo,1,'Pulso de luz',11.4,
    'El eco de tu motor se recompone con los cubos. Cuando encaja el último, entra el motor real, seco y cercano.',[
      toma(0,'led','La marca','Las dos trazadas forman el logo PRL. Una pasada de luz descubre el nombre y el récord, que quedan quietos en la LED.',['RÉCORD PERSONAL','{piloto}  /  {marca}']),
      toma(2.55,'montaje','Del suelo a la línea','La cámara baja al asfalto y acompaña al fantasma. Los vóxeles se levantan a su paso, desde las ruedas hasta el techo.',['FANTASMA','{marca}']),
      toma(5.35,'llegada','A tu altura','El fantasma ya está completo y quieto. Entras por el carril libre y frenas con los dos morros a la misma altura.',['{piloto}','{marca}']),
      toma(7.6,'pareja','El reto','Se abre el plano. Tres pulsos en el suelo. Desde arriba ya ves la pista cuando se iluminan los dos carriles.',['MÁX. 10 VUELTAS','{marca}'])
    ],cierre('foto','El fantasma solo entra en plano si coincide contigo. La pantalla compara tu mejor vuelta válida con la marca inicial. La referencia se renueva en la siguiente tanda.',
      ['NUEVO RÉCORD','−0.18'],['MEJOR DE LA TANDA','+0.12'],['Récord','Sin mejora'])),
  programa('libre',solo,'Práctica libre','Solo · Sin límite en circuito · Sin premios',
    azul,1,'A voluntad',5.9,'Ralentí, ventiladores y el clic de primera. El motor marca el inicio.',[
      toma(0,'lado','En espera','De perfil, el coche descansa fuera de la trazada. La pista queda libre.',['PRÁCTICA LIBRE','PISTA ABIERTA']),
      toma(2.95,'salida','Incorporación','El coche asoma a pista. La cámara toma su posición de juego y espera a que aceleres.',['SESIÓN LIBRE','A TU RITMO'])
    ],cierre('paso','En un circuito pasas de largo y sigues rodando. Al salir, o al terminar un tramo lineal, se muestra la mejor pasada.',
      ['MEJOR VUELTA','0:30.40'],['FIN DE SESIÓN','SIN MARCA'],['Con marca','Sin marca'])),
  programa('sector',solo,'Entrenamiento de sector','Solo · Un fragmento del trazado · Reinicio inmediato',
    '#5bccff',1,'Marca de entrada',5.9,'Un tono al entrar en el sector y otro al salir. Nada interrumpe los reintentos.',[
      toma(0,'vertical','La puerta','La cámara cenital recorre la marca de entrada y descubre el coche. Dos bandas de luz acotan el sector.',['SECTOR 02','ENTRADA']),
      toma(2.95,'rueda','Punto de ataque','Rueda delantera sobre la marca. La primera curva queda en el eje del plano.',['SECTOR 02','PREPARADO'])
    ],cierre('paso','Un plano fijo recoge la salida del sector. Puedes volver al punto de ataque sin repetir la entrada.',
      ['SECTOR 02','0:12.84'],['SECTOR 02','SIN TIEMPO'],['Válido','Interrumpido'])),
  programa('crono',solo,'Crono','Solo · 1 intento · Bronce, plata y oro',
    oro,1,'Semáforo vertical',7.5,'Tres tonos ascendentes. La nota al cruzar depende del metal conseguido.',[
      toma(0,'rueda','El neumático','Primerísimo plano de la goma. Las luces de las medallas barren la llanta.',['CRONO','1 VUELTA']),
      toma(1.85,'led','La siguiente medalla','La plata que puedes batir ocupa el centro de la pantalla.',['PLATA','0:30.00']),
      toma(4.69,'frontal','Precisión','Plano frontal fijo. El coche queda a solas con tres luces verticales.',['OBJETIVO PLATA','0:30.00'])
    ],cierre('freno','El tiempo se congela al cruzar. La pantalla toma el color del metal ganado y muestra la distancia al siguiente.',
      ['PLATA  /  0:29.82','ORO A 4.82'],['BRONCE  /  0:30.40','PLATA A 0.40'],['Plata','Bronce'])),
  programa('intervalos',pista,'Rally a intervalos','Hasta 16 coches · Cada 15 s · Tiempo neto, sin contacto',
    '#ff9445',1,'Reloj individual',8.15,'Primero se pierde un motor a lo lejos. La radio del control deja paso a los tres pitidos de tu reloj.',[
      toma(0,'fuga','El anterior','Abrimos sobre el piloto anterior alejándose. La puesta en escena comprime la espera de quince segundos.',['INTERVALO','15 S']),
      toma(2.1,'lado','Tu turno','Avanzas hasta la célula de salida. El número corresponde a tu turno, nunca a tu puesto.',['SALIDA INDIVIDUAL','TURNO 03 / 16']),
      toma(5.15,'reloj','Tu cero','El reloj de control domina el encuadre. En el cero empieza a contar tu propio tiempo.',['SALIDA INDIVIDUAL','00:03'])
    ],cierre('freno','Meta lanzada. Frena después de la línea y llega al control. La clasificación es por tiempo neto y se indica si queda por cerrar.',
      ['TIEMPO NETO  /  2:18.54','P3 PROVISIONAL'],['CLASIFICACIÓN FINAL','P5  /  2:18.54'],['Provisional','Definitiva'])),
  programa('duelo',pista,'Duelo de liga','1 contra 1 · Contacto · Entrada y dominio en juego',
    rojo,2,'Cinco luces a la vez',8.3,'El rival acelera en un canal y tú respondes en el otro. Un instante de silencio antes del verde.',[
      toma(0,'rival','Desafío','El rival encara la cámara desde el lado azul de la pantalla.',['RIVAL','VOLT']),
      toma(2.35,'piloto','Respuesta','Corte simétrico a tus faros. Tu nombre invade la mitad roja.',['PILOTO','{piloto}']),
      toma(4.7,'pareja','Cara a cara','Una diagonal divide los nombres en la LED. Las cinco luces pasan de rojo a verde a la vez.',['DUELO DE LIGA','VOLT  /  {piloto}'])
    ],cierre('foto','Si hay menos de medio segundo de diferencia se ve el cruce en paralelo. Con más margen seguimos al piloto que pasa. La pantalla conserva el resultado del duelo.',
      ['VICTORIA','{piloto}'],['DERROTA','VOLT'],['Victoria','Derrota'])),
  programa('sprint',pista,'Carrera rápida','4 coches · 1 vuelta o tramo · Salida conjunta',
    azul,4,'Tres luces rápidas',6.4,'Tres golpes secos, petardeo de los cuatro motores y bengalas en cascada.',[
      toma(0,'barrido','Cuatro morros','Un barrido diagonal presenta las dos filas y señala a tu rival más cercano.',['SPRINT','4 COCHES']),
      toma(2.4,'campo','Al ataque','Tres luces con cadencia rápida. Salida corta, sin presentar a cada piloto.',['CARRERA RÁPIDA','1 VUELTA'])
    ],cierre('paso','Bandera a cuadros y cámara al borde de la línea. El ganador se lleva un breve plano de honor antes de las cartas.',
      ['VICTORIA','{piloto}'],['META','P3 / 4'],['Victoria','Tercero'])),
  programa('parrilla',pista,'Gran parrilla','Hasta 16 coches · Contacto · Vueltas o tramo único',
    rojo,16,'Cinco luces progresivas',9,'De lejos oímos la masa de motores. Entre las dos filas se distingue el tuyo.',[
      toma(0,'aerea','Todo el pelotón','Una grúa pasa de la última fila a la primera. El tamaño de la parrilla se entiende en un plano.',['GRAN PARRILLA','16 COCHES']),
      toma(2.75,'pasillo','Entre coches','Corte al pasillo central a la altura de los retrovisores.',['SALIDA CONJUNTA','CONTACTO']),
      toma(5.12,'campo','La tensión','Vista de la primera fila. Cinco luces progresivas, pausa y verde en bloque.',['PARRILLA COMPLETA','3 VUELTAS'])
    ],cierre('paso','Solo se encuadra a los pilotos que coinciden en la línea. Los demás siguen rodando. Tras confirmar la clasificación, el podio reúne a los tres primeros.',
      ['META  /  16 COCHES','P1'],['META  /  16 COCHES','P8'],['Primero','Octavo'])),
  programa('corte',copa,'Corte de torneo','Solo · Dos cortes sucesivos · Hay que batir cada tiempo',
    '#ff744c',1,'Cuenta regresiva',6.5,'Pulso de reloj filtrado. Un acorde se abre únicamente cuando el pase está confirmado.',[
      toma(0,'led','El umbral','Una franja roja atraviesa la LED a la altura del tiempo que hay que igualar o mejorar.',['CORTE 1 / 2','0:40.00']),
      toma(3.15,'bajo','Una oportunidad','La línea roja queda ante el morro. Al liberarse el reloj, desaparece.',['TIEMPO LÍMITE','0:40.00'])
    ],cierre('freno','La LED se abre hacia el siguiente corte o conserva el umbral y enseña cuánto faltó. La inscripción se decide después de pasar ambos cortes.',
      ['CORTE 1 SUPERADO','MARGEN 9.60'],['FALTARON 0.24','REINTENTAR'],['Pasa','Repite'])),
  programa('pole',copa,'Clasificación de parrilla','Invitación al Club Open · Solo · P1, P2 o P3',
    lila,1,'Luces de cajón',7.9,'Cada cajón tiene su tono. La secuencia se resuelve en la nota del puesto que has ganado.',[
      toma(0,'vertical','La parrilla vacía','Vemos los cajones vacíos a los dos lados de la recta. El tuyo está por decidir.',['CLUB OPEN','P3  /  P2  /  P1']),
      toma(2.13,'led','Referencias','La LED enfrenta los tiempos para primera y segunda plaza que corresponden a tu coche.',['P1  /  0:26.00','P2  /  0:33.00']),
      toma(5.02,'frontal','Gana tu plaza','Las luces recorren las marcas del asfalto hacia la primera fila.',['CLASIFICACIÓN','1 VUELTA'])
    ],cierre('cajon','Tu tiempo se convierte en un puesto. Un corte muestra el coche ya colocado en ese cajón para la manga. Si se omite la clasificación se parte cuarto.',
      ['0:25.80  /  POLE','SALES P1'],['0:30.40  /  2ª PLAZA','SALES P2'],['Pole','Segundo'])),
  programa('manga',copa,'Manga de campeonato','4 coches · Copa o torneo · Suma de puntos',
    lila,4,'Semáforo de manga',8.2,'Vuelve el motivo musical de la copa. El motor del rival directo se oye primero.',[
      toma(0,'led','De dónde vienes','La pantalla abre con tu puesto en la general y la distancia al líder.',['MANGA 2 / 3','P2  /  A 3 PTS']),
      toma(2.97,'rival','El líder','La cámara localiza el coche que tienes que vigilar.',['LÍDER','VOLT']),
      toma(5.25,'barrido','A sumar','El plano se desplaza hacia tu línea y se enciende el semáforo.',['MANGA 2 / 3','PALMA'])
    ],cierre('freno','El coche desacelera hacia el parque cerrado. La posición de manga da paso a la general acumulada y a la siguiente cita.',
      ['MANGA  /  P1','GENERAL  /  P1'],['MANGA  /  P3','GENERAL  /  P2'],['Remontas','Mantienes'])),
  programa('final',copa,'Final de campeonato','Última manga · El título depende de la general',
    oro,4,'Cinco luces y pausa',9.8,'El motivo de la copa se completa. Se corta la música antes de salir. Solo la confirmación del título libera la fanfarria.',[
      toma(0,'aerea','La última cita','La grúa baja entre luces doradas y encuadra la parrilla completa.',['PRL','COPA MALLORCA']),
      toma(2.18,'led','El campeonato','Las trazadas de PRL se cruzan en la LED y dan paso al nombre del campeonato.',['PRL','COPA MALLORCA']),
      toma(5.19,'pareja','Los aspirantes','La LED anuncia FINAL RACE. Los rótulos identifican a los dos aspirantes junto a sus coches.',['COPA MALLORCA','FINAL RACE']),
      toma(7.41,'pareja','El circuito','El nombre del circuito se mantiene hasta el verde. Corte a la cámara de conducción.',['FINAL RACE','PALMA'])
    ],cierre('honor','La bandera decide la manga. El título y el podio de tres coches esperan a la general confirmada. Ganar la última carrera puede dejarte segundo en la copa.',
      ['META P2  /  GENERAL P1','CAMPEÓN'],['META P1  /  GENERAL P2','SUBCAMPEÓN'],['Título desde P2','Gana la manga'])),
  programa('debut',historia,'Duelo de debut','1 contra 1 · Sin contacto · Decide tu salida entre ocho',
    azul,2,'Cuenta guiada',8.25,'El rival da un toque de gas. La respuesta del jugador da paso al primer conteo de PRL.',[
      toma(0,'rival','NOVA.7','El rival se adelanta ligeramente y espera. Se ven dos líneas de luz paralelas.',['TU PRIMER RIVAL','NOVA.7']),
      toma(2.35,'lado','El préstamo','La cámara rodea el coche que te han dejado. Una breve señal presenta la ausencia de contacto.',['PRIMER DUELO','SIN CONTACTO']),
      toma(4.75,'campo','Tu primera parrilla','La LED anticipa la consecuencia para la carrera inmediatamente posterior.',['VICTORIA / DERROTA','SALES P3  /  P6'])
    ],cierre('cajon','El duelo encadena directamente con el cajón obtenido entre ocho coches. La entrega del primer coche llega al completar esa carrera.',
      ['PARRILLA DE 8','SALES P3'],['PARRILLA DE 8','SALES P6'],['Victoria','Derrota'])),
  programa('revancha',historia,'La revancha','1 contra 1 · Mismo modelo · Sin contacto',
    '#f878ac',2,'Doble pulso',7.9,'La llamada del debut vuelve invertida. Esta vez tu motor es el primero en sonar.',[
      toma(0,'piloto','Ya es tuyo','Repetimos el plano del debut desde tu lado. El coche de iniciación vuelve a ser protagonista.',['PRL','LA REVANCHA']),
      toma(2.3,'led','El recuerdo','La LED recupera tu tiempo del debut, si lo hay. El rival es un piloto independiente.',['TU DEBUT','0:34.80']),
      toma(5.15,'lateral','Igualados','Los dos coches del mismo modelo ocupan una sola silueta hasta que la cámara se abre.',['MISMO MODELO','SIN CONTACTO'])
    ],cierre('foto','Se decide el duelo por orden de paso. La diferencia con tu debut llega después y puede ser positiva incluso si has perdido.',
      ['VICTORIA','DEBUT  −2.12'],['SEGUNDO','DEBUT  −1.08'],['Victoria','Derrota']))
]
export const fantasma=eventos[0]
export const buscar=id=>eventos.find(e=>e.id===id)??fantasma
export function tomaActual(evento,t){
  return evento.tomas.findLast(toma=>t>=toma.inicio)??evento.tomas[0]
}
export function sustituir(texto,piloto,marca){
  return texto.replace('{marca}',marca).replace('{piloto}',()=>piloto)
}
