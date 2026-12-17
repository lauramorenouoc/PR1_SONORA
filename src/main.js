
/*Importación de los estilos principales de la app*/
import './style.css'

//Importación de la función encargada de crear la esfera de partículas
import { crearVisualizador } from './visualizador.js'

//Importación del selector nativo de archivos de Capacitor
import { FilePicker } from '@capawesome/capacitor-file-picker'

//Recuperación de las preferencias guardadas anteriormente
let preferenciasGuardadas = {}

try {
  preferenciasGuardadas = JSON.parse(
    localStorage.getItem('sonoraPreferencias')
  ) || {}
} catch (error) {
  console.warn('No se han podido recuperar las preferencias guardadas')
}

//Comprueba que el modo guardado de las preferencias es válido
const modoGuardado = ['CORE', 'FLOW', 'PULSE'].includes(preferenciasGuardadas.modo)
  ? preferenciasGuardadas.modo
  : 'CORE'

//Comprueba que la paleta guardada de las preferencias es válida
const paletaGuardada = ['ELECTRIC', 'SOLAR'].includes(preferenciasGuardadas.paleta)
  ? preferenciasGuardadas.paleta
  : 'ELECTRIC'

//HTML con la estructura que contiene los elementos principales de la interfaz de Sonora
document.querySelector('#app').innerHTML = `
  <main class="contenedor-app">

    <!--Título principal-->
    <header class="cabecera-app">
      <div class="marca">
        <span class="nombre-marca">SONORA</span>
        <span class="eslogan-marca">SOUND IN MOTION</span>
      </div>

      <!--Botón de acceso a la configuración de la aplicación (no funcional)-->
      <button class="boton-configuracion" aria-label="Configuración">
        ⚙
      </button>
    </header>

    <!--Zona principal donde se verá la esfera-->
    <section class="seccion-visualizacion">
      <div class="informacion-visualizacion">
        <span class="etiqueta-seccion">LIVE EXPERIENCE</span>

        <span class="estado-conexion">
          <span class="punto-estado"></span>
          READY TO PLAY
        </span>
      </div>

      <!--Contenedor de la esfera de partículas creada con p5.js-->
      <div id="contenedor-visualizador"></div>

      <!--Muestra información sobre la intensidad del sonido-->
      <div class="informacion-sonido">
        <span>FREQUENCY VISUALIZER</span>
        <span id="nivel-sonido">0% ENERGY</span>
      </div>
    </section>

    <!--Selector de los diferentes modos de visualización-->
    <section class="seccion-modos">
      <span class="etiqueta-seccion">VISUAL MODE</span>

      <div class="selector-modos">
        <button class="boton-modo activo" data-mode="CORE">CORE</button>
        <button class="boton-modo" data-mode="FLOW">FLOW</button>
        <button class="boton-modo" data-mode="PULSE">PULSE</button>
      </div>
    </section>

    <!--Selector de las paletas de color-->
    <section class="seccion-paletas">
      <span class="etiqueta-seccion">COLOR PALETTE</span>

      <div class="selector-paletas">
        <button class="boton-paleta activo" data-palette="ELECTRIC">
          ELECTRIC
        </button>

        <button class="boton-paleta" data-palette="SOLAR">
          SOLAR
        </button>
      </div>
    </section>

    <!--Apartado para la selección y reproducción de canciones-->
    <section class="seccion-controles">
      <div class="encabezado-controles">
        <span class="etiqueta-seccion">YOUR MUSIC</span>
        <span class="estado-entrada">AUDIO PLAYER</span>
      </div>

      <!--Botón que abre el selector nativo de archivos de audio-->
      <button
        type="button"
        id="boton-seleccion-audio"
        class="boton-seleccion-audio"
      >
        <span class="icono-musical">♫</span>
        <span>SELECT A TRACK</span>
      </button>

      <!--Muestra el nombre de la canción seleccionada-->
      <div class="informacion-pista">
        <span id="nombre-cancion">NO TRACK SELECTED</span>
      </div>

      <!--Controles para reproducir y pausar la canción-->
      <div class="controles-reproductor">
        <button id="boton-reproducir" class="boton-reproductor" disabled>
          PLAY
        </button>

        <button id="boton-pausar" class="boton-reproductor" disabled>
          PAUSE
        </button>
      </div>

      <!--Barra que representa el progreso de reproducción-->
      <div class="contenedor-progreso">
        <span id="tiempo-actual">0:00</span>

        <input
          type="range"
          id="barra-progreso"
          min="0"
          max="100"
          value="0"
          disabled
        >

        <span id="duracion-total">0:00</span>
      </div>
    </section>

    <footer class="pie-app">
      <span>SONORA © 2026</span>
      <span>CREATE YOUR FREQUENCY</span>
    </footer>

  </main>
`

//Elemento de audio encargado de reproducir las canciones seleccionadas
const reproductorAudio = new Audio()

//Estos elementos corresponden a los controles principales del reproductor
const botonSeleccionAudio = document.querySelector('#boton-seleccion-audio')
const nombreCancion = document.querySelector('#nombre-cancion')
const botonReproducir = document.querySelector('#boton-reproducir')
const botonPausar = document.querySelector('#boton-pausar')
const barraProgreso = document.querySelector('#barra-progreso')
const tiempoActual = document.querySelector('#tiempo-actual')
const duracionTotal = document.querySelector('#duracion-total')
const nivelSonido = document.querySelector('#nivel-sonido')

//Variables utilizadas para el análisis del sonido
let contextoAudio = null
let analizadorAudio = null
let fuenteAudio = null
let datosFrecuencia = null
let visualizador = null

//Esta variable almacena la dirección temporal del archivo de audio seleccionado
let direccionAudio = null

//Recuperación del modo de visualización guardado
let modoActual = modoGuardado

//Recuperación de la paleta de color guardada
let paletaActual = paletaGuardada

//Función encargada de guardar las preferencias en el almacenamiento local
function guardarPreferencias() {
  try {
    localStorage.setItem(
      'sonoraPreferencias',
      JSON.stringify({
        modo: modoActual,
        paleta: paletaActual
      })
    )
  } catch (error) {
    console.warn('No se han podido guardar las preferencias')
  }
}

//Conversión de los segundos de reproducción a minutos y segundos
function formatearTiempo(segundos) {
  const minutos = Math.floor(segundos / 60)
  const segundosRestantes = Math.floor(segundos % 60)

  return `${minutos}:${String(segundosRestantes).padStart(2, '0')}`
}

//Función que prepara la conexión entre el reproductor y el analizador de frecuencias
async function iniciarAnalisisAudio() {

  //Creación del contexto de audio durante la primera reproducción
  if (!contextoAudio) {
    contextoAudio = new AudioContext()

    //Analizador que obtiene los datos de frecuencia
    analizadorAudio = contextoAudio.createAnalyser()

    //Configuración del tamaño del análisis de frecuencias
    analizadorAudio.fftSize = 256

    //Array donde se almacenan los datos obtenidos
    datosFrecuencia = new Uint8Array(analizadorAudio.frequencyBinCount)

    //Conexión del reproductor con el analizador
    fuenteAudio = contextoAudio.createMediaElementSource(reproductorAudio)

    //Conexión del sonido con el analizador y la salida de audio
    fuenteAudio.connect(analizadorAudio)
    analizadorAudio.connect(contextoAudio.destination)

    //Crea la esfera y conexión con los datos del analizador y la paleta de colores
    visualizador = crearVisualizador(
      analizadorAudio,
      () => modoActual,
      () => paletaActual
    )
  }

  //Reactivac el contexto de audio cuando está suspendido
  if (contextoAudio.state === 'suspended') {
    await contextoAudio.resume()
  }
}

//Función que obtiene la intensidad general del sonido a partir de sus frecuencias
function obtenerIntensidadSonido() {

  //Para comprobar que el analizador está preparado
  if (!analizadorAudio || !datosFrecuencia) return 0

  //Recuperación de los datos de frecuencia en tiempo real
  analizadorAudio.getByteFrequencyData(datosFrecuencia)

  //Cálculo de la intensidad media del sonido
  const intensidadMedia = sumaFrecuencia(datosFrecuencia)

  //Conversión del resultado a un porcentaje entre 0 y 100
  return Math.min(100, Math.round((intensidadMedia / 255) * 100))
}

//Calcula la media de los valores de frecuencia
function sumaFrecuencia(datos) {
  const suma = datos.reduce((total, valor) => total + valor, 0)
  return suma / datos.length
}

//Actualización continua del indicador de intensidad del sonido
function actualizarAnalisisSonido() {

  //Para obtener del nivel de intensidad actual
  const intensidad = obtenerIntensidadSonido()

  //Actualización del indicador en la interfaz
  nivelSonido.textContent = `${intensidad}% ENERGY`

  //Repetición del análisis para mantener los datos actualizados
  requestAnimationFrame(actualizarAnalisisSonido)
}

//Inicio de la actualización del análisis de sonido
actualizarAnalisisSonido()

//Evento para abrir el selector nativo y recuperar la canción elegida
botonSeleccionAudio.addEventListener('click', async () => {

  try {

    //Filtro del selector para mostrar únicamente archivos de audio
    const resultado = await FilePicker.pickFiles({
      types: ['audio/*'],
      limit: 1
    })

    //Recuperación del primer archivo seleccionado
    const archivoSeleccionado = resultado.files[0]

    //Comprobación de que el usuario ha seleccionado un archivo
    if (!archivoSeleccionado) return

    //Variable que almacena el contenido del archivo de audio
    let contenidoAudio

    if (archivoSeleccionado.blob) {
      //En el navegador, el plugin proporciona directamente el blob
      contenidoAudio = archivoSeleccionado.blob
    } else {
      //En Android reupera el archivo con su dirección web temporal
      const respuesta = await fetch(archivoSeleccionado.webPath)

      if (!respuesta.ok) {
        throw new Error('No se ha podido acceder al archivo seleccionado')
      }

      contenidoAudio = await respuesta.blob()
    }

    //Se detiene la cancióna anterior y se de libera de su dirección temporal
    reproductorAudio.pause()

    if (direccionAudio) {
      URL.revokeObjectURL(direccionAudio)
    }

    //Creación de una dirección temporal para cargar el nuevo archivo de audio
    direccionAudio = URL.createObjectURL(contenidoAudio)

    //Carga de la nueva canción en el reproductor
    reproductorAudio.src = direccionAudio
    reproductorAudio.load()

    //Actualización del nombre del archivo seleccionado
    nombreCancion.textContent = archivoSeleccionado.name

    //Se activan los controles del reproductor
    botonReproducir.disabled = false
    botonPausar.disabled = false
    barraProgreso.disabled = false

    //Reinicio de la información de reproducción
    tiempoActual.textContent = '0:00'
    duracionTotal.textContent = '0:00'
    barraProgreso.value = 0

  } catch (error) {
    console.error('No se ha podido seleccionar el audio:', error)
  }
})

//Evento que detecta cuándo el archivo de audio está preparado para reproducirse
reproductorAudio.addEventListener('loadedmetadata', () => {

  //Actualización de la duración total de la canción  
  duracionTotal.textContent = formatearTiempo(reproductorAudio.duration)
})

//Evento que se encarga de reproducir la canción e iniciar el análisis de sonido
botonReproducir.addEventListener('click', async () => {

  try {

    //Preparación del analizador antes de iniciar la reproducción
    await iniciarAnalisisAudio()

    //Inicio de la reproducción de la canción seleccionada
    await reproductorAudio.play()

  } catch (error) {
    console.error('No se ha podido reproducir el audio:', error)
  }
})

//Pausa la reproducción al pulsar el botón PAUSE
botonPausar.addEventListener('click', () => {
  reproductorAudio.pause()
})

//Se actualiza el tiempo y la barra de progreso durante la reproducción
reproductorAudio.addEventListener('timeupdate', () => {

  //Recuperación del tiempo actual y la duración total de la canción
  const tiempo = reproductorAudio.currentTime
  const duracion = reproductorAudio.duration

  //Se actualiza el tiempo transcurrido
  tiempoActual.textContent = formatearTiempo(tiempo)

  //Cálculo del porcentaje de reproducción de la canción
  if (Number.isFinite(duracion) && duracion > 0) {
    barraProgreso.value = (tiempo / duracion) * 100
  }
})

//Evento que permite avanzar o retroceder mediante la barra de progreso 
barraProgreso.addEventListener('input', () => {

  //Cálculo del momento de reproducción según la posición seleccionada
  const porcentaje = Number(barraProgreso.value)

  reproductorAudio.currentTime =
    (porcentaje / 100) * reproductorAudio.duration
})

//Evento que detecta cuándo termina la canción
reproductorAudio.addEventListener('ended', () => {

  //Actualización de la barra de progreso al finalizar la reproducción
  barraProgreso.value = 100
})

//Recuperación de los botones del selector de modos
const botonesModo = document.querySelectorAll('.boton-modo')

//Actualización del botón correspondiente al modo guardado
botonesModo.forEach((boton) => {
  boton.classList.toggle('activo', boton.dataset.mode === modoActual)
})

//Recorrido de los botones para detectar el modo seleccionado
botonesModo.forEach((boton) => {

  //Evento que detecta cuándo se pulsa cada botón
  boton.addEventListener('click', () => {

    //Actualización del modo de visualización seleccionado
    modoActual = boton.dataset.mode

    //Eliminación de la clase activo de los demás botones
    botonesModo.forEach((elemento) => elemento.classList.remove('activo'))

    //Actualización visual del botón seleccionado
    boton.classList.add('activo')

    //Guardado de las preferencias después de cambiar el modo
    guardarPreferencias()

    //Registro del modo visual seleccionado en la consola
    console.log('Modo visual seleccionado:', modoActual)
  })
})

//Recupera los botonesdel selector de paletas
const botonesPaleta = document.querySelectorAll('.boton-paleta')

//Se actualiza el botón correspondiente a la paleta guardada
botonesPaleta.forEach((boton) => {
  boton.classList.toggle('activo', boton.dataset.palette === paletaActual)
})

//Recorrido de los botones para detectar la paleta seleccionada  
botonesPaleta.forEach((boton) => {

  //Evento que detecta cuándo se pulsa cada paleta
  boton.addEventListener('click', () => {

    //Actualización de la paleta de color seleccionada
    paletaActual = boton.dataset.palette

    //Elimina la clase activo de los demás botones de paleta
    botonesPaleta.forEach((elemento) => elemento.classList.remove('activo'))

    //Actualización visual de la paleta seleccionada
    boton.classList.add('activo')

    //Guarda las preferencias después de cambiar la paleta
    guardarPreferencias()

    //Registro de la paleta seleccionada en la consola
    console.log('Paleta seleccionada:', paletaActual)
  })
})
