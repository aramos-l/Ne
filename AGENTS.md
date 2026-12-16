# Ne
Antes de cambiar el juego, lee docs/GAME_DESIGN.md (documento maestro), docs/ARCHITECTURE.md, docs/ART_DIRECTION.md y docs/UI_GUIDELINES.md. Limita la v0.1 a los apartados 14 y 15. Trabaja en este repositorio, sin duplicarlo.

- Protagonistas del juego: el asentamiento y sus habitantes. El jugador orienta, nunca mueve personas, crea bienes ni edifica al instante. Respeta transporte, reservas, autonomía y conservación de materiales.
- Mundo 2D cenital ilustrado, cálido, orgánico, luminoso y variado desde el inicio. Sombras suaves, profundidad y animación ambiental. Sin cuadrícula permanente, formas de marcador, emojis, contornos negros ni recursos copiados.
- Interfaz mínima en español. Mundo a pantalla completa, controles compactos, paneles contextuales descartables, contraste y ayuda breve. Evita textos decorativos, publicidad, paneles permanentes y botones de funciones futuras.
- Mantén la simulación determinista independiente de Phaser, gráficos y DOM. Separa contenido, traducciones y lógica. Conserva IDs y partidas mediante migraciones. Sin backend, IA externa ni progreso fuera de la pestaña.
- Usa npm ci, npm run dev, npm run check, npm test y npm run build. Verifica además en navegador los flujos afectados y revisa capturas. Documenta cambios, pruebas y límites en español. Mantén README, documentos de diseño, arquitectura, hoja de ruta y CHANGELOG al día.
- No incluyas secretos ni datos personales. No cambies visibilidad ni publiques sin autorización.
- Al terminar cada tarea con cambios en Ne, compruébalos, crea commits coherentes y envíalos siempre a GitHub (aramos-l/Ne). Usa la rama solicitada o, por defecto, main. Respeta las protecciones de rama y el trabajo ajeno. Evita los envíos forzados. Verifica el commit remoto e informa de la rama y el resultado. Esta autorización cubre el envío del código al repositorio, sin autorizar despliegues externos.
