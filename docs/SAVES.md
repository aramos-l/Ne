# Partidas de Ne · versión 1

Cada exportación es un objeto JSON UTF-8. El contrato ejecutable se encuentra en `src/sim/model.ts`. Un archivo de importación debe ocupar menos de 12 MiB.

| Campo | Contenido |
| --- | --- |
| `version`, `seed` | Versión entera y semilla de 1 a 64 caracteres |
| `clock`, `speed`, `welcome` | Segundos simulados desde las 08:00 iniciales, velocidad (0 en pausa) y tiempo de acogida |
| `next` | Próximo ID, superior a los ya asignados |
| `people` | Identidad, posición, apariencia, necesidades, prioridades, carga, tarea, destino, reserva, ruta y progreso |
| `sites` | Planos y edificios con materiales entregados, avance y ciclo agrícola |
| `stores` | Inventarios del depósito inicial, almacenes y pilas recuperables |
| `orders` | Designaciones activas por posición, recurso e identificador |
| `cleared` | Mapa de coordenadas `x,y` al tipo de recurso retirado |
| `events` | Últimos 40 acontecimientos con hora y datos de traducción |

La base IndexedDB `ne-partidas` guarda cada instantánea en `slots` con ID local y fecha. Las copias manuales e importaciones reciben un ID aleatorio nuevo. Al abrir una de ellas se crea una rama de guardado automático independiente. Los archivos exportados solo contienen el estado de la simulación.

El importador analiza JSON como datos, comprueba el esquema y verifica cantidades, identificadores, huellas, tipos de recurso, rutas y referencias de trabajo. Los textos variables se escapan para mostrarlos. No se ejecutan instrucciones del archivo. La validación no certifica que una partida proceda de una sesión original.

La primera versión reconoce únicamente el formato 1. Para introducir otro formato, añade una migración explícita en `decode` antes del análisis del esquema actual, conserva una muestra de prueba anterior y comprueba la continuación de una tarea en tránsito. Si el algoritmo de generación cambia, conserva la versión previa para semillas existentes o documenta la ruptura en CHANGELOG.
