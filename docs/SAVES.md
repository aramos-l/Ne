# Partidas de Ne · versión 6

Cada exportación es un objeto JSON UTF-8. El contrato ejecutable se encuentra en `src/sim/model.ts`. Un archivo de importación debe ocupar menos de 12 MiB.

| Campo | Contenido |
| --- | --- |
| `version`, `generator`, `seed` | Formato 6, generador 1, 2 o 3 y semilla de 1 a 64 caracteres |
| `clock`, `speed`, `welcome` | Segundos simulados desde las 08:00 iniciales, velocidad (0 en pausa) y tiempo de acogida |
| `next` | Próximo ID, superior a los ya asignados |
| `people` | Identidad, posición, apariencia, necesidades, oficio, rasgos, habilidades, edad y fracción de año, progenitores, responsable, pareja, familia, afinidad, contactos, recuerdos, ánimo, saciedad, ocio, esfuerzo, última labor por categoría, carga, vivienda, descanso interior, tarea, destino, reserva, ruta y progreso |
| `families` | Identidad familiar, adultos, fecha de unión y convivencia, vencimiento de gestación y próxima fecha elegible |
| `departed` | Personas fallecidas y momento de fallecimiento |
| `sites` | Planos y edificios con materiales entregados, avance, nombre, serie, producción, despensa, filtros y avance de demolición |
| `hours`, `counters` | 24 periodos comunes y mayor número asignado de cada tipo de edificio |
| `plots` | ID, granja, casilla de 1 × 1, fertilidad local, fase, avance, cuidados y alimentos por retirar |
| `stores` | Inventarios del depósito inicial, almacenes y pilas recuperables, incluidos troncos pendientes de preparar |
| `orders` | Designaciones activas por posición, recurso, trabajo acumulado, ID y referencia de despeje si depende de un plano |
| `goals`, `zones` | Objetivos globales y rectángulos de tala o cantera con ID, dos extremos y centro asignado o 0 |
| `roads` | Casillas con ID, avance, construcción terminada y retirada pendiente |
| `plants` | Árboles de versiones previas con fecha de plantación |
| `regrowth`, `gathered` | Próximo rebrote o madurez por coordenada y extracción acumulada por tipo desde el formato 3 |
| `cleared` | Mapa de coordenadas `x,y` al tipo de recurso retirado |
| `harvested`, `eaten` | Unidades cosechadas y consumidas desde la creación o migración |
| `events` | Crónica con fecha, clave de traducción, detalle y participantes cuando se conocen |

La base IndexedDB `ne-partidas` guarda cada instantánea en `slots` con ID local y fecha. Las copias manuales e importaciones reciben un ID aleatorio nuevo. Al abrir una de ellas se crea una rama de guardado automático independiente. Los archivos exportados solo contienen el estado de la simulación.

El importador analiza JSON como datos, comprueba el esquema y verifica cantidades, identificadores, huellas, tipos de recurso, rutas y referencias de trabajo. Los textos variables se escapan para mostrarlos. No se ejecutan instrucciones del archivo. La validación no certifica que una partida proceda de una sesión original.

## Migración desde la v0.1

`decode` trata los archivos de formato 1 como mundos del generador 1. Los conserva incluso tras sucesivos guardados e importaciones. El identificador de generador es obligatorio en el formato 2. Las partidas nuevas usan el generador 3.

Las obras conservan cantidades, progreso y coordenadas. Las tareas de recolección transfieren su avance a la orden. El porcentaje de cultivo se conserva al pasar de 165 a 525 segundos. El nuevo equilibrio alimentario se aplica al continuar. Las viviendas asignan plazas y comienzan con despensas vacías. Los almacenes admiten todos los tipos inicialmente. Si ya superan cien unidades, conservan el contenido y esperan a que haya espacio. Las entradas antiguas de cosechas y cancelaciones se retiran de la crónica.

## Datos heredados del formato 3

Desde el formato 2 se conserva el generador guardado. Ambos formatos anteriores incorporan objetivos a cero, zonas y caminos vacíos. Se reinicia el tiempo de acogida. Los recursos que ya estaban retirados siguen así. Los arbustos conservan su propio calendario de rebrote. Las órdenes existentes se conservan como designaciones explícitas y las talas en curso mantienen el porcentaje completado en la primera fase. La preparación se realiza al terminarla.

Cada habitante guarda el centro de trabajo y la carga de troncos sin preparar. El edificio guarda objetivo, salida y producción acumulada. Cada orden automática indica su origen y, para madera, una zona válida. Se validan referencias, plazas, cargas y solapamientos. El depósito provisional tiene ID 2. Puede faltar incluso si hay cero almacenes después de una demolición.

## Migración al formato 4

La versión 0.2 introdujo el formato 4. El archivo de prueba `tests/fixtures/v0.1.json` procede de una partida anterior con dos habitantes y las cuatro construcciones. También se prueba una partida real de formato 2 en `tests/fixtures/v0.1.1.json`.

Los perfiles se inicializan de forma determinista con semilla e ID. Los oficios, mochilas y reservas existentes se conservan. Se descartan la preferencia antigua, las prioridades individuales y el permiso de trabajos secundarios. La afinidad entre participantes se guarda por ID. Los diálogos activos requieren referencias recíprocas.

La migración conserva la fracción de crecimiento y adapta la cosecha en curso de 9 a 40 unidades de trabajo. Retira los futuros rebrotes de árboles talados y las órdenes automáticas sobre árboles todavía jóvenes. Alarga proporcionalmente la maduración pendiente de ejemplares jóvenes. Los arbustos conservan su fecha de rebrote. Las plantaciones se comprueban contra el mapa, caminos, edificios, depósitos y tareas. La prueba `tests/fixtures/v0.1.2.json` contiene una comunidad de diez habitantes de formato 3.

## Migración al formato 5

La versión 0.2.1 guarda y exporta el formato 5. Las partidas de formatos 1 a 3 pasan primero por las adaptaciones del formato 4. Al abrir una partida anterior el guardado automático utiliza otra ranura. La importación crea una copia independiente. Se avisa de la adaptación o del rechazo si no se puede validar. Conserva el original para volver a la versión anterior.

- Se mantienen generador, semilla, IDs de personas y edificios, inventarios, filtros y puestos existentes. Se inicia el horario común predeterminado. Las series se asignan por tipo en el orden de los planos conservados. Una cadena vacía recupera el nombre predeterminado.
- Los costes entregados a cada cabaña se ajustan a los nuevos máximos. El exceso queda en una pila recuperable junto a la vivienda o en su posición si el perímetro está ocupado. La madera ya transportada se conserva. Los siguientes árboles adultos dan cuatro. Los arbustos con rebrote ya previsto mantienen su fecha.
- La clave interna `field` pasa a representar la granja. De las 3 × 2 casillas de cada parcela terminada, la columna izquierda aloja la granja y las otras cuatro forman una zona. La primera cosecha conserva la escala original, la fase, el avance y las unidades pendientes. Se replanifican los viajes de trabajo agrícola. Se asigna una persona sin oficio por granja mientras sea posible. Las demás requieren asignación. Los planos sin terminar se convierten en planos de granja y necesitarán zona y personal.
- Las zonas de tala generales se vinculan al primer aserradero operativo. Si no hay ninguno, esperan a la terminación de uno y se anulan las solicitudes automáticas sin centro. Las plantaciones antiguas individuales se conservan.
- La fertilidad se vuelve a calcular a partir del mundo y se comprueba la media guardada de cada zona. La validación también comprueba huellas, series, turnos, puestos, reservas y compatibilidad de las tareas. La muestra `tests/fixtures/v0.2.json` incluye una cosecha en curso.

## Migración al formato 6 · Generaciones

- Ne v0.3 guarda en formato 6. Conserva el generador y la semilla. Los formatos 1 a 4 pasan por sus adaptadores históricos. El formato 5 de la v0.2.1 entra directamente en la conversión por casillas. Conserva el archivo original para volver al juego anterior.
- La unión de las áreas de una granja pasa a ser una única zona, aunque tenga huecos o partes separadas. Redibujar establece un rectángulo. Cada casilla recibe su fertilidad, la fase y la fracción de avance previas. En las zonas convertidas se distribuye exactamente lo ya cosechado y se vuelve a planificar el trabajo agrícola. Los rendimientos futuros se calculan con el nuevo equilibrio. El límite de 5 000 registros agrícolas se aplica ahora a casillas. Una importación que lo supere se rechaza completa.
- Las órdenes y zonas de reforestación se retiran. Los árboles ya plantados mantienen fecha y ubicación. Se ajusta proporcionalmente el avance de tala y preparación a su nueva duración.
- Se conserva la edad adulta, con mínimo de 18. Cantería comienza con la aptitud de recolección anterior. La familiaridad anterior se convierte a la nueva escala sin inventar parejas, progenitores o encuentros históricos. Se conservan los acontecimientos disponibles. No se pueden reconstruir sucesos ya descartados por la antigua crónica.
- La edad parcial, contactos, afinidades direccionales, ocho recuerdos recientes y ánimo pertenecen a cada persona. La etapa, el nivel de amistad, el árbol y la ocupación se deducen de los datos. El vencimiento de cada gestación es absoluto y se borra al crear al hijo. Se validan referencias familiares, reciprocidad de pareja, tutela y exclusión laboral de menores.
- La crónica y las fichas históricas crecen con la partida. Se mantiene el límite de importación de 12 MiB. La copia de prueba de formato 5 está en `tests/fixtures/v0.2.1.json`.
