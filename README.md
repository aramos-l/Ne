# Ne

**v0.3 · Generaciones**

Ne es un juego de construcción y simulación para navegadores de escritorio. Tú eliges dónde levantar la primera cabaña. Marcas los árboles que se pueden talar. El fundador consigue materiales, los transporta y construye. Con plazas de vivienda libres llegan más habitantes a pie. Con el tiempo, los habitantes hacen amistades, forman hogares y pueden tener hijos. Cada generación deja su huella en la crónica.

## Desarrollo

Usa Node.js 24 y npm. Desde la raíz del repositorio ejecuta lo siguiente.

```sh
npm ci
npm run dev
```

Abre la dirección de Vite en un navegador de escritorio. El juego funciona sin claves, servidor de aplicaciones ni servicios remotos. En Codex Cloud, usa el checkout existente en `/workspace/Ne`. Si el directorio de caché predeterminado de npm no admite escritura, ejecuta `export npm_config_cache=/workspace/.npm-cache` antes de instalar.

| Comando | Resultado |
| --- | --- |
| `npm run check` | Formato, organización de importaciones y análisis con Biome |
| `npm run typecheck` | TypeScript en modo estricto |
| `npm test` | Pruebas de simulación y persistencia |
| `npm run generations` | Simulación de 620 días con comprobación diaria de inventarios y guardado |
| `npm run build` | Tipos y compilación estática en `dist/` |
| `npm run preview` | Prueba local de la compilación |
| `npm run portable` | Compilación y copia autónoma en `dist/Ne.html` |

GitHub Actions ejecuta instalación reproducible, análisis, pruebas y compilación en cada push y pull request.

## Primera partida

1. Elige **Nueva partida**. Puedes conservar la semilla sugerida o escribir otra. Prueba con `Valle` para repetir el escenario de las pruebas.
2. Pulsa **R** y arrastra para marcar recursos. Cinco árboles adultos proporcionan las 18 unidades necesarias para la primera cabaña y sobran dos. También hacen falta cuatro de piedra. El fundador busca piedra y comida cercanas y usa el depósito provisional.
3. Pulsa **B** y coloca una cabaña. Puedes incluir árboles, piedras y arbustos en el plano. Se retirarán antes de empezar. Al cancelar quedan disponibles los materiales entregados y se mantienen las marcas manuales. Usa el lápiz de la ficha para poner un nombre o recuperar el original.
4. Cada cabaña tiene dos plazas adultas y dos familiares para menores. Las llegadas son graduales, incluso sin cultivos. Vigila las provisiones en la barra superior. Pulsa la cifra de población o **P** para consultar el bienestar. En **Horario** elige una actividad y pinta las horas de la aldea. Cada persona adapta la pauta a sus necesidades.
5. Construye una **Granja**, abre una plaza para elegir agricultor y pulsa **Zona de cultivo**. Arrastra un rectángulo libre cerca del agua. Consulta la fertilidad y cosecha previstas al seleccionar. Puedes activar la capa desde los controles del mapa. Usa **Redibujar** para ampliar o reducir la única zona de esa granja. Las casillas comunes conservan el cultivo.
6. Construye un **Aserradero** y delimita una **Zona de tala** desde su ficha. Admite dos leñadores. Las candidaturas se ordenan por habilidad y muestran el puesto actual. Los especialistas pueden ayudar en otros trabajos.
7. En **Reservas → Mantener en reserva**, compara las existencias con el objetivo. Cambia la cifra y confirma con Intro. Cero desactiva la reserva adicional. Siguen vigentes las obras, las órdenes manuales y el suministro básico de comida. Para madera cuenta el mayor objetivo local o general. Pasa el ratón sobre **!** para ver el impedimento o púlsalo para intervenir.
8. En **Construir** elige el camino de tierra y arrastra sobre suelo libre. Para retirarlo, traza el tramo con **Quitar camino**. Los habitantes ejecutan ambos encargos.
9. El **Puesto de cantera** ofrece dos plazas de cantero y permite delimitar una zona de extracción. Puedes conseguir piedra sin construirlo. Los árboles talados no vuelven a crecer. La reforestación queda suspendida.
10. En **Población** filtra por etapa vital. Selecciona una persona para ver sus relaciones, recuerdos y árbol familiar. Pulsa un nombre para seguir esa rama. La cruz distingue a los fallecidos. En la crónica puedes volver a abrir sus fichas.

| Control | Acción |
| --- | --- |
| WASD, flechas o arrastre | Desplazar la cámara |
| Rueda, C | Zoom y regreso al centro |
| Clic en un habitante | Ver su estado y seguirlo |
| Espacio, 1, 2, 3, 4 | Pausa y velocidades 1×, 2×, 5×, 10× |
| L | Crónica del asentamiento |
| Esc o clic derecho | Cancelar herramienta, cerrar panel o abrir el menú |

## Gestión del asentamiento

- Selecciona un árbol, roca o arbusto para ver sus unidades y la tarea. Cada recurso se obtiene en un lote al completar la recolección. El inventario personal admite cinco unidades.
- Selecciona los alimentos en la barra superior para ver consumo y autonomía. Hasta los doce años se consume una unidad al día, después dos. Con fertilidad 50, seis casillas dan en promedio diez alimentos y el crecimiento dura 63 horas de juego. Hay que preparar, sembrar, cuidar a mitad del crecimiento, cosechar y transportar. Los arbustos tardan entre 14 y 20,3 días en volver a dar bayas si el terreno sigue libre.
- Los adultos abastecen la despensa para tres días. Un hijo que cumple 18 permanece con su familia mientras busca otra vivienda. El reloj vital avanza un año cada seis días. El calendario de estaciones conserva su ritmo de dieciséis días por año. Selecciona la cabaña para ver nombres, actividades y despensa.
- Los almacenes admiten cien unidades compartidas. El cartel indica los filtros y los montones representan las existencias. Los filtros se pueden ajustar desde el plano. Las existencias anteriores siguen disponibles. Los porteadores vacían el depósito inicial donde haya sitio. Desaparece una vez vacío y sin reservas. Si una carga queda sin destino, se deja en el suelo para su recuperación.
- Al seleccionar un edificio, pasa el ratón por **Demoler** para consultar la recuperación. Puedes cancelar el desmontaje antes de que termine. La demolición recupera un 75 % por material, redondeado hacia abajo, y deja los bienes almacenados en el terreno hasta su retirada.

## Guardado y traslado

Conserva una copia original para volver a versiones anteriores. Ne v0.3 lee los formatos 1 a 6 y guarda en formato 6. Agrupa las áreas de cada granja y conserva el progreso por casilla y los alimentos pendientes. Cancela las plantaciones forestales sin completar. Las parcelas terminadas de la v0.2 se convierten en granjas con cultivo. Comprueba sus puestos tras la carga. Los costes sobrantes de las cabañas se recuperan como pilas. Las zonas de tala sin dueño se vinculan al primer aserradero disponible. **Menú → Partidas** permite guardar, cargar, exportar e importar. Cada minuto de partida abierta se actualiza una copia automática. Al ocultarse la página, la simulación se pausa e intenta guardar. Al volver, reanuda con Espacio. No se simula el tiempo durante el cierre.

IndexedDB pertenece al navegador, perfil y origen. Exporta una copia JSON antes de cambiar de equipo, dirección, perfil o versión de alojamiento. El almacenamiento de archivos abiertos directamente desde disco depende del navegador y puede estar restringido. Para conservar partidas de forma estable, usa siempre el mismo origen web y mantén copias exportadas. [Formato y validación](docs/SAVES.md).

## Despliegue estático

Con autorización del propietario, conecta el repositorio privado desde Vercel o Cloudflare Pages y elige la rama de producción. Selecciona la raíz del repositorio, Node 24, instalación con `npm ci`, compilación con `npm run build` y directorio de salida `dist`. Activa los despliegues automáticos de esa rama y verifica que la nueva versión abre una partida anterior. Mantén el mismo dominio, protocolo y puerto para conservar acceso al almacenamiento local. La privacidad del repositorio no determina la del sitio publicado. Revisa el control de acceso del alojamiento antes de publicarlo.

## Alcance

El crecimiento depende de las condiciones del asentamiento, sin un tope fijo de población. Las pruebas incluyen tres generaciones en un escenario con dos granjas. Las nuevas semillas tienen lagos, ríos, afluentes y costas. El agua es estática. La cámara puede explorar ambas orillas, pero los habitantes todavía no cruzan el agua. La búsqueda de rutas es acotada y los encargos inaccesibles se reintentan. Las estaciones marcan el calendario. Industrias y automatización avanzada quedan en la [hoja de ruta](docs/ROADMAP.md).

- [Documento maestro](docs/GAME_DESIGN.md)
- [Arquitectura](docs/ARCHITECTURE.md)
- [Dirección artística](docs/ART_DIRECTION.md) y [criterios de interfaz](docs/UI_GUIDELINES.md)
- [Historial de cambios](CHANGELOG.md)
- [Licencias de dependencias y tipografías](public/LICENSES.txt)
