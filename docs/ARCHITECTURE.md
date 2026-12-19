# Arquitectura de Ne

El cliente estático usa TypeScript, Vite, Phaser 3 en modo Canvas y HTML/CSS. Phaser administra el ciclo de dibujo, la superficie y el redimensionado. El ilustrador compone texturas de terreno y sprites procedurales por profundidad. La cámara transforma coordenadas de pantalla en casillas. La interfaz traduce acciones de ratón y teclado a órdenes de gestión.

## Contrato de la simulación

El reloj avanza a pasos fijos de 100 ms simulados. El estado serializable contiene semilla, reloj, contadores de identidad, habitantes, designaciones, obras e inventarios. El terreno base se calcula en coordenadas globales por semilla. Los chunks son cachés descartables. Una lista de cambios por coordenada mantiene la extracción al volver a visitar una zona.

Cada habitante valora las tareas disponibles al quedar libre. Cada habitante conserva su encargo y carga. Las asignaciones activas reservan la extracción, el transporte y el trabajo de obra. Las rutas se calculan al aceptar o recuperar una tarea. Se llega hasta una casilla vecina antes de trabajar. El plano reserva su huella para edificar y deja pasar a los habitantes hasta que comienza la construcción. El despeje tiene órdenes por casilla. La primera unidad de trabajo exige una huella vacía y accesible y recalcula los trayectos afectados. La entrega de materiales precede al avance de obra. Al cancelar, el material entregado queda físicamente disponible en el lugar y el que viaja vuelve al depósito.

## Persistencia y evolución

IndexedDB guarda instantáneas versionadas. El archivo JSON comparte el mismo contrato. Una única puerta de validación y migración precede a la restauración. Las importaciones reciben un espacio propio. El renderizado, la caché de terreno y los controles transitorios quedan fuera de las partidas. Los servicios externos no participan en el juego.

## Módulos de la v0.3

| Ruta | Responsabilidad |
| --- | --- |
| `src/main.ts` | Escena, reloj de fotogramas, textura Canvas y ajuste de tamaño en Phaser |
| `src/sim/content.ts` | Costes, rendimientos, ritmos y catálogo |
| `src/sim/model.ts` | Esquemas Zod y tipos persistentes |
| `src/sim/life.ts` | Perfil determinista, jornada, necesidades, aprendizaje y orden de trabajos |
| `src/sim/resident.ts` | Creación de habitantes, identidad, nombre y aspecto |
| `src/sim/history.ts` | Etapas, consumo, parentesco, memoria y crónica |
| `src/sim/relationships.ts` | Percepciones individuales, encuentros y parejas |
| `src/sim/households.ts` | Plazas, tutela, mudanzas y convivencia |
| `src/sim/families.ts` | Estabilidad, decisión de tener hijos y nacimiento |
| `src/sim/generations.ts` | Avance de edades, ciclos sociales, fallecimientos y conservación de cargas |
| `src/sim/leisure.ts` | Destinos de ocio, encuentros entre dos habitantes y familiaridad |
| `src/sim/diagnostics.ts` | Estado de producción y causas de bloqueo derivadas del mundo |
| `src/sim/production.ts` | Centros, puestos, reservas objetivo y lotes pendientes |
| `src/sim/agriculture.ts` | Aptitud del terreno, selección, rendimiento y fases físicas de cultivo |
| `src/sim/land.ts` | Rebrotes, maduración y tramos de caminos |
| `src/sim/noise.ts`, `basins.ts` | Hash, ruido continuo y geometría de cuencas |
| `src/sim/world.ts` | Generador versionado y caché de 96 chunks de 16 × 16 casillas |
| `src/sim/navigation.ts` | A* ortogonal, ocupación y acceso a los bordes de las obras |
| `src/sim/economy.ts` | Autonomía, capacidad y saldos reservados |
| `src/sim/settlement.ts` | Avance de la sociedad, planificación, reservas y cambios de inventario |
| `src/art/` | Pinceles, suelo, naturaleza, aldea y composición por profundidad |
| `src/ui/` | Entradas, cámara, vistas HTML, iconos, estilos y diccionario español |
| `src/save.ts` | Validación de dominio, IndexedDB y portabilidad |

El tiempo de cada fotograma alimenta un acumulador limitado a 250 ms para evitar saltos tras un bloqueo. La velocidad se aplica antes de consumir los pasos fijos. Un día dura 300 segundos, una estación cuatro días y un año dieciséis. La animación ambiental tiene su propio reloj.

La extracción reserva una coordenada mediante su identificador de encargo. Una obra admite una sola asignación activa. Al reservar una carga, otras personas descuentan esa cantidad del saldo utilizable del depósito. La retirada física ocurre al llegar. La entrega mueve el contenido de la mochila al plano. Cada unidad tiene una sola ubicación.

La colocación comprueba terreno, objetos incompatibles, accesos a almacenes y conectividad de la zona circundante. El cálculo de una ruta tiene un presupuesto de 2400 expansiones. Los intentos fallidos de extracción se apartan hasta un cambio en el terreno o un nuevo intento periódico. Para piedra sin zona de cantera y para bayas se buscan recursos a catorce casillas por eje del origen. Para madera se exploran únicamente las zonas autorizadas. Fuera de esas zonas, se pueden marcar recursos accesibles manualmente.

Las pruebas de integración de la simulación comparan la partida continua con la restaurada. Para la revisión gráfica, comprueba el menú, el fundador, la selección por área, los planos y sus entregas, el paso de la noche, los edificios terminados y el guardado en un navegador de escritorio.

## Generadores de mundo

La v0.1 repetía el eje del río cada 42 casillas y usaba una distribución inicial fija. El generador 1 conserva ese algoritmo. El generador 2 utiliza ruido continuo a varias escalas, una depresión elíptica próxima al inicio y un claro protegido. La semilla determina la posición y forma de la depresión y permuta los recursos del perímetro conservando el suministro. El núcleo sigue ofreciendo espacio edificable. Tanto el terreno visual como la transitabilidad consultan la misma función global de distancia a la orilla. Las masas de agua carecen de caudal, red fluvial, desniveles y salida al mar simulados.

## Logística y vida doméstica

Cada tarea identifica origen, destino, material y cantidad. Las reservas se deducen de las tareas vivas. Los viajes de retirada descuentan disponibilidad en origen y las descargas reservan espacio en destino. Cambiar un filtro libera entregas incompatibles y mantiene la carga en la mochila. La entrega directa compara rutas al plano y al depósito y favorece la obra si el desvío es razonable. El excedente vuelve a planificarse. Los transportes pendientes de una demolición liberan sus reservas, las personas conservan su carga y la huella continúa bloqueada hasta terminar. Entonces queda una pila accesible con los materiales recuperados y el inventario íntegro.

La vivienda se referencia por ID. Los residentes reservan una sola reposición simultánea por hogar. La comida pasa físicamente del origen a la mochila y de esta a la despensa. Cada comida descuenta una unidad. La autonomía incluye existencias, cosecha ya recogida, despensas y cargas en tránsito, sin producción futura. Es una estimación que presupone acceso a esas reservas.

La decisión de volver estima la duración del viaje con distancia Manhattan y velocidad según la carga. El recorrido real usa A*. Los trabajos largos comprobados cada segundo pueden interrumpirse. El avance de recolección, obra y desmontaje reside en la orden o edificio. Al regresar se elige de nuevo el encargo según la situación de la comunidad y de la persona. El descanso interior se representa al llegar al borde de la vivienda. No hay navegación interior.

## Cuencas y terreno en el generador 3

La semilla gira un sistema de coordenadas globales y determina la separación de las cuencas. Las fronteras se sitúan en tierra alta o mar abierto. Las franjas de costa se deforman a escala regional. Un eje sinuoso de anchura variable comienza en un lago de cabecera y llega a la costa. Algunas cuencas reciben un afluente con su propio lago. Otras contienen lagunas independientes. La distancia mínima a estas figuras determina el agua, con perturbación de pequeña escala en la orilla. Se muestrea sin estado ni generación previa. La pintura interpola una malla de ocho muestras por eje y casilla con bordes compartidos. La navegación evalúa el centro exacto.

El modelo produce cuencas estilizadas. A gran distancia puede apreciarse la orientación común de los mares. No calcula altitud, erosión, inundaciones o caudal. Las versiones anteriores conservan sus funciones de terreno y distribución de recursos.

## Producción, transporte y suelo

- Los puestos se derivan de la referencia al centro en cada persona. El catálogo define oficio, puestos, tareas compatibles, factor de velocidad y capacidad. Al ordenar la demolición se liberan los puestos y se retiran las zonas de ese centro. Si se cancela, hay que volver a asignarlos.
- La demanda descuenta existencias, transporte, troncos, órdenes automáticas y manuales en curso y, para la reserva adicional de comida, cosechas previstas. Las obras pendientes aumentan la demanda. No se suman los objetivos de varios centros. Las órdenes automáticas trabajan por lotes y pueden superar ligeramente la meta. Los cultivos continúan independientemente del objetivo de bayas y esperan espacio para retirar la cosecha.
- El árbol pasa a troncos en una mochila, luego a madera preparada en la misma mochila o en la salida del centro. Las retiradas reservan una cantidad de esa salida. El contenido almacenado se recupera íntegro al desmontar el centro, aparte del porcentaje de materiales de la obra. El contador de producción no forma parte del inventario.
- El depósito provisional se identifica por ID. Los almacenes con espacio y filtro compatible se eligen primero. El depósito permanece hasta que hay un almacén operativo, no quedan existencias ni encargos de origen o destino. Las pilas de recuperación sirven como origen de carga.
- Las zonas se redibujan como rectángulos de hasta 64 × 64 casillas. La búsqueda descarta coordenadas ya reservadas y comprueba acceso. A* pondera el coste de los caminos y reduce la heurística según la velocidad máxima. La regeneración de arbustos revisa fechas de simulación cada diez segundos y aplaza un día cualquier intento que pudiera bloquear rutas, edificios, personas, depósitos o caminos.

## Verificación de la v0.2.1

La prueba de integración en `tests/growth.test.ts` inicia Valle con inventarios vacíos y coloca planos a medida que hay sitio. Comprueba los balances durante 64 días, con nueve llegadas a pie, cinco viviendas, dos granjas con cuatro zonas y cuatro agricultores, un almacén, una hoguera y un aserradero. También prueba restauraciones, reservas compartidas, cambios de puesto, rendimiento del trabajo, demolición, movimiento y regeneración. La prueba geográfica compara muestras a ambos lados de los límites de chunk y la proporción de tierra en siete semillas.

La prueba registra actividades reales y exige al menos diez días consecutivos con diez personas alojadas, reservas de un día y hambre por debajo de 85. En `tests/home.test.ts` se fuerzan interrupciones, rutas imposibles, cambios de filtros y objetivos, escasez de personal y cambios de etapa forestal. El caso del leñador único comprueba que una meta grande deja avanzar una obra.

## Vida diaria en v0.2.1

`profile` deriva rasgos y aptitudes de la semilla y el ID. `defaultHours` traduce `routine` en 24 franjas por partida. `phase` y `wakeDelay` comparten los desplazamientos individuales calculados por `shift`. El trabajo empieza en la casilla de acceso. Cada segundo se reevalúan las interrupciones por horario y necesidades, con margen para acabar. Cada labor acumulable conserva el progreso en la orden, el edificio, el camino o la plantación. `lastWork` contribuye al orden de las categorías y evita repetir siempre la primera. El estado de la tarea sigue siendo la reserva exclusiva. Al interrumpirla se conserva la carga.

El tiempo de trabajo en el terreno usa `laborRate` de 1,85 para compensar dos turnos que juntos ocupan aproximadamente cien de los trescientos segundos del día. El manejo de cargas tiene su propio ritmo. `practice` aplica una ventaja proporcional a la habilidad previa y reduce el aprendizaje conforme aumenta la práctica. La bonificación profesional se aplica por separado una vez. La tasa de hambre equivale a dos raciones diarias y `sated` lleva el crédito de una comida anticipada.

`freeTime` elige destinos cercanos mediante el reloj de simulación, el perfil y la semilla. Una conversación reserva a dos personas y solo el ID menor avanza el tiempo compartido cuando ambas están juntas. `World.stage` consulta el instante de plantación. El paso de tiempo sin renderizado produce las mismas etapas. Un árbol plantado y después talado pierde su entrada en `plants`. Si el suelo contenía antes un árbol natural, `cleared` conserva la extracción original.

Los diagnósticos consultan demanda, órdenes, reservas, filtros, tamaño de lote, rutas y elegibilidad en las zonas autorizadas. Se calculan al actualizar la interfaz y no se guardan. La búsqueda de acceso comparte el límite de navegación de la simulación. A distancias extremas un camino puede exceder ese presupuesto o una jornada. El coste aumenta con el número de rutas fallidas y el tamaño de las zonas.

## Antecedentes de pruebas de la v0.2

En la prueba ampliada de Valle, con una zona inicial de 35 × 35, objetivo de 35 alimentos y dos planos simultáneos como máximo, se alcanzaron diez habitantes el día 33. Se guardó y validó el estado al cierre de cada día hasta el 72. Desde esa instantánea se excluyó la piedra del almacén y se dejaron transcurrir otros 24 días sin órdenes. En muestras por segundo de simulación, las existencias alimentarias mínimas fueron 102 unidades y el hambre máxima fue 76,04 sobre 100, redondeada al alza. Esas existencias incluyen despensas y cosechas por retirar. Los 72 000 pasos adicionales, con muestreo y sin dibujo, tardaron unos 0,63 segundos en el entorno de desarrollo. Las cifras dependen de la semilla, distancias, población e infraestructura.

En Chromium se comprobaron avisos de madera, creación de zona y plantación, filtros, carteles del plano y del edificio, conversaciones, descanso, campos, ficha personal, guardado manual, importación de formato 3 y exportación de formato 4. La prueba del HTML autónomo se hizo por HTTP local. La política del navegador de pruebas impedía abrir directamente archivos del disco.

## Agricultura y balance de la v0.2.1

`World.fertility` combina vegetación, ruido espacial de baja frecuencia y distancia a las casillas de agua en un radio de ocho. El resultado se almacena en la caché descartable de cada casilla consultada. El generador de terreno no cambia. `arable` y `survey` se comparten entre el mapa, el editor de cultivo y la validación. Cada zona tiene una sola tarea activa. El trabajo requerido escala con la superficie y, al cosechar, también con el rendimiento. `produce` contabiliza los alimentos aún en la zona. La retirada los transfiere a la mochila y la logística ordinaria busca destino. El contador histórico del centro no se suma al inventario.

En dos simulaciones locales de 80 días en Valle, con cinco árboles marcados al inicio, objetivo de 35 alimentos, dos granjas y hasta dos planos en curso, se validó el guardado cada día. En los últimos 42 días se dejó avanzar el asentamiento sin intervenir y se tomaron muestras cada segundo simulado. Las reservas incluyen despensas y cosechas por retirar, excluyen mochilas y cultivos en crecimiento.

| Agricultores | Superficie total | Día de llegada a diez residentes | Mínimo de alimentos | Hambre máxima sobre 100 |
| --- | --- | --- | --- | --- |
| 2 | 32 casillas, dos zonas | 15 | 7 | 82,37 |
| 4 | 40 casillas, cuatro zonas | 16 | 101 | 73,04 |

El segundo caso tardó unos 1,7 segundos para los últimos 126 000 pasos, incluyendo muestreo y validaciones diarias sin renderizado. Varían a la vez mano de obra, zonas, distancias y producción. Los valores caracterizan estos escenarios y no garantizan la misma autonomía en otras semillas, distribuciones u horarios.

En Chromium se revisaron las fichas y la navegación entre población, habitantes y centros a resoluciones de escritorio de 768 × 600 a 1440 × 900. Se probaron en local la edición del horario por clic y arrastre, nombres, candidatos, alta, cambio y eliminación de un cultivo, capa de suelo, reforestación, almacenes mixtos y exclusivos, importación de formato 4 y exportación de formato 5. Se comprobó el HTML autónomo servido por HTTP. Quedan fuera de esta verificación el almacenamiento desde disco, otros navegadores y el despliegue externo.

## Generaciones · v0.3

Las descripciones y mediciones de versiones anteriores se conservan como antecedentes. Para las reglas vigentes véase también el apartado 22 del documento maestro.

El paso de simulación sigue siendo de 100 ms. Cada segundo de juego, `advanceSociety` acumula edad individual y comprueba gestaciones. Cada treinta segundos observa encuentros durante descansos compartidos. Cada día procesa vínculos, convivencia y decisiones reproductivas. No se usa la fecha del equipo. Las variaciones se obtienen mediante funciones deterministas de las identidades y el momento simulado. Los parámetros de equilibrio se agrupan en `content.ts`, principalmente `generations`, `immigration`, `specialistRate`, `harvest`, `growthFactor` y `agriculture`.

La residencia se deriva de `home`, el centro de `workplace` y el parentesco de `parents`. El grupo familiar tiene ID independiente y conserva las fechas de convivencia y gestación. La pareja se comprueba en ambos sentidos. La afinidad y el historial de contacto son direccionales. Los hijos adultos conservan la filiación al dejar el grupo familiar. La sobreocupación permite quedarse en casa hasta encontrar otra plaza. Los fallecidos se archivan fuera de la lista activa. Sus cargas quedan en pilas, con troncos separados para que pasen por la preparación.

Los centros comparten el catálogo, la asignación y el cálculo de productividad. La velocidad profesional sustituye al bono ordinario de aprendizaje en tareas de oficio. Edad y hambre se aplican además a la velocidad efectiva. La referencia histórica `zone.mill` identifica al centro responsable de una zona de tala o de cantera. La granja agrupa sus casillas por `farm`. Cada casilla tiene un ID para reservar trabajo, estado y fertilidad propios. El redibujo conserva los registros de la intersección. La estimación redondea fracciones con una función determinista de la posición, igual que la cosecha. Se pueden encadenar cosechas a tres pasos de distancia si caben en la carga.

### Pruebas y alcance

- `npm test` incluye la fundación desde inventarios vacíos, nueve llegadas, cinco cabañas, dos granjas de 6 × 6 y cuatro agricultores en una sesión de 64 días. Las comprobaciones de saldo incluyen despensas, producción en espera, entregas, cargas y comida consumida.
- `npm run generations -- 620 aldea.json` reproduce la prueba acelerada sin gráficos y exporta el estado final pausado. El archivo de salida es opcional. Se parte de diez adultos en una partida de la v0.2.1, se preparan dos zonas despejadas de 9 × 7, se cubren vacantes agrícolas al inicio de cada día hasta tres personas por granja y se encargan dos cabañas durante el relevo. Las relaciones, llegadas, mudanzas y nacimientos quedan a cargo de la simulación.
- En 620 días adicionales se alcanzaron tres generaciones y un máximo de 22 habitantes, con 18 nacimientos, 20 fallecimientos y 18 habitantes al cierre. El mínimo diario observado al cierre fue 91 alimentos en reservas y el hambre máxima en esas muestras fue 85 sobre 100. Se compararon inventarios y la igualdad del estado tras decodificar cada día. Estas mediciones no describen todos los instantes ni garantizan autosuficiencia con menos terreno o personal. Un ensayo previo de 84 casillas y viajes individuales agotó la comida hacia el día 121.
- En Chromium se comprobó la compilación local con importación de formato 5, exportación y restauración en formato 6, asignación de cantero y zona, redibujo agrícola, cartel de almacén, población, crónica y navegación familiar. Se revisó la interfaz de escritorio a 768 × 600, 1024 × 640, 1366 × 768 y 1440 × 900. Se probó el HTML autónomo por HTTP con nombre de edificio, horario y exportación. Quedan fuera otros navegadores, el almacenamiento desde disco y el despliegue externo.

El trabajo compartido y la convivencia se aproximan mediante coincidencia diaria en un mismo centro o vivienda. La atención a bebés y la gestación son abstractas. Si no queda ningún adulto vivo, la tutela queda pendiente de una llegada o mayoría de edad. Las comparaciones sociales por parejas crecen de forma cuadrática con la población viva. Conviene medir poblaciones mayores y crónicas largas antes de ampliar estos sistemas.

Dos ejecuciones completas de 620 días dieron archivos finales idénticos byte a byte. En este entorno tardaron aproximadamente 54 y 52 segundos, incluidas las comprobaciones diarias y sin renderizado. La batería de 80 pruebas, Biome, la comprobación de tipos y la compilación de producción pasaron. Vite mantiene el aviso por tamaño del paquete principal y elimina anotaciones de Zod durante la compilación.
