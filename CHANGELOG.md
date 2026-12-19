# Cambios de Ne

## 0.3.0 · Generaciones

- Relaciones individuales, encuentros, amistades, recuerdos, parejas y hogares autónomos. Las cabañas distinguen dos plazas adultas y dos de menores. Los hijos adultos buscan vivienda sin perder la suya.
- Gestaciones de 4,5 días, nacimientos, cinco etapas de vida, aprendizaje y fallecimiento natural. Un año de vida dura seis días. Se conservan las familias, la historia y los materiales transportados.
- Árbol familiar navegable, fichas históricas, crónica con participantes, ocupación real y filtros de población por edad.
- Puesto de cantera y cantería. Leñadores, agricultores y canteros progresan del doble al triple de la velocidad básica en sus tareas. Cada árbol adulto sigue proporcionando cuatro maderas. Se suspende la reforestación.
- Granja de mayor volumen visual y una zona editable. Preparación, siembra, cuidados, crecimiento y cosecha por casilla. El crecimiento dura un 50 % más. Los carteles de almacén muestran los recursos admitidos sobre el tejado.
- Guardado en [formato 6](docs/SAVES.md) con migración desde los formatos anteriores. Se agrupan las zonas agrícolas sin perder lo recogido y se cancelan las plantaciones forestales pendientes.
- Pruebas de simulación, migración y relevo familiar. El escenario de tres generaciones se reproduce con `npm run generations`.

## 0.2.1 · Granjas y vida en la aldea

- La cabaña cuesta 18 de madera y 4 de piedra. Los árboles adultos aportan cuatro de madera y requieren replantación. Los arbustos tardan al menos catorce días en rebrotar.
- Las obras tienen en cuenta las existencias, los lotes reservados y las cargas en tránsito. Se puede colocar un plano sobre recursos y recorridos. Al empezar la obra se comprueban los accesos y se desvían las rutas afectadas.
- La vivienda disponible permite nuevas llegadas sin exigir cultivos. Población reúne bienestar y horario editable. Las actividades sociales reparten los puntos de encuentro.
- Nombres editables y numeración por tipo, barras con iconos y fichas estables. Las candidaturas se ordenan por habilidad. Los almacenes reparten visualmente el espacio según las existencias reales.
- Tala y reforestación desde el aserradero. Las granjas organizan agricultores y zonas con preparación, siembra, cuidados, crecimiento, cosecha y transporte. La capa de fertilidad muestra la ventaja de las riberas.
- Formato 5 con migración desde formatos 1 a 4. Las parcelas antiguas se adaptan y el exceso de materiales entregados a cabañas queda en el mapa. Consulta [las reglas de migración](docs/SAVES.md).

## 0.2.0 · Un lugar al que llamar hogar

- Los habitantes eligen sus tareas. Desaparecen las prioridades individuales y el permiso de trabajos secundarios. La asignación de puestos sigue en manos del jugador.
- Jornadas flexibles, regreso al refugio, cenas, paseos por la orilla, visitas a la hoguera y conversaciones con familiaridad compartida. Las fichas muestran bienestar, rasgos y habilidades que mejoran con la práctica.
- Mantener en reserva distingue existencias, meta y estado. Los avisos de accesibilidad, personal, zonas y almacenamiento ofrecen acciones contextuales.
- La tala deja claros permanentes. Reforestar crea encargos físicos y los nuevos árboles maduran en tres años. Las bayas conservan su rebrote.
- El cultivo crece en 42 horas del juego. La cosecha tiene duración, avance visible y trabajo recuperable. Se mantienen los diez alimentos por parcela y dos por persona al día.
- Refugios de paja y madera, aserraderos abiertos, carteles de admisión desde el plano y existencias visibles en los cobertizos.
- Partidas de formato 4 con migración desde 1, 2 y 3. Se mantiene la geografía. Las versiones anteriores requieren su copia original.

## 0.1.2 · Crecimiento y primeros oficios

- El generador 3 conecta lagos, afluentes y cauces con regiones costeras. Las partidas existentes mantienen el generador 1 o 2.
- Llegadas sucesivas a pie según plazas, comida, actividad agrícola, bienestar e infraestructura. Población muestra el motivo de espera.
- Filtros e indicadores desde el plano del almacén. Retirada física del contenido del depósito provisional antes de eliminarlo.
- Aserradero con dos puestos, tala y preparación al 150 %, salida de diez unidades y entrega directa. La preparación manual sigue disponible.
- Zonas de tala editables y objetivos individuales por recurso. Las obras ya no autorizan por sí solas la tala de árboles cercanos.
- Transporte como cuarta prioridad, trabajos secundarios opcionales, barras de necesidades y destinos de trabajo.
- Regeneración por tiempo simulado, árboles jóvenes y adultos, construcción y retirada de caminos con bonificación de movimiento.
- Guardado 3 con migración desde los formatos 1 y 2. Las versiones anteriores requieren las copias originales.

## 0.1.1 · Consolidación

- Generador 2 para partidas nuevas con orillas continuas y claros que varían según la semilla. Los mundos anteriores mantienen el generador 1.
- Paneles de recursos y capacidad real de inventario. La barra de recolección se dibuja por encima del escenario.
- Cultivo de dos días, diez alimentos por cosecha y consumo objetivo de dos por adulto y día. Despensas para tres días y estimación de autonomía.
- Entregas directas cuando convienen, depósitos de cien unidades por almacén, filtros y cobertizo abierto con sacos, cajas y madera.
- Desmontaje por encargo, recuperación física del 75 % por material y reasignación de vivienda. La cancelación de planos recupera todos los materiales entregados.
- Descanso en casa, paseos y visitas a la hoguera. La crónica conserva los hitos y omite cosechas y cancelaciones rutinarias.
- Guardado 2 con migración desde el formato 1. La versión anterior no abre los archivos nuevos.

## 0.1.0 · Los primeros habitantes

- Primera versión jugable en español con mapa procedural, cámara libre, seguimiento, noche y velocidades de simulación.
- Fundador autónomo, navegación, comida, descanso, recolección por áreas y reservas físicas de materiales.
- Hoguera, cabaña, almacén, cultivo y llegada de un segundo habitante. Prioridades individuales y crónica.
- Partidas locales en formato 1, guardado automático y manual, exportación e importación.
- Gráficos originales, documentación de diseño, pruebas, integración continua y compilaciones estática y portátil.
