# Arquitectura de Ne

El cliente estático usa TypeScript, Vite, Phaser 3 en modo Canvas y HTML/CSS. Phaser administra el ciclo de dibujo, la superficie y el redimensionado. El ilustrador compone texturas de terreno y sprites procedurales por profundidad. La cámara transforma coordenadas de pantalla en casillas. La interfaz traduce acciones de ratón y teclado a órdenes de gestión.

## Contrato de la simulación

El reloj avanza a pasos fijos de 100 ms simulados. El estado serializable contiene semilla, reloj, contadores de identidad, habitantes, designaciones, obras e inventarios. El terreno base se calcula en coordenadas globales por semilla. Los chunks son cachés descartables. Una lista de cambios por coordenada mantiene la extracción al volver a visitar una zona.

El planificador asigna trabajo por prioridad. Cada habitante conserva su encargo y carga. Las asignaciones activas reservan la extracción, el transporte y el trabajo de obra. Las rutas se calculan al aceptar o recuperar una tarea. Se llega hasta una casilla vecina antes de trabajar. Los planos sólidos se incorporan a la navegación desde su colocación. La entrega de materiales precede al avance de obra. Al cancelar, el material entregado queda físicamente disponible en el lugar y el que viaja vuelve al depósito.

## Persistencia y evolución

IndexedDB guarda instantáneas versionadas. El archivo JSON comparte el mismo contrato. Una única puerta de validación y migración precede a la restauración. Las importaciones reciben un espacio propio. El renderizado, la caché de terreno y los controles transitorios quedan fuera de las partidas. Los servicios externos no participan en el juego.
