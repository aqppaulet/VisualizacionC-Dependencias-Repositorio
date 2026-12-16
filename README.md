# CTraceViz · Memoria, punteros y dependencias en C

CTraceViz permite explorar las llamadas entre archivos de C y seguir el origen de un valor en los ejercicios con traza. Para empezar, pruebe una escritura indirecta. Abra **index.html** para explorar los cuatro ejercicios sin instalar dependencias. Pulse **Siguiente** hasta el final de «Dos punteros» y seleccione **y**. En B y C, el árbol enlaza la lectura de *p con la escritura de 10 mediante *q. Cada nodo lleva al paso que produjo ese valor. El mapa presenta regiones conceptuales y direcciones didácticas. Las flechas muestran a qué objeto apunta cada puntero. En «Función que devuelve un puntero», avance hasta la instrucción de retorno para ver cómo desaparece el marco de la función y permanece el bloque reservado en el heap. El ejemplo también muestra un objeto estático inicializado en Datos y otro con valor inicial cero en BSS.

## Explorar un repositorio

Abra **Explorar un repositorio** y elija una carpeta local. También puede iniciar `python3 servidor.py`, abrir el laboratorio en el navegador y usar **Cargar desde GitHub** con una dirección pública como `https://github.com/antirez/linenoise`. GitHub proporciona una copia de la rama predeterminada. El importador admite hasta 40 MiB comprimidos, 15 000 entradas y 20 MB de texto. Para proyectos más grandes, seleccione una subcarpeta local.

Puede filtrar por ruta, leer archivos de texto y seleccionar una función de C. El mapa muestra la línea de cada llamada y permite saltar a su definición cuando identifica un único destino en los archivos `.c` y `.h` indexados. Las bibliotecas, los nombres ambiguos y las llamadas indirectas pueden quedar sin resolver. Se omiten directorios habituales de dependencias y artefactos. El análisis admite hasta 500 kB por archivo y 20 MB de fuentes C por carpeta.

La **Ciudad del repositorio** representa las carpetas como bloques verdes y los archivos como edificios azules. La altura refleja cuántos archivos hay en una carpeta o cuántas funciones se detectaron en un archivo. Seleccione una carpeta para entrar y un archivo para abrir su código. Al seleccionar una función, las flechas se acotan a sus destinos identificados. Los destinos que aparecen agrupados en una carpeta se pueden inspeccionar desde el mapa de llamadas.

**Ver memoria del bloque** abre el visualizador de Stack, Heap, Datos, BSS y Texto en el primer paso registrado de la selección. Para asociar otros programas, importa un `trazas.js` generado por el laboratorio o el JSON equivalente. La asociación exige coincidencia del fuente por líneas, con la excepción de las anotaciones `// @` y los espacios al final. Las trazas incorporadas se reconocen automáticamente al abrir `casos/`. El navegador lee los archivos localmente y el grafo se extrae del texto de C. Las aristas indican llamadas candidatas. El contenido de memoria procede de una traza asociada.

La actividad en pareja permite anotar el recorrido y descargar las líneas que lo respaldan. El mapa de archivos toma como referencia [Hansen et al., VISSOFT 2025](https://doi.org/10.1109/VISSOFT67405.2025.00023). La actividad se inspira en [Krause-Glau, Bader y Hasselbring, VISSOFT 2022](https://oceanrep.geomar.de/id/eprint/57647/1/Vissoft2022.pdf). La pareja comparte la misma pantalla durante la actividad. Las vistas de repositorio se mantienen fuera de las pruebas A/B/C.

## Ejecutar con el tutor

Desde esta carpeta, con Python 3.9 o superior:

    python3 servidor.py

Abra http://127.0.0.1:8000. Las condiciones A y B funcionan sin modelo. Para C, ejecute un servicio local Ollama en el puerto 11434 con un modelo de chat instalado. Por ejemplo, con Ollama disponible, descargue el modelo una vez mediante `ollama pull qwen2.5:3b`. Para otro modelo use `MODELO_TUTOR=nombre python3 servidor.py`. El servidor del laboratorio escucha únicamente en el equipo local.

En C, escriba una explicación y pulse **Pedir una pista**. El servidor deriva preguntas admisibles del paso observado. El LLM recibe el evento, la explicación y esas opciones, y escoge la pregunta mediante un índice. Se valida el índice antes de mostrar la pista. Es una intervención de selección adaptativa con redacción acotada. Una respuesta inválida o un modelo desconectado producen un aviso y un evento de fallo. Para replicar un piloto guarde la versión de Ollama y el identificador exacto del modelo usado.

## Procedencia y reproducción de las trazas

    python3 generar.py
    python3 -m unittest -v

La generación necesita un compilador C11 disponible como `cc` (configurable con `CC`). Cada archivo de casos/ contiene C real y comentarios que declaran sus operaciones observadas. El generador añade registros de direcciones leídas antes de la instrucción y captura el valor escrito después. Ejecuta el binario y resuelve las direcciones reales a nombres de objetos. Cada lectura conserva el paso de la última escritura al mismo objeto. Tomar la dirección de una variable no implica leer su contenido. Una reserva tiene identidad propia, y al liberarla se retira del mapa de memoria viva. Las instantáneas se reconstruyen en el navegador a partir de los eventos.

El alcance abarca cuatro ejemplos instrumentados: alias, redirección, reserva y liberación de un entero, y retorno de un puntero a memoria dinámica. La sección Texto enumera las funciones del ejemplo. Se observan accesos a objetos completos y sus tamaños en la plataforma de compilación. Las lecturas se declaran manualmente. El prototipo no analiza programas arbitrarios, solapamientos parciales, concurrencia ni dependencias de control. Las pruebas comprueban reproducción, productores de cada lectura, ciclo de vida y validación de la respuesta del tutor.

## Piloto reproducible

1. Asigne externamente a cada participante una condición antes de iniciar la sesión. Use la misma versión, navegador y traza para los tres grupos. Los enlaces `/?grupo=A`, `/?grupo=B` y `/?grupo=C` fijan la interfaz. A muestra código y memoria. B añade el grafo. C añade el tutor local. Compruebe el modelo antes de asignar C.
2. Comience con **Iniciar prueba inicial**, antes de avanzar por los ejemplos. El participante predice un valor final, identifica la línea que escribe el dato y explica la relación entre punteros. Durante la práctica, use los mismos ejercicios, instrucciones y tiempo en los tres grupos. La prueba final presenta otro programa y oculta las ayudas.
3. Al terminar, descargue el JSON. Cada registro contiene un identificador de sesión, condición, respuestas, marcas temporales, navegación y pistas efectivamente recibidas. Recargar comienza otra sesión. Las respuestas y la explicación del participante no requieren nombres. La aplicación conserva los datos en memoria hasta la descarga.
4. Para obtener aciertos por participante y condición, ejecute `python3 resumir.py sesion-*.json > resultados.csv`. El resumen omite identificadores repetidos y sesiones incompletas. Revise por separado exposición previa y fallos de tutor; documente cómo se tratarán antes de analizar los resultados.

**Rúbrica propuesta.** Asigne un punto por valor correcto y otro por línea correcta. Puntúe la justificación por separado: 1 si identifica que ambos punteros designan el mismo objeto y explica que la escritura indirecta cambia lo que lee el otro puntero, 0 en otro caso. Califique el texto del JSON sin conocer la condición. Respuestas esperadas: prueba inicial, 9 y línea 4; prueba final, 8 y línea 5. El resumen automatiza solo valor y línea. Para la medida principal del artículo combine línea correcta y justificación correcta.

**Alcance de la evidencia.** Las pruebas técnicas verifican la implementación. Un piloto humano deberá evaluar comprensión y transferencia. La comparación B–A estima el aporte del grafo y C–B el aporte del tutor, considerando el pretest. Cada prueba contiene un solo ejercicio; conviene validar su dificultad y la rúbrica antes de interpretar diferencias entre grupos.
