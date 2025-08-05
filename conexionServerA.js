//*EN ESTE ARCHIVO MANEJAMOS LA CONEXIÓN CON EL SERVIDOR A
// *Recibimos los datos de arduino desde Actualizar actualizarServidores
// * y enviamos datos a arduino a traves del servidor A con sendDataToArduino //

import { io } from 'socket.io-client'
import { enviarDatosACliente } from './conexionCliente.js'
import { guardarRegistrosArduino, guardarRegistrosArduinoHistorico } from './DB/FireBase.js'
import { guardarConfigArduino } from './DB/FireBase.js'
import { enviarNotificacion } from './serverB.js'
import cors from 'cors'

import express from 'express';
const app = express();
const PORT = 6175;
let ultimaActualizacion = Date.now();
let ultimaActualizacionHistorico = Date.now();

const INTERVALO_ACTUALIZACION = 30000;
const INTERVALO_HISTORICO = 3600000; // 1 hora
//const INTERVALO_HISTORICO = 30000; // 30 seg

const serverA = process.env.URL_SERVER_A

app.use(cors())


const datosRecibidos = {
  humedad: 0,
  temperatura: 0,
  temperaturaF: 0,
  calorF: 0,
  calor: 0,
  humedad: 0,
  agua: 0,
  posicion: 0,
  retardo: 0
}
let socketA
// Estructura de los datos que manejamos para comunicarnos con Arduino
let jsonToArduino = {
  pinSensorAgua: 1,
  pinServo: 30,
  pinFC28: '0',
  pinDht: 52,
  posicionServo: 140,
  retardo: 60
}

export const connectToServerA = (ioServerB) => {
  socketA = io(serverA, {
    reconnection: true, // Intentará reconectar automáticamente
    reconnectionAttempts: 5, // Intentará 5 veces
    reconnectionDelay: 2000 // Esperará 2s entre intentos
  })

  socketA.on('connect', () => onConnect())
  socketA.on('actualizarServidores', (data) => onActualizarServidores(data))

  socketA.on('disconnect', () => {
    console.log('🔴 Desconectado de Servidor A. Intentando reconectar...')
  })
}

const onConnect = () => {
  socketA.emit('registrarServidorB')
  setConfiguracionInicial()
  socketA.emit('moverServo', 90)
  socketA.emit('changeDelay', 30)
  socketA.on('moverServo', (data) => console.log('mensaje recibido de ServerA moverServo', data))
  console.log('🟢 Conectado a Servidor A')
}

/**
 *  Función para manejar los datos recibidos de Servidor A.
 * Fuerzo a que se guarden según el intervalo que le ponga en INTERVALO,
 * así evito sobrecarga de escritura.
 */
const onActualizarServidores = (data) => {
  const ahora = Date.now();
  const diferencia = ahora - ultimaActualizacion;
  const diferenciaHistorico = ahora - ultimaActualizacionHistorico;

  let cleanData;

  if (data.dato1 == null) {
    cleanData = data.substring(0, data.length - 1).split(',');
  } else {
    cleanData = [
      data.dato1, data.dato2, data.dato3, data.dato4, data.dato5,
      data.dato6, data.dato7, data.dato8, data.dato9
    ];
  }
  const nuevosDatos = {
    humedad: cleanData[0] !== undefined ? cleanData[0] : "Cargando...",
    temperatura: cleanData[1] !== undefined ? cleanData[1] : "Cargando...",
    temperaturaF: cleanData[2] !== undefined ? cleanData[2] : "Cargando...",
    calor: cleanData[3] !== undefined ? cleanData[3] : "Cargando...",
    calorF: cleanData[4] !== undefined ? cleanData[4] : "Cargando...",
    agua: cleanData[5] !== undefined ? cleanData[5] : "Cargando...",
    posicion: cleanData[6] !== undefined ? cleanData[6] : "Cargando...",
    retardo: cleanData[7] !== undefined ? cleanData[7] : "Cargando..."
  };


  // a veces aparecen datos nan (muy rara vez) y Cargando...
  //si aparece nan no se hace nada, si aparece cargando solo se muestra pero no se guarda en firebase
  if (Object.values(nuevosDatos).every(val => val !== undefined && !isNaN(val))) {
    Object.assign(datosRecibidos, nuevosDatos);
    enviarDatosACliente(nuevosDatos);
    comprobarDatos(nuevosDatos);

    if (!Object.values(nuevosDatos).includes("Cargando...")) {
//cada 30 segundos
      if (diferencia >= INTERVALO_ACTUALIZACION) {
        ultimaActualizacion = ahora;
        guardarRegistrosArduino(nuevosDatos);
        console.log("--------------------------------------------------------------");
        console.log('📩 Datos guardados en Firebase:', nuevosDatos, " ", ahora);
        console.log("--------------------------------------------------------------");
      }
//histórico
      if (diferenciaHistorico >= INTERVALO_HISTORICO) {
        ultimaActualizacionHistorico = ahora;
        guardarRegistrosArduinoHistorico(nuevosDatos);
        console.log("--------------------------------------------------------------");
        console.log('📩 Datos para históricos guardados en Firebase:', nuevosDatos, " ", ahora);
        console.log("--------------------------------------------------------------");
      }
    } else {
      console.log('Datos con "Cargando...", no se guardarán en Firebase.');
    }
  } else {
    console.log('Datos inválidos detectados (NaN o undefined), no se guardarán ni enviarán.');
  }

};

// Función para enviar datos a Arduino
export const sendDataToArduino = (data) => {
  socketA.emit('sendDataToArduino', data)
}

// Función para realizar configuracion de pines inicial en Arduino
export const setConfiguracionInicial = () => {
  console.log('Cliente estableciendo configuracion por defecto')
  guardarConfigArduino(jsonToArduino)
  socketA.emit('configuracionInicial')
}

//Funcion para modificar una configuracion de pines
export const setNuevaConfiguracion = (data) => {
  console.log('Cliente estableciendo nueva configuracion', data)
  socketA.emit('nuevaConfiguracion', data)
  guardarConfigArduino(data)
}

// -- humedad
// ++ temperatura
// ++ calor
// -- agua
// posicion servo menor de 90
let rangoFaltaAgua = {
  humedad: 30,
  temperatura: 35,
  calor: 35,
  agua: 30,
  posicionServo: 0
}

// ++ humedad
// -- temperatura
// -- calor
// ++ agua
// posicion servo mayor de 0
let rangoSobraAgua = {
  humedad: 333,
  temperatura: 18,
  calor: 18,
  agua: 700,
  posicionServo: 0
}

let notificacionEnviada = false;

/**
 * Función para comprobar si los niveles están dentro del rango.
 * Si está por debajo avisa para "abrir grifo", si esta por encima
 * avisa para "cerrar grifo"
 * @param {*} data 
 */
const comprobarDatos = (data) => {
  /*
   console.log("humedad: " + data.humedad)
   console.log("calor: " + data.calor)
   console.log("temperatura: " + data.temperatura)
   console.log("nivel agua: " + data.agua)
 */
  if (!notificacionEnviada && (data.humedad < rangoFaltaAgua.humedad || data.calor > rangoFaltaAgua.calor || data.temperatura > rangoFaltaAgua.temperatura || data.agua < rangoFaltaAgua.agua && data.posicionServo < rangoSobraAgua.posicionServo)) {

    if (data.humedad < rangoFaltaAgua.humedad) {
      console.log("Humedad por debajo: " + data.humedad + " (" + rangoFaltaAgua.humedad + ")");
    }
    if (data.calor > rangoFaltaAgua.calor) {
      console.log("Calor por encima: " + data.humedad + " (" + rangoFaltaAgua.humedad + ")");
    }
    if (data.temperatura > rangoFaltaAgua.temperatura) {
      console.log("Temperatura por encima: " + data.humedad + " (" + rangoFaltaAgua.humedad + ")");
    }
    if (data.agua < rangoFaltaAgua.agua) {
      console.log("Agua por debajo: " + data.humedad + " (" + rangoFaltaAgua.humedad + ")");
    }
    if (data.posicionServo < rangoSobraAgua.posicionServo) {
      console.log("Grifo cerrado: " + data.humedad + " (" + rangoFaltaAgua.humedad + ")");
    }

    console.log("Aquí se lanza aviso", "IMPORTANTE: falta de riego")
    notificacionEnviada = true;
    lanzarAviso(true)
  } else if (!notificacionEnviada && (data.humedad > rangoSobraAgua.humedad || data.agua < rangoSobraAgua.agua && data.posicionServo > rangoSobraAgua.posicionServo)) {

    if (data.humedad > rangoFaltaAgua.humedad) {
      console.log("Humedad por encima: " + data.humedad + " (" + rangoFaltaAgua.humedad + ")");
    }
    if (data.calor < rangoFaltaAgua.calor) {
      console.log("Calor por debajo: " + data.humedad + " (" + rangoFaltaAgua.humedad + ")");
    }
    if (data.temperatura < rangoFaltaAgua.temperatura) {
      console.log("Temperatura por debajo: " + data.humedad + " (" + rangoFaltaAgua.humedad + ")");
    }
    if (data.agua > rangoFaltaAgua.agua) {
      console.log("Agua por encima: " + data.humedad + " (" + rangoFaltaAgua.humedad + ")");
    }
    if (data.posicionServo > rangoSobraAgua.posicionServo) {
      console.log("Grifo abierto: " + data.humedad + " (" + rangoFaltaAgua.humedad + ")");
    }
    console.log("Aquí se lanza aviso", "IMPORTANTE: exceso de riego, cerrar aspersores")
    notificacionEnviada = true;
    lanzarAviso(false)
  }

}
/**
 * Función par alanzar la notificación al móvil.
 * Pasamos por parámetro true o false dependiendo de si hay exceso de agua o poca
 * @param {*} booleano 
 */
export const lanzarAviso = (booleano) => {
  enviarNotificacion(booleano)
  resetearFlagNotificacion()
}

/**
 * Reseteamos el aviso de las notificaciones al cabo de x segundos.
 */
export const resetearFlagNotificacion = () => {
  setTimeout(() => {
    notificacionEnviada = false;
  }, 25000);
}

/**
 * Endpoint para recibir los datos de arduino donde quiera
 */
app.get('/datos', (req, res) => {
  res.json({
    success: true,
    message: 'Datos actuales del sistema',
    data: datosRecibidos,
  });
});

/**
 * Endpoint para mover el servo. 
 * Paso por id los grados entre 0 y 180
 */
app.post('/grifo/:id', (req, res) => {
  const posicion = parseInt(req.params.id, 10);

  if (isNaN(posicion)) {
    return res.status(400).json({ success: false, message: 'Posición inválida' });
  }

  socketA.emit('moverServo', posicion);
  res.json({ success: true, message: `Servo movido a posición ${posicion}` });
});



app.listen(PORT, () => {
  console.log(`🚀 Servidor A para datos corriendo en:${PORT}`);
});