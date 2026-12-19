# Ne

Dirección artística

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

## Recursos de la v0.1

Los sprites, pinceles de terreno, personajes y edificios se dibujan mediante código propio en `src/art`. Los iconos son trazados SVG originales. Fraunces se usa para la marca y títulos, Nunito para lectura y controles. Ambas se distribuyen localmente a través de Fontsource bajo SIL OFL 1.1. Los textos de licencia y atribuciones se incluyen en `public/LICENSES.txt`.

## Almacenes y rutinas en v0.1.1

El almacén es un cobertizo abierto con cubierta baja verde, postes, cajas, sacos y troncos. La cabaña conserva el tejado cálido y la luz de las ventanas. Las cargas se distinguen en manos del habitante. Una señal de sueño sobre la vivienda aparece solo durante el descanso interior.

## Paisaje y oficio en v0.1.2

El mar utiliza azules más profundos y una franja de arena más ancha que las riberas. Los árboles jóvenes conservan la variedad visual local a menor escala. Los caminos enlazan sus centros ligeramente desplazados mediante una base de tierra y otra de arena con motas irregulares.

El aserradero tiene cubierta inclinada de madera cálida, postes abiertos, banco, sierra, hacha y troncos. El material preparado se apila en la salida según las existencias. Los almacenes mantienen el tejado verde y los símbolos de los materiales admitidos a partir del 85 % de zoom, también sobre el plano.

## Refugios y trabajo en v0.2

La primera vivienda se reconoce por su planta redonda, sus postes desiguales atados, la abertura oscura y tres capas de paja. Las cubiertas varían entre ocre, miel y tierra. El refugio no emite luz. Solo la hoguera ilumina el suelo. La noche deja visibles los caminos y los cultivos.

El aserradero deja a la vista su banco de trabajo bajo un entramado abierto. En el almacén, la señal de madera suspendida del alero representa los filtros y el material del interior representa las existencias. Los planos usan la misma señal. Aparece desde el 80 % de zoom. Una caja indica admisión general y una raya indica cierre.

Se ve la tierra removida, después el brote y finalmente las dos tallas del árbol. La siega retira espigas según el avance. Las herramientas, el gesto de comer y las señales de conversación dependen de la actividad. Para futuras cabañas de madera se puede consultar el diseño previo en la revisión `987307a`.

## Ne v0.2.1

La cabaña conserva el perfil bajo y la paja del antiguo refugio. La granja es estrecha y se reconoce por el cereal en la entrada. Los surcos y las plantas ocupan la superficie delimitada. El almacén apila troncos, piedras y sacos según el contenido real, de abajo arriba. El cartel del tejado indica los filtros incluso durante la obra. Los símbolos se ocultan a gran distancia. Un pequeño martillo ocre distingue la retirada para construir de las marcas de recolección.

La capa de fertilidad usa cinco tonos semitransparentes de ocre a verde oscuro sobre suelo apto. Respetar la lectura de vegetación, riberas, personas y edificios. Reservar los contornos numerados para la gestión del centro seleccionado.

## Generaciones · v0.3

La granja conserva su huella y gana volumen visual con cubierta amplia, cestas y herramientas. Cada casilla refleja su propia siembra y madurez. El puesto de cantera se identifica por el tejadillo bajo, las piedras y el útil de mango largo. En el almacén, el tablero de madera sobre la cubierta lleva todos los iconos admitidos, incluso en los planos. El volumen apilado sigue el contenido real.

Los bebés aparecen envueltos en una cesta. La estatura distingue infancia y adolescencia. Las canas y la postura identifican a los mayores. El color personal permanece a lo largo de las etapas.
