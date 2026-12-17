
/*Importación de p5.js para crear los gráficos generativos*/
import p5 from 'p5'

//Esta función se encarga de crear y controlar la esfera de partículas de SONORA
export function crearVisualizador(analizador, obtenerModo, obtenerPaleta) {

  //Contenedor donde se dibujará la esfera
  const contenedor = document.querySelector('#contenedor-visualizador')

  //Comprobación de que existe el espacio destinado a la visualización
  if (!contenedor) return null

  //Array donde se almacenan los datos de frecuencia
  const datosFrecuencia = new Uint8Array(analizador.frequencyBinCount)

  //Número de partículas que forman la esfera
  const cantidadParticulas = 700

  //Esta estructura almacena la posición inicial de cada partícula
  const particulas = []

  //Recorrido de las partículas para distribuirlas sobre una esfera
  for (let i = 0; i < cantidadParticulas; i++) {

    //Cálculo de la distribución de las partículas sobre la superficie esférica
    const angulo = Math.PI * (3 - Math.sqrt(5))
    const posicionY = 1 - (i / (cantidadParticulas - 1)) * 2
    const radioHorizontal = Math.sqrt(1 - posicionY * posicionY)

    //Coordenadas tridimensionales de cada partícula
    const posicionX = Math.cos(angulo * i) * radioHorizontal
    const posicionZ = Math.sin(angulo * i) * radioHorizontal

    //Almacenamiento de la posición y el tamaño de cada partícula
    particulas.push({
      x: posicionX,
      y: posicionY,
      z: posicionZ,
      tamano: Math.random() * 1.8 + 1
    })
  }

  //Creación del gráfico mediante el modo de instancia de p5.js
  const visualizador = new p5((boceto) => {

    //Variables que controlan el movimiento de la esfera
    let rotacion = 0
    let intensidadGeneral = 0
    let intensidadGraves = 0

    //Configuración inicial del lienzo de dibujo
    boceto.setup = () => {

      //Creación de un lienzo tridimensional con el tamaño del contenedor
      const lienzo = boceto.createCanvas(
        contenedor.clientWidth,
        280,
        boceto.WEBGL
      )

      //Inserción del lienzo dentro del contenedor de Sonora
      lienzo.parent(contenedor)

      //Reducción de la densidad de píxeles para mejorar el rendimiento
      boceto.pixelDensity(1)

      //Fondo transparente de la visualización
      boceto.clear()
    }

    //Función que dibuja y actualiza la esfera en cada fotograma
    boceto.draw = () => {

      //Limpieza del lienzo antes de dibujar el siguiente fotograma
      boceto.clear()

      //Recuperación de los datos de frecuencia del analizador de audio
      analizador.getByteFrequencyData(datosFrecuencia)

      //Separa los datos en tres rangos de frecuencia
      const graves = obtenerMedia(datosFrecuencia, 0, 10)
      const medios = obtenerMedia(datosFrecuencia, 10, 45)
      const agudos = obtenerMedia(datosFrecuencia, 45, datosFrecuencia.length)

      //Suavizado de la intensidad para evitar movimientos demasiado bruscos
      intensidadGraves += (graves - intensidadGraves) * 0.25
      intensidadGeneral += (
        obtenerMedia(datosFrecuencia, 0, datosFrecuencia.length) - intensidadGeneral
      ) * 0.2

      //Recuperación del modo visual y la paleta seleccionados
      const modo = obtenerModo()
      const paleta = obtenerPaleta ? obtenerPaleta() : 'ELECTRIC'

      //Colores de cada paleta
      const colorHalo = paleta === 'SOLAR'
        ? [190, 65, 10]
        : [80, 35, 190]

      const colorNucleo = paleta === 'SOLAR'
        ? [255, 170, 45]
        : [150, 100, 255]

      //Velocidad de rotación según el modo visual y la intensidad del sonido
      let velocidadRotacion = 0.003 + (intensidadGeneral / 255) * 0.015

      if (modo === 'FLOW') {
        velocidadRotacion *= 1.8
      }

      if (modo === 'PULSE') {
        velocidadRotacion *= 1.4
      }

      rotacion += velocidadRotacion

      //Iluminación de la escena tridimensional según la paleta seleccionada
      boceto.ambientLight(45, 35, 75)

      if (paleta === 'SOLAR') {
        boceto.pointLight(255, 130, 45, 0, 0, 120)
        boceto.pointLight(255, 210, 80, 0, 0, -120)
      } else {
        boceto.pointLight(150, 100, 255, 0, 0, 120)
        boceto.pointLight(0, 180, 255, 0, 0, -120)
      }

      //Inicio de las transformaciones de la esfera
      boceto.push()

      //Rotación tridimensional del conjunto de partículas
      boceto.rotateY(rotacion)
      boceto.rotateX(Math.sin(rotacion * 0.5) * 0.18)

      //Escala general de la esfera según el modo seleccionado
      let escala = 1

      //CORE mantiene la esfera compacta y concentra la reacción en el núcleo
      if (modo === 'CORE') {
        escala = 0.88 + (intensidadGraves / 255) * 0.25
      }

      //FLOW genera un movimiento general más amplio
      if (modo === 'FLOW') {
        escala = 1 + (intensidadGeneral / 255) * 0.08
      }

      //PULSE genera expansiones más intensas en la esfera
      if (modo === 'PULSE') {
        escala = 1 + (intensidadGraves / 255) * 0.42
          + (intensidadGeneral / 255) * 0.2
      }

      //Aplicación de la escala calculada a toda la esfera
      boceto.scale(escala)

      //Intensidad del núcleo según el modo visual
      let intensidadNucleo = intensidadGraves

      if (modo === 'CORE') {
        intensidadNucleo *= 1.5
      }

      if (modo === 'PULSE') {
        intensidadNucleo *= 1.2
      }

      //Dibujo del halo exterior del núcleo
      boceto.push()
      boceto.noStroke()
      boceto.emissiveMaterial(
        colorHalo[0],
        colorHalo[1],
        colorHalo[2]
      )
      boceto.sphere(43 + (intensidadNucleo / 255) * 15, 20, 14)
      boceto.pop()

      //Dibujo del núcleo luminoso central
      boceto.push()
      boceto.noStroke()
      boceto.emissiveMaterial(
        colorNucleo[0],
        colorNucleo[1],
        colorNucleo[2]
      )

      //Pulsación central más intensa en el modo CORE
      let tamanoNucleo = 25 + (intensidadNucleo / 255) * 10

      if (modo === 'CORE') {
        tamanoNucleo += Math.sin(rotacion * 5) * 5
      }

      boceto.sphere(tamanoNucleo, 24, 18)
      boceto.pop()

      //Preparación del dibujo de las partículas exteriores
      boceto.beginShape(boceto.POINTS)

      //Recorrido de todas las partículas de la esfera
      for (let i = 0; i < particulas.length; i++) {

        //Para recuperar la posición inicial de cada partícula
        const particula = particulas[i]

        //Relación de cada partícula con una frecuencia del sonido
        const indiceFrecuencia = Math.floor(
          (i / particulas.length) * datosFrecuencia.length
        )

        const intensidad = datosFrecuencia[indiceFrecuencia] / 255

        //Deformación de cada partícula según el modo visual
        let deformacion = 1

        //El estilo CORE concentra el movimiento en el núcleo y mantiene la esfera estable
        if (modo === 'CORE') {
          deformacion = 1 + intensidad * 0.12
        }

        //El modo FLOW combina diferentes ondas para crear una superficie irregular y orgánica
        if (modo === 'FLOW') {

          //Primera onda que recorre la superficie de la esfera
          const ondaPrincipal = Math.sin(
            particula.x * 5 + particula.y * 3 + rotacion * 3
          )

          //Segunda onda que evita una deformación uniforme
          const ondaSecundaria = Math.cos(
            particula.z * 6 - particula.y * 4 + rotacion * 2
          )

          //Combinación de las ondas con la intensidad de las frecuencias medias
          deformacion = 1
            + ondaPrincipal * 0.13
            + ondaSecundaria * 0.09
            + (medios / 255) * 0.16
            + intensidad * 0.08
        }

        //El modo PULSE genera expansiones más fuertes en las partículas
        if (modo === 'PULSE') {
          deformacion = 1 + intensidad * 0.45
            + (intensidadGraves / 255) * 0.2
        }

        //Coordenadas finales de cada partícula después de la deformación
        const posicionX = particula.x * 105 * deformacion
        const posicionY = particula.y * 105 * deformacion
        const posicionZ = particula.z * 105 * deformacion

        //Componentes de color de las partículas según la paleta y el sonido
        let componenteRojo
        let componenteVerde
        let componenteAzul

        if (paleta === 'SOLAR') {
          componenteRojo = 255
          componenteVerde = 110 + intensidad * 100
          componenteAzul = 20 + (agudos / 255) * 40
        } else {
          componenteRojo = 150 + intensidad * 105
          componenteVerde = 70 + intensidad * 100
          componenteAzul = 160 + (agudos / 255) * 95
        }

        //Aplicación del color y el brillo de cada partícula
        boceto.stroke(
          componenteRojo,
          componenteVerde,
          componenteAzul
        )

        //Tamaño de las partículas según el modo visual
        let tamanoParticula = particula.tamano + (agudos / 255) * 2

        if (modo === 'FLOW') {
          tamanoParticula += intensidad * 1.5
        }

        if (modo === 'PULSE') {
          tamanoParticula += intensidad * 2.5
        }

        boceto.strokeWeight(tamanoParticula)

        //De esta forma incorpora cada partícula al 3D
        boceto.vertex(posicionX, posicionY, posicionZ)
      }

      //Finalización del dibujo de las partículas
      boceto.endShape()

      //Finalización de las transformaciones del conjunto
      boceto.pop()
    }

    //Adaptación del tamaño del lienzo cuando cambia el tamaño de pantalla
    boceto.windowResized = () => {
      boceto.resizeCanvas(contenedor.clientWidth, 280)
    }

  })

  //Se devuelve el visualizador para poder controlarlo desde otros archivos
  return visualizador
}

//Esta función calcula la intensidad media de un conjunto de frecuencias
function obtenerMedia(datos, inicio, final) {

  //Suma de los valores de frecuencia del intervalo seleccionado
  let suma = 0

  for (let i = inicio; i < final; i++) {
    suma += datos[i]
  }

  //Cantidad de valores del intervalo y cálculo de la media
  const cantidad = final - inicio

  return cantidad > 0 ? suma / cantidad : 0
}
