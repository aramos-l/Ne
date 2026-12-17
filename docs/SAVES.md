# Partidas de Ne · versión 3

Cada exportación es un objeto JSON UTF-8. El contrato ejecutable se encuentra en `src/sim/model.ts`. Un archivo de importación debe ocupar menos de 12 MiB.

| Campo | Contenido |
| --- | --- |
| `version`, `generator`, `seed` | Formato 3, generador 1, 2 o 3 y semilla de 1 a 64 caracteres |
| `clock`, `speed`, `welcome` | Segundos simulados desde las 08:00 iniciales, velocidad (0 en pausa) y tiempo de acogida |
| `next` | Próximo ID, superior a los ya asignados |
| `people` | Identidad, posición, apariencia, necesidades, prioridades, carga, vivienda, descanso interior, tarea, destino, reserva, ruta y progreso |
| `sites` | Planos y edificios con materiales entregados, avance y ciclo agrícola, cosecha por retirar, despensa, filtros y avance de demolición |
| `stores` | Inventarios del depósito inicial, almacenes y pilas recuperables |
| `orders` | Designaciones activas por posición, recurso, trabajo acumulado e identificador |
| `goals`, `zones` | Objetivos globales y rectángulos de tala con ID, dos extremos y centro asignado o 0 |
| `roads` | Casillas con ID, avance, construcción terminada y retirada pendiente |
| `regrowth`, `gathered` | Próximo rebrote o madurez por coordenada y extracción acumulada por tipo desde el formato 3 |
| `cleared` | Mapa de coordenadas `x,y` al tipo de recurso retirado |
| `harvested`, `eaten` | Unidades cosechadas y consumidas desde la creación o migración |
| `events` | Últimos 40 acontecimientos con hora y datos de traducción |

La base IndexedDB `ne-partidas` guarda cada instantánea en `slots` con ID local y fecha. Las copias manuales e importaciones reciben un ID aleatorio nuevo. Al abrir una de ellas se crea una rama de guardado automático independiente. Los archivos exportados solo contienen el estado de la simulación.

El importador analiza JSON como datos, comprueba el esquema y verifica cantidades, identificadores, huellas, tipos de recurso, rutas y referencias de trabajo. Los textos variables se escapan para mostrarlos. No se ejecutan instrucciones del archivo. La validación no certifica que una partida proceda de una sesión original.

## Migración desde la v0.1

`decode` trata los archivos de formato 1 como mundos del generador 1. Los conserva incluso tras sucesivos guardados e importaciones. El identificador de generador es obligatorio en el formato 2. Las partidas nuevas usan el generador 3.

Las obras conservan cantidades, progreso y coordenadas. Las tareas de recolección transfieren su avance a la orden. El porcentaje de cultivo se conserva al pasar de 165 a 600 segundos. El nuevo equilibrio alimentario se aplica al continuar. Las viviendas asignan plazas y comienzan con despensas vacías. Los almacenes admiten todos los tipos inicialmente. Si ya superan cien unidades, conservan el contenido y esperan a que haya espacio. Las entradas antiguas de cosechas y cancelaciones se retiran de la crónica.

## Migración al formato 3

Desde el formato 2 se conserva el generador guardado. Ambos formatos anteriores incorporan objetivos a cero, zonas y caminos vacíos, transporte normal y trabajos secundarios permitidos. Se reinicia el tiempo de acogida. Los recursos que ya estaban retirados siguen así. Las nuevas extracciones de árboles y arbustos programan su rebrote. Las órdenes existentes se conservan como designaciones explícitas y las talas en curso mantienen el porcentaje completado en la primera fase. La preparación se realiza al terminarla.

Cada habitante guarda el centro de trabajo, el permiso de trabajos secundarios y la carga de troncos sin preparar. El edificio guarda objetivo, salida y producción acumulada. Cada orden automática indica su origen y, para madera, una zona válida. Se validan referencias, plazas, cargas y solapamientos. El depósito provisional tiene ID 2. Puede faltar incluso si hay cero almacenes después de una demolición.

Al abrir una copia automática antigua se genera otra ranura de formato 3. El guardado antiguo permanece en IndexedDB. La exportación nueva siempre usa el formato 3. Para volver a la v0.1 o v0.1.1, utiliza una copia original. El archivo de prueba `tests/fixtures/v0.1.json` procede de una partida anterior con dos habitantes y las cuatro construcciones. También se prueba una partida real de formato 2 en `tests/fixtures/v0.1.1.json`.
