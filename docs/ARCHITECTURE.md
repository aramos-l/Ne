# Arquitectura de Ne

El cliente estático usa TypeScript, Vite, Phaser 3 en modo Canvas y HTML/CSS. Phaser administra el ciclo de dibujo, la superficie y el redimensionado. El ilustrador compone texturas de terreno y sprites procedurales por profundidad. La cámara transforma coordenadas de pantalla en casillas. La interfaz traduce acciones de ratón y teclado a órdenes de gestión.

## Contrato de la simulación

El reloj avanza a pasos fijos de 100 ms simulados. El estado serializable contiene semilla, reloj, contadores de identidad, habitantes, designaciones, obras e inventarios. El terreno base se calcula en coordenadas globales por semilla. Los chunks son cachés descartables. Una lista de cambios por coordenada mantiene la extracción al volver a visitar una zona.

El planificador asigna trabajo por prioridad. Cada habitante conserva su encargo y carga. Las asignaciones activas reservan la extracción, el transporte y el trabajo de obra. Las rutas se calculan al aceptar o recuperar una tarea. Se llega hasta una casilla vecina antes de trabajar. Los planos sólidos se incorporan a la navegación desde su colocación. La entrega de materiales precede al avance de obra. Al cancelar, el material entregado queda físicamente disponible en el lugar y el que viaja vuelve al depósito.

## Persistencia y evolución

IndexedDB guarda instantáneas versionadas. El archivo JSON comparte el mismo contrato. Una única puerta de validación y migración precede a la restauración. Las importaciones reciben un espacio propio. El renderizado, la caché de terreno y los controles transitorios quedan fuera de las partidas. Los servicios externos no participan en el juego.

## Módulos de la v0.1.1

| Ruta | Responsabilidad |
| --- | --- |
| `src/main.ts` | Escena, reloj de fotogramas, textura Canvas y ajuste de tamaño en Phaser |
| `src/sim/content.ts` | Costes, rendimientos, ritmos y catálogo |
| `src/sim/model.ts` | Esquemas Zod y tipos persistentes |
| `src/sim/world.ts` | Hash, ruido continuo y caché de 96 chunks de 16 × 16 casillas |
| `src/sim/navigation.ts` | A* ortogonal, ocupación y acceso a los bordes de las obras |
| `src/sim/economy.ts` | Asignación residencial, autonomía, capacidad y saldos reservados |
| `src/sim/settlement.ts` | Avance de la sociedad, planificación, reservas y cambios de inventario |
| `src/art/` | Pinceles, suelo, naturaleza, aldea y composición por profundidad |
| `src/ui/` | Entradas, cámara, vistas HTML, iconos, estilos y diccionario español |
| `src/save.ts` | Validación de dominio, IndexedDB y portabilidad |

El tiempo de cada fotograma alimenta un acumulador limitado a 250 ms para evitar saltos tras un bloqueo. La velocidad se aplica antes de consumir los pasos fijos. Un día dura 300 segundos, una estación cuatro días y un año dieciséis. La animación ambiental tiene su propio reloj.

La extracción reserva una coordenada mediante su identificador de encargo. Una obra admite una sola asignación activa. Al reservar una carga, otras personas descuentan esa cantidad del saldo utilizable del depósito. La retirada física ocurre al llegar. La entrega mueve el contenido de la mochila al plano. Cada unidad tiene una sola ubicación.

La colocación comprueba terreno, objetos, rutas activas, accesos a almacenes y conectividad de la zona circundante. El cálculo de una ruta tiene un presupuesto de 2400 expansiones. Los intentos fallidos de extracción se apartan hasta un cambio en el terreno o un nuevo intento periódico. El radio de búsqueda automática es de diez casillas en cada eje desde el depósito inicial. Fuera de él, se pueden marcar recursos accesibles manualmente.

Las pruebas de integración de la simulación comparan la partida continua con la restaurada. Para la revisión gráfica, comprueba el menú, el fundador, la selección por área, los planos y sus entregas, el paso de la noche, los edificios terminados y el guardado en un navegador de escritorio.

## Generadores de mundo

La v0.1 repetía el eje del río cada 42 casillas y usaba una distribución inicial fija. El generador 1 conserva ese algoritmo. El generador 2 utiliza ruido continuo a varias escalas, una depresión elíptica próxima al inicio y un claro protegido. La semilla determina la posición y forma de la depresión y permuta los recursos del perímetro conservando el suministro. El núcleo sigue ofreciendo espacio edificable. Tanto el terreno visual como la transitabilidad consultan la misma función global de distancia a la orilla. Las masas de agua carecen de caudal, red fluvial, desniveles y salida al mar simulados.

## Logística y vida doméstica

Cada tarea identifica origen, destino, material y cantidad. Las reservas se deducen de las tareas vivas. Los viajes de retirada descuentan disponibilidad en origen y las descargas reservan espacio en destino. Cambiar un filtro libera entregas incompatibles y mantiene la carga en la mochila. La entrega directa compara rutas al plano y al depósito con la prioridad de construcción. El excedente vuelve a planificarse. Los transportes pendientes de una demolición liberan sus reservas, las personas conservan su carga y la huella continúa bloqueada hasta terminar. Entonces queda una pila accesible con los materiales recuperados y el inventario íntegro.

La vivienda se referencia por ID. Los residentes reservan una sola reposición simultánea por hogar. La comida pasa físicamente del origen a la mochila y de esta a la despensa. Cada comida descuenta una unidad. La autonomía incluye existencias, cosecha ya recogida, despensas y cargas en tránsito, sin producción futura. Es una estimación que presupone acceso a esas reservas.

La decisión de volver estima la duración del viaje con distancia Manhattan y velocidad según la carga. El recorrido real usa A*. Los trabajos largos comprobados cada segundo pueden interrumpirse. El avance de recolección, obra y desmontaje reside en la orden o edificio. Al regresar se elige de nuevo el encargo según las prioridades vigentes. El descanso interior se representa al llegar al borde de la vivienda. No hay navegación interior.
