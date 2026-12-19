# Ne

Diseño de interfaz y experiencia de usuario

Este apartado es una prioridad de diseño y debe respetarse durante todo el desarrollo.

Ne debe parecer un videojuego comercial, no una aplicación web, un dashboard administrativo ni una página de presentación que contiene un videojuego.

El mundo es el elemento protagonista de la pantalla.

### 5.1. Principio de mínima interfaz

Mostrar únicamente la información necesaria en cada momento.

No añadir títulos, subtítulos, descripciones, eslóganes, textos introductorios, tarjetas informativas ni explicaciones redundantes por motivos decorativos.

Cada elemento visible debe justificar su presencia mediante una utilidad real para el jugador.

Evitar especialmente:

- Encabezados innecesarios.
- Subtítulos que repiten el significado de un título.
- Párrafos explicativos permanentes.
- Textos de bienvenida durante la partida.
- Descripciones debajo de botones cuya función ya resulta evidente.
- Etiquetas que repiten información mostrada mediante iconos.
- Grandes tarjetas para mostrar un único dato.
- Insignias y etiquetas decorativas sin utilidad.
- Textos publicitarios o motivacionales.
- Secciones de interfaz que ocupan espacio sin aportar funcionalidad.
- Estéticas propias de aplicaciones SaaS.
- Paneles excesivamente grandes, márgenes exagerados y espacios vacíos artificiales.

Ejemplos de textos que no deben aparecer permanentemente:

- Bienvenido a Ne, tu aventura comienza aquí.
- Gestiona tus recursos para construir una comunidad próspera.
- En esta sección puedes consultar la información de tus habitantes.
- Explora las posibilidades de construcción.
- Cada decisión importa.

Si una funcionalidad necesita explicación, utilizar una ayuda contextual discreta, un tooltip o una indicación temporal que pueda descartarse.

No eliminar etiquetas necesarias para la accesibilidad, legibilidad o comprensión de controles ambiguos.

### 5.2. Distribución general

Durante la partida, el mundo debe ocupar prácticamente toda la pantalla.

Utilizar como punto de partida:

- Barra superior compacta con recursos, población y fecha.
- Controles temporales pequeños.
- Barra inferior de herramientas de gestión.
- Paneles contextuales que aparecen al seleccionar habitantes, edificios u objetos.
- Menús secundarios desplegables.
- Notificaciones discretas que no interrumpan innecesariamente la partida.

Los paneles deben poder cerrarse fácilmente.

No mostrar permanentemente grandes paneles laterales si el jugador no los necesita.

Evitar que la interfaz oculte una parte importante del escenario.

Utilizar iconografía propia o coherente, evitando emojis y combinaciones de estilos gráficos incompatibles.

### 5.3. Menú principal

El menú principal debe ser sencillo, atmosférico y elegante.

Mostrar únicamente las opciones necesarias, como:

- Nueva partida.
- Continuar.
- Cargar partida.
- Ajustes.

No incluir una descripción comercial del videojuego, listas de características, tarjetas promocionales ni grandes bloques de texto.

Priorizar una escena ambiental del mundo como fondo.

### 5.4. Idioma

El idioma inicial del videojuego será el español.

Utilizar textos breves, naturales y consistentes.

Preparar una estructura de traducciones que permita añadir otros idiomas posteriormente sin modificar la lógica del juego.

### 5.5. Tutorial y descubrimiento

No implementar inicialmente un tutorial largo y obligatorio.

Facilitar el aprendizaje mediante:

- Tooltips.
- Ayudas contextuales.
- Información asociada a herramientas.
- Indicaciones visuales.
- Mensajes breves cuando una acción no pueda realizarse.
- Una guía opcional accesible desde el menú.

El jugador debe poder descubrir las mecánicas experimentando.

### 5.6. Controles

Priorizar una interacción cómoda mediante ratón y teclado.

Incluir atajos coherentes para las acciones frecuentes.

Evitar que los atajos interfieran con formularios, menús o campos de texto.

La interacción debe funcionar correctamente a diferentes resoluciones de escritorio.

La interfaz debe mantener un contraste suficiente, aunque la dirección artística sea suave y acogedora.

## Aplicación en v0.1.1

La cifra de alimentos abre un desglose de existencias, tránsito, consumo y autonomía. Las capacidades y filtros aparecen únicamente al seleccionar su entidad. Las cantidades de materiales recuperables se consultan sobre Demoler. Durante la recolección, una barra en la última capa del mundo sustituye la marca de la tarea. El panel del recurso conserva la cifra exacta de unidades y el porcentaje de trabajo.

## Reservas, oficios y crecimiento en v0.1.2

Reservas reúne las tres cantidades y la edición de zonas. El valor cero desactiva la reserva adicional. El resaltado y el identificador de las zonas se ven durante la gestión. Construir agrupa los caminos de tierra, su retirada y el aserradero. Los filtros se muestran desde el plano.

Población muestra el impedimento actual o el tiempo de acogida que falta bajo condiciones favorables. Cada persona tiene cuatro selectores compactos con icono y nombre accesible. Las barras expresan energía disponible en verde y hambre acumulada en naranja, con valor al pasar el puntero. Los puestos se gestionan desde el centro o la ficha de cada habitante.

## Decisiones colectivas en v0.2

Los selectores de prioridades y el permiso de trabajos secundarios se retiran. Los puestos siguen siendo editables. La ficha de habitante reúne actividad, destino, jornada, necesidades, bienestar y pertenencia al hogar. Los rasgos y habilidades se despliegan a petición. Una actividad de ocio conserva su nombre aunque exista un encargo pendiente en el asentamiento.

Mantener en reserva separa las existencias de la cifra editable. La ayuda sobre el objetivo explica su reposición. Un signo de exclamación por recurso abre la gestión pertinente y su ayuda indica la causa. Evitar duplicar avisos como eventos históricos. La selección de terreno para reforestar se activa desde Reservas. La herramienta muestra una instrucción mientras está activa.

## Ne v0.2.1

- Población se abre desde la cifra de habitantes y plazas de la barra superior o con P. La lista muestra el bienestar. Horario permite elegir actividad y pintar horas con clic o arrastre. El restablecimiento afecta solo a la partida actual.
- Reservar una altura estable para actividad y destino. Usar nombres visibles, iconos con ayuda, cifras y desplegables. Los identificadores internos y las coordenadas quedan fuera de la ficha.
- El lápiz permite nombrar edificios y planos. Usar el nombre predeterminado como referencia estable. En los puestos, ordenar por habilidad relevante e indicar el otro centro cuando corresponda.
- Las zonas se gestionan desde su aserradero o granja. Mostrar fertilidad, media y producción prevista durante la selección agrícola. Mantener el acceso manual a la capa junto a los controles de cámara.

## Generaciones · v0.3

- Mostrar en la cabecera total de vivos, adultos alojados frente a capacidad adulta y menores. En Población filtrar por etapa, con edad, profesión y bienestar. En la vivienda separar plazas de menores, reservas y sobreocupación.
- Vincular residentes, participantes de la crónica y familiares a sus fichas. En el árbol, los familiares cambian el foco y el nombre central abre la ficha. Identificar con † y cursiva a los fallecidos. Las relaciones y recuerdos son de consulta.
- La granja resume el trabajo pendiente por fase y despliega el detalle de casillas. Redibujar conserva la intersección. El puesto de cantera gestiona su propia zona, puestos y producción. No ofrecer plantación forestal.
