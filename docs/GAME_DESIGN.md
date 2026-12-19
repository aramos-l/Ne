# PROYECTO NE — Documento maestro de desarrollo

## 1. Objetivo general

Desarrollar desde cero un videojuego sandbox de construcción, gestión, simulación social y automatización, denominado Ne.

El videojuego debe permitir observar y dirigir la evolución de una sociedad desde su primer habitante hasta la formación de una comunidad compleja, autosuficiente y tecnológicamente avanzada.

Debe ser una experiencia relajante, contemplativa, profunda y emergente, sin un objetivo final obligatorio.

El desarrollo se realizará principalmente mediante Codex Cloud, utilizando un repositorio privado de GitHub y con la intención de jugar directamente desde un navegador web.

## 2. Identidad del jugador

El jugador no controla a un personaje físico. Representa la conciencia colectiva invisible del asentamiento, que perdura a través de las generaciones.

Los habitantes desconocen su existencia. Interpretan las decisiones del jugador como ideas, iniciativas y necesidades propias.

El jugador determina:

- Construcciones y planificación urbanística.
- Profesiones y prioridades laborales.
- Recolección de recursos.
- Objetivos productivos.
- Investigación tecnológica.
- Organización económica.
- Expansión territorial.

Los habitantes ejecutan físicamente estas decisiones.

El jugador no puede generar recursos mágicamente, construir edificios instantáneamente ni controlar directamente los movimientos de los personajes.

No existen poderes sobrenaturales, maná ni recursos espirituales.

La conciencia colectiva es una justificación narrativa del papel del jugador, no un sistema de poderes sobrenaturales ni una mecánica que limite artificialmente sus decisiones.

El verdadero protagonista del videojuego es el asentamiento y su historia a través de las generaciones.

## 3. Principios fundamentales

- Los habitantes son personas, no herramientas.
- El jugador orienta; los habitantes ejecutan.
- La automatización debe conseguirse progresivamente.
- La dificultad debe residir en prosperar, no en evitar constantemente la muerte.
- El mundo debe resultar interesante incluso cuando el jugador no interviene.
- Cada asentamiento debe desarrollar su propia historia.
- No existe una única forma correcta de jugar.
- La complejidad debe surgir de la interacción entre sistemas coherentes.
- Evitar mecánicas de juego incremental basadas exclusivamente en acumular cantidades.
- Priorizar siempre la experiencia jugable frente a la cantidad de funcionalidades.
- Favorecer la profundidad de las mecánicas frente a la complejidad de su interfaz.
- El videojuego debe ser agradable de observar incluso cuando no se está interactuando con él.

## 4. Dirección artística

Este apartado tiene una importancia prioritaria.

El videojuego debe tener una estética 2D cenital ligeramente ilustrada, suave, cálida, orgánica, acogedora y visualmente agradable.

Buscar una sensación de pequeño mundo vivo o cuento ilustrado interactivo.

No es obligatorio utilizar pixel art tradicional. Se permite y se prefiere una estética ilustrada de mayor resolución si permite conseguir formas más orgánicas, suaves y atractivas.

Características:

- Formas redondeadas y naturales.
- Colores pastel moderadamente saturados.
- Praderas verdes luminosas.
- Bosques con diferentes tonalidades.
- Agua azul turquesa suave.
- Caminos de tierra cálidos.
- Edificios de madera y tejados de tonos naturales.
- Personajes pequeños, simpáticos y visualmente diferenciables.
- Sombras suaves.
- Animaciones fluidas.
- Transiciones naturales entre terrenos.
- Vegetación con variaciones visuales.
- Iluminación ambiental agradable.
- Profundidad visual mediante superposición de elementos y orden de renderizado.
- Interfaz limpia, ligera y elegante.

Paleta cromática orientativa:

- Pradera: #A8C98B
- Bosque: #739C72
- Caminos: #E3CBA2
- Agua: #8EBFCB
- Madera: #B58B67
- Tejados: #D49B83
- Luz cálida: #F4E9D5
- Noche: #8494AF

La paleta es una referencia, no una limitación estricta. Utilizar variaciones cromáticas para proporcionar riqueza visual y evitar una apariencia plana.

Evitar expresamente:

- Estéticas oscuras, lúgubres o agresivas.
- Contornos negros gruesos.
- Pixel art excesivamente rígido.
- Colores demasiado saturados.
- Personajes representados mediante simples cuadrados.
- Árboles representados únicamente mediante círculos básicos sin detalle.
- Emojis utilizados como gráficos definitivos.
- Terrenos que parezcan tableros cuadriculados.
- Interfaces industriales, pesadas o excesivamente oscuras.
- Oscuridad nocturna que dificulte observar el mundo.
- Apariencia de prototipo técnico o demostración de un motor gráfico.
- Repetición visual excesiva de árboles, piedras, plantas y otros elementos naturales.

Aunque internamente exista una cuadrícula, esta no debe resultar evidente durante el juego normal. Mostrarla únicamente cuando sea útil, por ejemplo, durante la colocación de construcciones.

La noche debe utilizar tonos azulados suaves, manteniendo una visibilidad adecuada. Las hogueras y ventanas iluminadas deben generar una sensación cálida.

Introducir pequeños detalles ambientales siempre que sean viables:

- Movimiento de las copas de los árboles.
- Reflejos y movimiento del agua.
- Humo de chimeneas y hogueras.
- Hierba, flores y pequeñas variaciones del suelo.
- Animaciones de trabajo y descanso.
- Transiciones suaves entre momentos del día.

Utilizar gráficos originales, generados proceduralmente o mediante recursos vectoriales y sprites propios. También se permiten recursos externos con licencias compatibles, siempre que se documente su procedencia y exista coherencia artística.

No copiar recursos gráficos de otros videojuegos.

La estética debe estar presente desde la primera versión, aunque algunos recursos gráficos iniciales sean provisionales.

Separar los recursos gráficos de la lógica del juego para poder mejorar o sustituir los sprites sin modificar la simulación.

## 5. Diseño de interfaz y experiencia de usuario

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

## 6. Mundo

El mundo debe ser procedural, prácticamente infinito, determinista y persistente.

Debe generarse mediante una semilla y dividirse en chunks.

Contendrá progresivamente:

- Praderas.
- Bosques.
- Ríos.
- Lagos.
- Montañas.
- Costas.
- Pantanos.
- Cuevas.
- Diferentes biomas y recursos naturales.

Evitar generar o simular innecesariamente regiones alejadas.

La generación de terreno y recursos debe ser independiente del orden en que se visiten los chunks.

Las transiciones entre chunks no deben producir cortes visibles ni inconsistencias.

Las modificaciones realizadas por los habitantes deben permanecer guardadas.

Guardar preferentemente la semilla y las modificaciones del mundo, evitando almacenar innecesariamente todo el terreno procedural sin modificar.

La cámara será libre, con desplazamiento mediante teclado y ratón, zoom suave y posibilidad de seguir a un habitante.

No limitar artificialmente la exploración mediante bordes visibles del mapa.

La zona inicial debe contener suficientes recursos accesibles para evitar partidas inviables debido a una mala generación procedural.

En futuras versiones, el mundo incluirá dinámicas naturales como regeneración de vegetación, reproducción de animales, fertilidad del terreno y variaciones estacionales.

## 7. Habitantes y simulación social

Cada habitante será una entidad individual persistente.

Podrá disponer de:

- Identificador único.
- Nombre.
- Edad.
- Apariencia.
- Personalidad.
- Habilidades.
- Profesión.
- Vivienda.
- Necesidades.
- Relaciones.
- Familia.
- Inventario.
- Historial de acontecimientos.
- Aspiraciones personales.

Separar conceptualmente su comportamiento en tres ámbitos.

**Vida personal autónoma:** descanso, alimentación, ocio, amistades, relaciones sentimentales, familia y decisiones personales.

**Vida profesional compartida:** el jugador determina profesiones, prioridades y objetivos; los habitantes organizan y ejecutan las tareas.

**Desarrollo colectivo:** dirigido fundamentalmente por el jugador.

El jugador debe poder confiar en que sus decisiones estratégicas se ejecutarán siempre que existan recursos, trabajadores y condiciones suficientes.

La autonomía de los habitantes no debe provocar que ignoren constantemente las órdenes de gestión.

Los habitantes deberán poder formar parejas, tener descendencia, envejecer y morir naturalmente en futuras versiones.

La simulación social debe permitir que aparezcan historias emergentes sin depender de acontecimientos completamente guionizados.

El envejecimiento debe ser lento. Es preferible que una generación dure demasiado tiempo a que los habitantes desaparezcan antes de que el jugador pueda desarrollar un vínculo emocional con ellos.

El jugador debe poder conocer a varias generaciones de una misma familia.

En futuras versiones, incorporar árboles genealógicos, recuerdos y acontecimientos históricos relevantes.

No utilizar modelos de lenguaje ni servicios externos para simular los comportamientos de los NPCs.

Utilizar sistemas de comportamiento, necesidades, prioridades, relaciones y rasgos de personalidad.

Los habitantes deben tener una vida reconocible más allá de sus tareas productivas.

## 8. Tiempo y dificultad

Incluir pausa y velocidades de simulación x1, x2, x5 y x10.

Configuración temporal inicial orientativa:

- Día: 5 minutos reales a velocidad normal.
- Estación: 4 días.
- Año: 16 días.

Estos valores deben ser fácilmente configurables.

Separar el ritmo de envejecimiento del equilibrio de las tareas productivas cuando sea necesario.

No acelerar artificialmente las generaciones para mostrar funcionalidades que pertenecen a etapas posteriores.

La supervivencia debe ser moderada y poco agobiante. Las carencias básicas afectarán principalmente al bienestar, productividad y crecimiento del asentamiento.

No convertir el juego en una gestión constante de emergencias.

Evitar inicialmente acontecimientos catastróficos que puedan destruir completamente el progreso del jugador.

La dificultad debe surgir de la organización del trabajo, las cadenas productivas, las decisiones económicas, la planificación urbanística y la eficiencia logística.

La simulación debe pausarse automáticamente al ocultar la pestaña del navegador. Al regresar, conservar el estado de pausa para evitar que la simulación continúe inesperadamente.

No debe transcurrir tiempo cuando el juego esté cerrado.

Permitir pausar instantáneamente mediante un atajo de teclado.

## 9. Construcción y producción

Las construcciones se realizarán mediante planos colocados por el jugador.

Los habitantes deberán obtener los materiales, transportarlos y realizar físicamente el trabajo.

Los recursos no deben aparecer de la nada.

Progresivamente se implementarán:

- Almacenes.
- Talleres.
- Agricultura.
- Ganadería.
- Carpintería.
- Metalurgia.
- Mercados.
- Transporte.
- Investigación.
- Maquinaria.
- Energía hidráulica y eólica.
- Electricidad.
- Automatización avanzada.

No establecer un límite tecnológico definitivo.

Las cadenas de producción deben tener coherencia física y logística.

El jugador podrá establecer reservas objetivo, prioridades y órdenes permanentes en futuras versiones.

Por ejemplo, mantener una cantidad determinada de madera almacenada o fabricar herramientas cuando las existencias desciendan por debajo de un umbral.

La distribución de edificios, distancias, almacenes y rutas de transporte deberá tener consecuencias sobre la eficiencia del asentamiento.

La automatización debe permitir delegar progresivamente las tareas repetitivas que inicialmente requieren intervención del jugador.

Evitar que aumentar la población implique necesariamente aumentar la cantidad de micromanagement.

En futuras versiones, implementar tecnologías que permitan sustituir progresivamente el trabajo manual por maquinaria y sistemas de transporte automatizados.

## 10. Arquitectura técnica

Utilizar:

- TypeScript.
- Vite.
- Phaser como motor gráfico 2D.
- HTML y CSS para la interfaz.
- IndexedDB para la persistencia de partidas.

Utilizar versiones estables y compatibles de las dependencias.

El videojuego debe funcionar en navegadores de escritorio, sin servidor de aplicaciones ni servicios externos obligatorios.

Separar claramente:

- Simulación.
- Renderizado.
- Generación procedural.
- Gestión de chunks.
- Gestión de entidades.
- Navegación y pathfinding.
- Sistema de tareas.
- Inventarios y recursos.
- Construcción.
- Interfaz de usuario.
- Recursos gráficos.
- Persistencia.
- Traducciones.
- Configuración y definiciones de contenido.

Utilizar una simulación independiente de la frecuencia de renderizado.

Diseñar el sistema para permitir en el futuro cientos o miles de habitantes, sin implementar optimizaciones prematuras innecesarias.

Evitar búsquedas de rutas completas en cada fotograma y recorridos indiscriminados de todas las entidades.

Incorporar mecanismos de reserva de recursos y tareas para evitar que varios habitantes intenten utilizar simultáneamente los mismos materiales.

Utilizar identificadores persistentes para las entidades.

Utilizar datos versionados para las partidas guardadas.

Preparar mecanismos de migración de partidas entre versiones.

Priorizar la compatibilidad con partidas anteriores. Si una modificación requiere romper dicha compatibilidad, documentarlo explícitamente.

Evitar:

- Dependencias innecesarias.
- Archivos monolíticos.
- Código duplicado.
- Funcionalidades abandonadas.
- Sistemas paralelos que resuelvan el mismo problema.
- Implementaciones provisionales que permanezcan indefinidamente.
- Abstracciones innecesarias.
- Acumulación de código muerto.

No crear una arquitectura excesivamente compleja para funcionalidades que todavía no existen. Preparar extensibilidad mediante límites claros entre módulos y modelos de datos coherentes.

## 11. Repositorio y desarrollo mediante Codex Cloud

El proyecto se desarrollará en el repositorio de GitHub Ne.

Trabajar sobre el repositorio existente. Si únicamente contiene un README y archivos iniciales, inicializar ahí el proyecto.

No crear proyectos duplicados ni carpetas raíz innecesarias.

Configurar una estructura de archivos clara.

Mantener actualizados:

- README.md: instalación, ejecución y descripción del proyecto.
- AGENTS.md: instrucciones permanentes de desarrollo.
- docs/GAME_DESIGN.md: documento de diseño actualizado.
- docs/ART_DIRECTION.md: dirección artística y reglas visuales.
- docs/UI_GUIDELINES.md: principios de diseño de interfaz.
- docs/ARCHITECTURE.md: arquitectura y decisiones técnicas.
- docs/ROADMAP.md: planificación de versiones.
- CHANGELOG.md: cambios realizados.

El documento maestro debe quedar incorporado a la documentación del repositorio para que futuras sesiones de Codex puedan recuperar el contexto del proyecto.

AGENTS.md debe recoger las reglas fundamentales que deben respetarse durante todo el desarrollo, incluyendo especialmente la dirección artística y el principio de mínima interfaz.

Configurar los scripts necesarios para:

- Instalar dependencias de forma reproducible.
- Ejecutar el entorno de desarrollo.
- Compilar el videojuego.
- Ejecutar pruebas.
- Comprobar tipos.
- Comprobar la calidad del código.

Incluir y mantener el archivo de bloqueo de dependencias.

Preparar integración continua mediante GitHub Actions para comprobar compilación, tipos y pruebas.

No incorporar credenciales, secretos, tokens ni datos personales al repositorio.

No almacenar node_modules ni archivos de compilación innecesarios en Git.

No modificar la visibilidad del repositorio.

Trabajar mediante cambios revisables y commits coherentes.

Al finalizar cada tarea, informar de los archivos modificados, comprobaciones realizadas y limitaciones pendientes.

## 12. Publicación y acceso desde navegador

El objetivo es poder desarrollar y jugar al videojuego desde distintos ordenadores, sin necesidad de instalar herramientas de desarrollo en ellos.

Preparar el proyecto para desplegarse como una aplicación web estática.

La compilación de producción debe generar todos los archivos necesarios para alojar el juego en plataformas como Vercel o Cloudflare Pages.

No introducir un backend inicialmente.

No requerir bases de datos remotas, claves API ni servicios de pago.

Evitar dependencias de servicios externos durante la ejecución del videojuego.

La compilación debe poder ejecutarse mediante un comando estándar y producir una carpeta de distribución.

Documentar cómo conectar el repositorio con una plataforma de alojamiento y configurar despliegues automáticos.

No publicar el videojuego en servicios externos, cambiar permisos ni configurar recursos de pago sin autorización del propietario.

Permitir que futuras versiones del juego se desplieguen sin eliminar automáticamente las partidas locales compatibles.

## 13. Guardado y portabilidad de partidas

Implementar persistencia local mediante IndexedDB.

Incluir:

- Guardado automático periódico.
- Guardado manual.
- Restauración de partidas.
- Conservación de la semilla.
- Conservación de entidades e identificadores.
- Inventarios.
- Tareas.
- Construcciones.
- Modificaciones del mundo.
- Fecha y estado de la simulación.

Implementar un sistema de exportación e importación de partidas mediante archivos descargables.

El usuario debe poder exportar una partida desde el ordenador del trabajo e importarla posteriormente en otro ordenador.

Utilizar un formato estructurado, versionado y documentado.

Validar los archivos importados antes de utilizarlos.

La importación no debe sobrescribir silenciosamente otras partidas.

No ejecutar código incluido en los archivos de guardado.

No introducir todavía autenticación, cuentas de usuario ni sincronización en la nube.

Preparar la arquitectura para permitir una futura sincronización si resulta necesaria.

Advertir discretamente al jugador cuando un error de almacenamiento impida guardar correctamente la partida.

## 14. Primera versión jugable — v0.1

Implementar únicamente una primera experiencia integrada que permita completar el ciclo inicial del juego.

### 14.1. Mundo y representación

- Menú principal con Nueva partida, Continuar y acceso a partidas guardadas.
- Generación procedural mediante semilla.
- Mundo extensible mediante chunks.
- Praderas, árboles, piedras, arbustos y agua.
- Terreno visualmente atractivo y coherente con la dirección artística.
- Cámara libre y zoom suave.
- Animaciones ambientales sencillas.
- Ciclo de día y noche.

### 14.2. Primer habitante

- Comenzar con un único fundador adulto.
- Generar su nombre, apariencia y características básicas.
- Mostrar su información al seleccionarlo.
- Permitir seguirlo con la cámara.
- Incorporar comportamiento autónomo básico.
- Navegación alrededor de obstáculos.
- Animaciones o movimientos que permitan distinguir sus actividades.
- Comportamiento básico de descanso y tiempo libre.
- Capacidad de recuperar una tarea cuando esta se interrumpa o resulte temporalmente imposible.

No permitir al jugador controlar directamente el movimiento del fundador.

### 14.3. Recolección

- Designar árboles y piedras para recolectar.
- Permitir seleccionar áreas de recolección.
- Generar tareas para los habitantes.
- Obtener madera y piedra mediante trabajo real.
- Transportar y almacenar recursos.
- Mostrar inventarios y reservas disponibles.

Resolver explícitamente cómo se almacenan los primeros materiales antes de disponer de un almacén construido, por ejemplo, mediante un pequeño inventario personal y zonas de depósito provisionales.

El fundador debe poder iniciar el asentamiento sin depender de herramientas o materiales que requieran edificios todavía inexistentes.

### 14.4. Construcción

Implementar planos para:

- Hoguera.
- Cabaña.
- Almacén.
- Parcela agrícola.

Los habitantes deben conseguir los materiales y realizar el trabajo necesario.

Mostrar progreso de construcción y materiales pendientes mediante información contextual.

Impedir duplicaciones de recursos, reservas negativas o colocación de edificios en terrenos inválidos.

Permitir cancelar planos y devolver correctamente los materiales que proceda recuperar.

Evitar situaciones en las que los habitantes queden atrapados por las construcciones.

### 14.5. Agricultura

- Preparación de una parcela.
- Plantación.
- Crecimiento.
- Cosecha.
- Almacenamiento de alimentos.

Implementar una mecánica inicial sencilla de recolección de alimentos silvestres para abastecer al fundador antes de que pueda cultivar.

La agricultura debe ser útil desde el principio, pero no convertirse en una fuente constante de emergencias.

### 14.6. Población

Permitir la llegada de un segundo habitante cuando existan unas condiciones básicas de alojamiento y abastecimiento.

La llegada debe suceder en un periodo razonable de juego para que la primera etapa no resulte excesivamente lenta.

El segundo habitante debe aparecer físicamente en el mundo y desplazarse hasta el asentamiento.

Implementar un panel de población y una asignación sencilla de prioridades laborales.

No implementar todavía el sistema completo de familias, reproducción ni envejecimiento, pero preparar el modelo de datos para su incorporación posterior.

### 14.7. Interfaz

Incluir:

- Fecha y hora del mundo.
- Controles de velocidad y pausa.
- Recursos disponibles.
- Herramientas de construcción y recolección.
- Panel contextual de habitantes y edificios.
- Registro básico de acontecimientos.
- Ayudas contextuales discretas.
- Menú de guardado y ajustes.

La interfaz debe ser agradable, intuitiva y poco intrusiva.

Aplicar estrictamente los principios de mínima interfaz establecidos anteriormente.

No añadir secciones de funcionalidades futuras, botones sin implementar ni grandes bloques explicativos sobre el potencial del videojuego.

### 14.8. Guardado

Implementar todas las funcionalidades básicas de guardado, restauración, importación y exportación descritas anteriormente.

### 14.9. Equilibrio inicial

Ajustar los costes de construcción, duración de tareas, velocidades de movimiento y condiciones de llegada de nuevos habitantes.

El inicio debe resultar activo y satisfactorio, incluso con un único trabajador.

Como objetivo provisional de equilibrio, intentar que un jugador nuevo pueda establecer una primera vivienda y comenzar a formar su comunidad durante sus primeros 15-30 minutos de juego a velocidad normal.

Este objetivo no debe imponerse artificialmente si perjudica la coherencia de las mecánicas.

No confundir un envejecimiento lento con un comienzo de partida excesivamente lento.

## 15. Criterios de aceptación

La primera versión se considerará terminada cuando sea posible:

1. Iniciar una partida nueva.
2. Explorar un entorno visualmente agradable.
3. Observar al fundador actuar autónomamente.
4. Designar recursos para recolectar.
5. Colocar el plano de una vivienda.
6. Ver al fundador obtener materiales y construirla.
7. Crear un almacén y una parcela agrícola.
8. Recibir a un segundo habitante.
9. Distribuir tareas entre ambos.
10. Guardar, cerrar y recuperar la partida correctamente.
11. Exportar una partida e importarla de nuevo.
12. Compilar una versión de producción lista para alojarse en una web estática.

Comprobar también:

- Que la generación es determinista.
- Que los recursos no se duplican.
- Que los inventarios no contienen cantidades negativas.
- Que los habitantes no quedan bloqueados indefinidamente.
- Que las tareas pueden recuperarse o cancelarse correctamente.
- Que las velocidades de simulación funcionan correctamente.
- Que la pausa detiene realmente la simulación.
- Que ocultar la pestaña pausa el videojuego.
- Que las modificaciones del terreno permanecen al descargar y volver a cargar chunks.
- Que no existen errores graves de rendimiento en una partida normal.
- Que la interfaz no oculta innecesariamente el mundo.
- Que los elementos gráficos respetan la dirección artística.
- Que los controles resultan comprensibles sin grandes cantidades de texto.
- Que no existen errores de JavaScript relevantes durante una sesión normal.

## 16. Hoja de ruta orientativa

- v0.1 — Los primeros habitantes: mundo, recolección, construcción y agricultura.
- v0.2 — Un lugar al que llamar hogar: rutinas personales, viviendas, necesidades y ocio.
- v0.3 — Una comunidad: relaciones, familias, descendencia y generaciones.
- v0.4 — Los primeros oficios: profesiones, talleres y logística.
- v0.5 — Un pueblo próspero: comercio, servicios, economía y urbanismo.
- v0.6 — El conocimiento: investigación, inventos y primeras máquinas.
- v0.7 — La revolución tecnológica: energía, industria y automatización.
- v0.8 — Más allá del horizonte: expediciones y nuevos asentamientos.

Esta hoja de ruta es orientativa y estará sujeta a cambios según las pruebas de jugabilidad.

No implementar de manera anticipada todas estas funcionalidades.

No añadir a la interfaz elementos pertenecientes a versiones futuras.

## 17. Forma de trabajo

Antes de implementar, establecer una arquitectura razonable y documentarla.

A continuación, desarrollar la primera versión jugable completa, trabajando por etapas y comprobando cada sistema.

No limitarse a generar una propuesta, una maqueta estática o una descripción del código. Crear los archivos, implementar las funcionalidades y ejecutar las comprobaciones disponibles.

Organizar el trabajo mediante hitos pequeños y verificables:

1. Inicialización, arquitectura y herramientas.
2. Generación procedural y representación gráfica.
3. Cámara e interacción.
4. Entidades, navegación y tareas.
5. Recolección e inventarios.
6. Construcción.
7. Agricultura y población.
8. Interfaz y persistencia.
9. Equilibrado, pruebas y revisión visual.
10. Compilación y documentación.

Realizar pruebas automatizadas para los sistemas fundamentales.

Si se dispone de herramientas de navegador, ejecutar el videojuego y revisar visualmente la experiencia.

Comprobar mediante capturas y pruebas de interacción:

- Menú principal.
- Mundo inicial.
- Selección de habitantes.
- Recolección de recursos.
- Colocación de planos.
- Construcciones terminadas.
- Interfaz durante una partida normal.
- Representación nocturna.

Corregir problemas de representación, interacción y jugabilidad.

No considerar suficiente que la compilación termine correctamente. Una compilación correcta no garantiza una buena experiencia de juego.

Si alguna comprobación no puede realizarse debido a las limitaciones del entorno de Codex Cloud, indicarlo expresamente.

No afirmar que una funcionalidad está verificada si no ha podido probarse.

Tomar decisiones técnicas y artísticas razonables de manera autónoma cuando no estén especificadas.

No introducir sistemas ajenos al alcance de esta primera versión.

Si el alcance resulta demasiado grande para una sola tarea, priorizar una implementación funcional y coherente de los sistemas fundamentales. Dejar el trabajo parcial en un estado compilable, documentando exactamente qué falta, en lugar de simular funcionalidades incompletas.

Al finalizar, explicar brevemente:

- Cómo ejecutar el videojuego.
- Qué funcionalidades están operativas.
- Qué pruebas se han realizado.
- Qué decisiones técnicas relevantes se han tomado.
- Qué limitaciones permanecen.
- Cómo desplegar el videojuego desde el repositorio.

La prioridad absoluta es conseguir una primera experiencia jugable, coherente, agradable y visualmente acogedora, sobre la que podamos seguir construyendo Ne.

Recordar siempre que el mundo y sus habitantes son los protagonistas. La interfaz, la tecnología y los sistemas de gestión existen para permitir al jugador disfrutar de ellos.

## 18. Consolidación v0.1.1

Se mantiene el ciclo jugable del apartado 14. Las nuevas partidas usan el generador 2 y las antiguas conservan el original. La diversidad inicial se obtiene variando orillas y recursos alrededor de un claro viable. La hidrografía completa se reserva para una actualización específica.

El jugador puede filtrar el contenido de cada almacén y encargar o cancelar demoliciones. Los residentes llevan los materiales directamente a las obras cercanas cuando resulta conveniente. Una vivienda admite dos personas y reserva espacio para seis alimentos por residente. Cada adulto necesita dos al día. La parcela produce diez tras dos días de crecimiento y el trabajo de cosecha, con dos viajes de hasta cinco unidades. Las bayas sostienen el arranque. La vivienda, el descanso y la comida generan trayectos autónomos visibles.

La crónica recoge fundación, llegadas, construcciones y demoliciones. Los contadores de producción y consumo se guardan por separado. La migración y el comportamiento logístico se detallan en SAVES.md y ARCHITECTURE.md.

## 19. Crecimiento y primeros oficios en v0.1.2

El fundador puede construir todo el asentamiento sin un oficio. Marcar recursos es una orden directa. Dibujar una zona autoriza la tala automática en su interior cuando hay demanda. El resto del bosque permanece intacto. Los habitantes prefieren ejemplares adultos de cinco unidades a jóvenes de dos. Las bayas reaparecen tras 4 a 5,8 días y los árboles jóvenes tras 6 a 8,7 días. Necesitan otros seis días para madurar. Si el terreno está ocupado, el rebrote espera.

La primera llegada necesita una cama, dos alimentos y 22 segundos simulados en condiciones adecuadas. Las siguientes requieren una cama libre, alimento almacenado para un día de la población ampliada, cultivos en crecimiento o maduros capaces de cubrir el consumo teórico de la población actual y una hoguera o un almacén. El tiempo de acogida avanza si nadie está llegando, el hambre de todos está por debajo de 80 y la energía es de al menos 10. Tras cada llegada se acumulan otros tres cuartos de día en esas condiciones. Una plaza admite una persona. La llegada se representa caminando hasta la vivienda.

El aserradero cuesta doce unidades de madera y cuatro de piedra. Hasta dos personas pueden ocuparlo. El trabajo básico se reparte en 34 segundos de tala y diez de preparación. El leñador realiza ambos trabajos al 150 % de velocidad y prepara los troncos en el aserradero. El transporte y los desplazamientos conservan su coste. La salida admite diez unidades. Los costes de los edificios anteriores se mantienen.

La reserva general y las de cada aserradero se coordinan por el máximo solicitado. Los objetivos adicionales se desactivan con cero. Se mantienen los encargos manuales, los materiales pendientes de obra y una reserva básica de alimento de un día, con un mínimo de tres unidades. El profesional atiende primero su oficio si tiene la recolección habilitada. Los demás trabajos dependen de sus prioridades y del permiso de trabajos secundarios. Comer, dormir, abastecer la despensa y terminar de colocar la propia carga siguen siendo autónomos.

Los caminos de tierra cuestan cuatro segundos de trabajo por casilla, sin materiales, tanto al construir como al retirar. El desplazamiento recibe un factor de 1,25 al entrar en una casilla terminada. Los caminos dejan de funcionar al terminar la retirada.

## 20. Un lugar al que llamar hogar · v0.2

Estas reglas sustituyen las prioridades personales, el rebrote de árboles y los tiempos agrícolas de las versiones anteriores. El jugador orienta el asentamiento mediante planos, zonas, designaciones, reservas y puestos de trabajo. Los habitantes deciden cómo organizar su día. Toda actuación sobre el terreno exige presencia física.

### Jornada y decisiones

El día de referencia comienza a las 06:00. Tras desayunar y aprovisionarse, se trabaja de 08:00 a 12:00 y de 13:00 a 17:00. La tarde se dedica a la vida doméstica y al ocio. El sueño habitual abarca de 22:00 a 06:00. Los horarios individuales varían unos minutos. Los trayectos pueden empezar antes y una tarea casi terminada puede alargarse. Se reservan los materiales solo mientras hay un encargo activo. Al cambiar de actividad se conserva el avance en el mundo.

Las necesidades personales y la escasez de comida pueden alterar el plan. El leñador atiende de preferencia su zona y la reforestación. Cuando todos tienen oficio, alternan también las tareas esenciales. El resto del trabajo se elige según urgencia, distancia, aptitud y tiempo desde la última labor de esa categoría. Una persona libre puede colaborar en cualquier labor. Las rutas fallidas dejan disponibles los demás trabajos.

El estado de cada reserva distingue desactivación, espera, producción, cobertura y bloqueo. Las obras y la alimentación básica siguen generando demanda con el objetivo a cero. Dormir, terminar otra tarea y esperar una entrega son situaciones normales. Si la única fuente está al otro lado de un río, una alerta debe indicar el problema de acceso. Un árbol marcado al alcance permite volver a trabajar y retira el aviso de falta de zona.

### Personas y hogar

- La laboriosidad cambia la extensión de la jornada. La vitalidad influye en el despertar y el gasto de energía. La responsabilidad modifica la anticipación y la decisión de terminar un encargo. La curiosidad orienta la exploración y la recolección. La sociabilidad influye en los encuentros, su duración y el valor de la compañía.
- La experiencia en madera, recolección, construcción, agricultura y manipulación de cargas mejora con el tiempo efectivo de trabajo. Su ventaja máxima es del 22 %. El oficio de leñador conserva su factor de 1,5 en tala y preparación especializada. Viajar no otorga experiencia.
- En tiempo libre se puede pasear, ir a la orilla, visitar la hoguera, volver al refugio o conversar. Dos personas cercanas comparten una conversación y acumulan familiaridad al completarla. El bienestar refleja hambre, energía, vivienda, ocio, trato social y esfuerzo reciente. Es una medida informativa.
- El refugio tiene dos plazas y tres días de despensa por residente. Hay una sola reposición simultánea por hogar. Comer antes de agotar una ración conserva la saciedad sobrante. El consumo de referencia sigue siendo de dos unidades por día y persona.

### Bosque y alimentación

La tala deja el terreno despejado indefinidamente. Los arbustos sí rebrotan. Reforestar encarga una plantación por clic o una retícula espaciada cada dos casillas sobre un área de hasta 16 × 16. Se evitan caminos, huellas, agua, recursos, rutas ocupadas y cierres de paso. Se asume que hay semillas locales. Plantar requiere doce unidades de trabajo y se puede cancelar antes de terminar. La semilla brota al 10 % del ciclo y se convierte en árbol joven al 40 %. La madurez llega a los tres años, 48 días del juego. Solo los adultos entran en la tala automática. Cortar manualmente un árbol joven da dos unidades frente a cinco del adulto. Para obtener más madera a corto plazo se pueden autorizar nuevos bosques.

Una parcela de seis casillas pasa por preparación, siembra, 42 horas de crecimiento y cosecha. La siega requiere cuatro unidades de trabajo por casilla más 1,6 por alimento, cuarenta en total. A rendimiento inicial son unos veinte segundos simulados de trabajo efectivo. Al terminar aparecen diez alimentos, cinco en la mochila y cinco en la parcela. Hace falta espacio para evacuar cada lote. El ciclo deja margen para las pausas y los dos viajes. Cinco parcelas cercanas, un almacén y despensas han sostenido a diez adultos en la prueba de Valle. La distancia y la disponibilidad de manos pueden alterar ese equilibrio.

## 21. Granjas y vida en la aldea · v0.2.1

Esta revisión sustituye los valores y las reglas anteriores que cambian a continuación. El jugador orienta el trabajo mediante planos, zonas, oficios y reservas. Cada habitante organiza su actividad concreta.

### Primeros pasos

La vivienda primitiva se llama Cabaña y cuesta 18 de madera y 4 de piedra. Mantiene sus dos plazas. El resto de costes permanece igual. Cada árbol adulto da cuatro unidades, uno joven da dos y los tocones no rebrotan. Los arbustos vuelven a dar bayas al cabo de 14 a 20,3 días si el lugar sigue siendo apto. Cada adulto consume dos alimentos al día.

Una cama disponible permite la llegada de otra persona, aunque aún no haya agricultura ni provisiones. La primera espera es de 22 segundos simulados y las siguientes duran tres cuartos de día. Solo se admite una llegada en camino a la vez. La persona ya cuenta como residente durante el trayecto. La alimentación sigue siendo responsabilidad de la comunidad.

Los nombres se numeran al colocar planos por tipo, sin reutilizar números. Un nombre personalizado se puede borrar para recuperar el original. Los almacenes comparten cien plazas entre todos los recursos admitidos. Los filtros y el contenido pueden diferir.

### Trabajo y vida cotidiana

- El coste pendiente de las obras se compara con las existencias, las cargas, los troncos y las extracciones comprometidas. Se busca antes el material necesario para avanzar. Las órdenes manuales siguen vigentes aunque se haya cubierto una reserva.
- Un plano puede ocupar recursos recolectables y rutas. Se despeja antes de recibir materiales. Las tareas exclusivas de despeje se retiran al cancelar. Los recursos ya obtenidos permanecen. La solidez empieza con el trabajo físico de construcción, una vez comprobados los accesos y la salida de los ocupantes.
- La tala automática y la reforestación se delimitan desde el aserradero. El despeje y las marcas manuales son independientes. Los árboles plantados maduran en tres años. Retirar una zona conserva los ejemplares plantados.
- El horario común se edita por horas. Inicialmente se duerme de 22 a 6, se desayuna de 6 a 8, se trabaja de 8 a 12 y de 14 a 18, se come y descansa de 12 a 14 y queda tiempo libre de 18 a 22. Los rasgos personales desplazan las transiciones. Se mantienen los viajes anticipados, el trabajo parcial y las pausas por necesidades.
- Los participantes en el ocio eligen un lugar libre en el perímetro. Las visitas no bloquean la navegación de los demás.

### Agricultura

Una granja de 1 × 2 cuesta cuatro de madera y admite hasta tres agricultores. Desde ella se asignan zonas rectangulares de suelo libre de hasta 16 × 16 cada una. Un agricultor trabaja una zona a la vez. Varias personas pueden atender zonas diferentes. La superficie, la habilidad, los viajes y el almacenamiento determinan la producción efectiva. Al cambiar los límites se reinicia la siembra, previa confirmación. Hay que retirar primero la cosecha pendiente. Eliminar una zona deja la comida recogida en una pila.

El terreno se prepara al crear el cultivo. Se siembra, se cuida a mitad del crecimiento y se cosecha. Se necesita espacio de entrega para retirar la producción en lotes de hasta cinco unidades. La fertilidad depende del paisaje y de la proximidad al agua hasta ocho casillas. A 50 sobre 100, seis casillas dan diez alimentos y necesitan 42 horas de crecimiento. El rendimiento varía hasta un 23 % y el tiempo hasta un 16 % en sentido inverso. La duración real del ciclo también incluye trabajo, pausas, espera de cuidados y transporte. Quedan fuera el riego, los pozos, la pesca y la hidratación.

## 22. Generaciones · v0.3

Este apartado actualiza la v0.2.1. El jugador proporciona vivienda, terreno y oportunidades de trabajo. Cada habitante elige sus amistades, su pareja y su proyecto familiar. Se puede consultar la historia, sin intervenir en esas decisiones.

### Tiempo, aprendizaje y relaciones

Un año de vida equivale a seis días simulados. Las estaciones y el calendario histórico siguen durando cuatro y dieciséis días respectivamente. La pausa detiene ambos relojes.

| Edad | Vida cotidiana |
| --- | --- |
| 0–2 | Bebés junto al hogar y atención preferente a la despensa. |
| 3–11 | Juego, paseos cortos y amistades. |
| 12–17 | Mayor autonomía y observación del trabajo de los adultos. |
| 18–64 | Acceso al empleo, búsqueda de alojamiento propio y posible formación de pareja. |
| 65 en adelante | Conservación del oficio y transmisión de conocimientos. Más descanso y pérdida gradual de velocidad física. |

Hasta cumplir doce años se consume un alimento al día. A partir de entonces se consumen dos. Los menores quedan fuera de los puestos y de las tareas productivas. La personalidad puede cambiar durante el desarrollo. La vejez termina de manera natural entre los 73 y los 92 años, según la semilla y el individuo.

Cada persona recuerda por separado cómo le ha ido con otra. Las conversaciones, la convivencia, la coincidencia en un centro y el ocio compartido pueden reforzar una amistad o crear fricciones. Influyen el carácter, el esfuerzo reciente y el tiempo sin contacto. La compañía elegida depende de esas experiencias. Los recuerdos afectan al ánimo, que se atenúa con el tiempo.

Para formar pareja se requieren dos adultos libres, al menos cinco encuentros, seis días de trato, afinidad mutua de 44 y compatibilidad de 0,52. Se excluyen parientes con antepasados comunes y responsables directos. El duelo reciente aplaza la decisión. Cumplir las condiciones permite un intento diario con probabilidad base del 32 %.

### Familias y vivienda

Una cabaña cuesta 18 de madera y 4 de piedra. Hay dos plazas de adulto y dos para menores. La inmigración aprovecha únicamente las plazas adultas libres de viviendas sin sobreocupación. Primero se busca sitio en la vivienda de la pareja, después una cabaña vacía y finalmente un intercambio seguro de compañeros. Sin solución se pospone la convivencia.

Con cuatro días de hogar estable, bienestar mínimo de 68, edades de 20 a 45, afinidad mutua superior a 50, comida para 1,5 días y capacidad familiar se puede iniciar una gestación. La probabilidad diaria parte del 17 % y varía con la relación y la personalidad. Se reserva una plaza durante 4,5 días. El siguiente intento espera entre dos y tres años de vida tras el nacimiento. Si desaparece la vivienda se espera un nuevo alojamiento antes de completar el nacimiento.

Al cumplir 18 años se conserva la identidad, los vínculos y lo aprendido. Si faltan plazas independientes se permanece junto a la familia. La sobreocupación resta seis puntos de bienestar. Tras un fallecimiento se libera el puesto y se conservan las cargas en el mapa. Los menores permanecen con el progenitor superviviente o buscan un adulto responsable, con preferencia familiar. La crónica conserva los acontecimientos y el árbol familiar permite visitar a personas fallecidas.

### Oficios y paisaje

Los especialistas trabajan al doble de la velocidad básica al empezar y progresan hasta el triple. El bono general por experiencia se aplica solo al trabajo no especializado. Se conservan las habilidades al cambiar de oficio. La tala requiere 50 unidades de trabajo y la preparación otras 14. Un árbol adulto proporciona cuatro maderas. La reforestación se suspende hasta desarrollar la silvicultura. Los árboles plantados en versiones anteriores siguen madurando y los talados no reaparecen.

El puesto de cantera ocupa 2 × 1, cuesta ocho maderas y dos piedras y admite dos canteros. Su única zona permite extraer las rocas del mapa según la demanda. Sin zona de cantera se mantiene la búsqueda inicial de piedra. Las órdenes explícitas siguen disponibles.

Cada granja admite tres agricultores y trabaja una única zona rectangular de hasta 16 × 16. Al redibujar se conservan las casillas comunes. Fuera del nuevo límite se pierde lo sembrado y se recupera lo ya recogido. Cada casilla se prepara, siembra, cuida y cosecha por separado. El crecimiento base se multiplica por 1,5 y alcanza 63 horas con fertilidad 50. Se mantienen los ajustes de tiempo de hasta el 16 % y de rendimiento de hasta el 23 %. Un agricultor puede combinar cosechas cercanas en su mochila de cinco unidades. Con menos de dos días de comida se permite ayuda de trabajadores generales.
