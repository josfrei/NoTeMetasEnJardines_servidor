import axios from 'axios';
import { createServer } from 'http'
import express from 'express'
import { Server } from 'socket.io'
import cors from 'cors'
import { handleClientConnections } from './conexionCliente.js'
import { connectToServerA } from './conexionServerA.js'
import mysql from 'mysql';
import { initializeApp } from 'firebase/app';

import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';

import {obtenerFechaFormatoFirestore} from './helper/getDia.js'

import { getFirestore, collection, doc, getDocs, getDoc, setDoc, updateDoc, arrayUnion, query, where, addDoc } from 'firebase/firestore/lite'
const app = express()
const server = createServer(app) // Usamos createServer para mejorar compatibilidad con WebSockets
app.use(cors())
app.use(express.json())

const db = mysql.createConnection({
  host: "*****************",
  port: *****************,
  user: "*****************",
  password: "*****************",
  database: "*****************",
});

// configuracion notificaciones
const __dirname = dirname(new URL(import.meta.url).pathname);
const serviceAccount = JSON.parse(readFileSync(join(__dirname, 'DB', '*****************.json'), 'utf8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

console.log('Firebase Admin inicializado correctamente.');

// Configuración Firebase
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID
};


// Inicializamos Firebase
const appFireBase = initializeApp(firebaseConfig);

const dbFireBase = getFirestore(appFireBase);

// Obtiene el puerto desde el archivo .env
const puertoServerB = process.env.PUERTO


app.use(
  cors({
    origin: '*', // Permite el origen específico
    methods: ['GET', 'POST', 'PUT', 'DELETE'], // Métodos permitidos
    credentials: true // Si necesitas enviar cookies o cabeceras de autenticación
  })
)


/**
 * ************************************************************************************
 * ************************************************************************************
 * *************************        CONEXIONES CON MYSQL      *************************
 * ************************************************************************************
 * ************************************************************************************
 */

/**
 * *********************************** POR ID *************************************************
 */
/**
 * obtenemos los CLIENTES por su id
 */
app.get("/clientes/:id", (req, res) => {
  const sql = "select * from Clientes where idCliente=?"
  const valores = [
    req.params.id
  ]

  db.query(sql, valores, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

/**
 * obtenemos los CLIENTES por su id
 */
app.get("/clientesemail/:id", (req, res) => {
  const sql = "select * from Clientes where mail=?"
  const valores = [
    req.params.id
  ]

  db.query(sql, valores, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})


/**
 * obtenemos los ARTICULOS por su id
 */
app.get("/articulos/:id", (req, res) => {
  const sql = "select * from Articulos where idArticulos=?"
  const valores = [
    req.params.id
  ]

  db.query(sql, valores, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

/**
 * obtenemos los PLANTAS por su id
 */
app.get("/plantas/:id", (req, res) => {
  const sql = "select * from Plantas where idPlantas=?"
  const valores = [
    req.params.id
  ]

  db.query(sql, valores, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

/**
 * obtenemos los SERVICIOS por su id
 */
app.get("/servicios/:id", (req, res) => {
  const sql = "select * from Servicios where idServicios=?"
  const valores = [
    req.params.id
  ]

  db.query(sql, valores, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

/**
 * obtenemos los RANGOS por su id
 */
app.get("/rangos/:id", (req, res) => {
  const sql = "select * from Rangos where idRangos=?"
  const valores = [
    req.params.id
  ]

  db.query(sql, valores, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

/**
 * obtenemos los JARDINES por su id
 */
app.get("/jardines/:id", (req, res) => {
  const sql = "select * from Jardines where idJardines=?"
  const valores = [
    req.params.id
  ]

  db.query(sql, valores, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

/**
 * *********************************** BÚSQUEDA TODA LA INFO *************************************************
 */
//CLIENTES
app.get("/clientes", (req, res) => {
  const sql = "select * from Clientes"

  db.query(sql, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

//ARTÍCULOS
app.get("/articulos", (req, res) => {
  const sql = "select * from Articulos"

  db.query(sql, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

//PLANTAS
app.get("/plantas", (req, res) => {
  const sql = "select * from Plantas"

  db.query(sql, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

//SERVICIOS
app.get("/servicios", (req, res) => {
  const sql = "select * from Servicios"

  db.query(sql, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

//RANGOS
app.get("/rangos", (req, res) => {
  const sql = "select * from Rangos"
  db.query(sql, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

// JARDINES
app.get("/jardines", (req, res) => {
  const sql = "select * from Jardines"

  db.query(sql, (err, data) => {
    if (err) return res.json(err)
    return res.json(data)
  })
})

/**
 * *********************************** BUSCO JARDINES POR IdCLIENTE *************************************************
 */
//Busco los jardines que tiene el cliente
app.get("/clientejardin/:id", (req, res) => {
  const { id } = req.params;
  const sql = 'SELECT Jardines.*  FROM AsociacionJardines JOIN Jardines ON AsociacionJardines.idJardin = Jardines.idJardines WHERE AsociacionJardines.idCliente = ?';

  const valores = [id];
  db.query(sql, valores, (err, data) => {
    if (err) {
      console.error("Error en la consulta:", err);
      return res.json(err);
    }
    console.log("Datos obtenidos:", data); // Verifica los datos obtenidos de la consulta
    return res.json(data);
  });
});

/**
 * *********************************** EDITAR *************************************************
 */
//edito al CLIENTE (empleados react)
app.put("/editarClientes/:id", (req, res) => {
  console.log(req.body);  // Para verificar si los datos están llegando correctamente
  const { nombre, apellidos, dni, telefono } = req.body;
  const { id } = req.params;

  if (!nombre || !apellidos || !dni || !telefono) {
    return res.status(400).json({ error: "Todos los campos son obligatorios" });
  }

  const sql = "UPDATE Clientes SET nombre = ?, apellidos = ?, dni = ?, telefono = ? WHERE idCliente = ?";
  const valores = [nombre, apellidos, dni, telefono, id];

  db.query(sql, valores, (err, result) => {
    if (err) {
      console.error("Error editando cliente:", err);
      return res.status(500).json({ error: "Error en el servidor" });
    }
    res.status(201).json({ message: "Cliente editado correctamente", id: result.insertId });
  });
});


//edito al JARDÍN (empleados react)
app.put("/editarJardin/:id", (req, res) => {
  console.log(req.body);  // Para verificar si los datos están llegando correctamente
  const { jardin, direccion, metrosCuadrados} = req.body;
  const { id } = req.params;

  if (!jardin || !direccion || !metrosCuadrados) {
    return res.status(400).json({ error: "Todos los campos son obligatorios" });
  }

  const sql = "UPDATE Jardines SET jardin = ?, direccion = ?, metrosCuadrados = ? WHERE idJardines = ?";
  const valores = [jardin, direccion, metrosCuadrados, id];

  db.query(sql, valores, (err, result) => {
    if (err) {
      console.error("Error editando jardín:", err);
      return res.status(500).json({ error: "Error en el servidor" });
    }
    res.status(201).json({ message: "Jardín editado correctamente", id: result.insertId });
  });
});

/**
 * *********************************** AÑADIR *************************************************
 */

//Inserto CLIENTE  (uso en android y empleados react)
app.post("/insertarClientes", (req, res) => {
  console.log(req.body);  // Para verificar si los datos están llegando correctamente
  const { nombre, apellidos, dni, telefono, mail } = req.body;

  if (!nombre || !apellidos || !dni || !telefono || !mail) {
    return res.status(400).json({ error: "Todos los campos son obligatorios" });
  }

  const sql = "INSERT INTO Clientes (nombre, apellidos, dni, telefono, mail) VALUES (?, ?, ?, ?, ?)";
  const valores = [nombre, apellidos, dni, telefono, mail];

  db.query(sql, valores, (err, result) => {
    if (err) {
      console.error("Error insertando cliente:", err);
      return res.status(500).json({ error: "Error en el servidor" });
    }
    res.status(201).json({ message: "Cliente agregado correctamente", id: result.insertId });
  });
});



// inserto solicitud de jardín
app.post("/solicitud", (req, res) => {
  console.log(req.body);  // Para verificar si los datos están llegando correctamente
  const { jardin, direccion, metrosCuadrados, idCliente } = req.body;

  if (!jardin || !direccion || !metrosCuadrados || !idCliente) {
    return res.status(400).json({ error: "Todos los campos son obligatorios" });
  }

  const sql = "INSERT INTO SolicitudNuevoJardin (nombre, direccion, metrosCuadrados, idCliente) VALUES (?, ?, ?, ?)";
  const valores = [jardin, direccion, metrosCuadrados, idCliente];

  db.query(sql, valores, (err, result) => {
    if (err) {
      console.error("Error insertando la solicitud:", err);
      return res.status(500).json({ error: "Error en el servidor" });
    }
    res.status(201).json({ message: "Solicitud agregada correctamente", id: result.insertId });
  });
});



/**
 * *********************************** BORRAR *************************************************
 */
/**
 * borro los CLIENTES por su id
 */
app.delete("/clientes/:id", (req, res) => {
  const sql = "DELETE FROM `Clientes` WHERE idCliente = ?";
  const valores = [req.params.id];

  db.query(sql, valores, (err, data) => {
    if (err) {
      console.error("Error al eliminar cliente:", err);
      return res.status(500).json({ error: "Error al eliminar el cliente" });
    }

    // Verifico si se eliminó
    if (data.affectedRows === 0) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }

    return res.json({ message: "Cliente eliminado correctamente" });
  });
});

/**
 * borro los JARIDNES por su id
 */
app.delete("/jardin/:id", (req, res) => {
  const sql = "DELETE FROM `Jardines` WHERE idJardin = ?";
  const valores = [req.params.id];

  db.query(sql, valores, (err, data) => {
    if (err) {
      console.error("Error al eliminar el jardín:", err);
      return res.status(500).json({ error: "Error al eliminar el jardín" });
    }

    // Verifico si se eliminó
    if (data.affectedRows === 0) {
      return res.status(404).json({ message: "Jardín no encontrado" });
    }

    return res.json({ message: "Jardín eliminado correctamente" });
  });
});


/**
 * ************************************************************************************
 * ************************************************************************************
 * *******************************        FIREBASE      *******************************
 * ************************************************************************************
 * ************************************************************************************
 */


//------------------------------ Envío de notificación ------------------------------//

app.post('/notificacion/:id', (req, res) => {
  const tokenManual = "fimbBYQKR8-NwLsRhoJXrq:APA91bFM9AwN1uapLetJ1hKOPZX6xQ_mUOm1WDgYHgBt3qmVj9Q9v5moFTRsvTWQMXLMnghnAMrBdLSNRwnoQK7GC15Wld3t6Fg0rhn9amUuTHunT0QxOzI"; // Reemplázalo con tu token

  const aviso = req.params.id;
  let texto = ""

  if(aviso==0){
    texto = "AVISO: falta de riego."
  }else{
    texto = "AVISO: exceso de riego, apague aspersores"
  }

  // El mensaje que deseas enviar
  const message = {
    token: tokenManual,
    notification: {
      title: 'No te metas en jardines',
      body: texto,
    },
  };

  // Envia el mensaje
  admin.messaging().send(message)
    .then((response) => {
      // En caso de éxito, muestra el ID del mensaje
      console.log('Mensaje enviado correctamente:', response);
    })
    .catch((error) => {
      // En caso de error, muestra el error
      console.log('Error al enviar el mensaje:', error);
    });
});


// Función para enviar una solicitud POST al endpoint de notificación
export async function enviarNotificacion(grifo) {
  try {
    const response = ""
    if (grifo) {
      // Realiza la solicitud POST si es true aviso de "abre grifo"
      response = await axios.post('http://dam2.colexio-karbo.com:6170/notificacion/1');
    } else {
      // Realiza la solicitud POST si es false aviso de "cierra grifo"
      response = await axios.post('http://dam2.colexio-karbo.com:6170/notificacion/0');
    }
    console.log('Notificación enviada');
  } catch (error) {
    // Manejo de errores
    console.error('Error al enviar la notificación:', error);
  }
}

//------------------------------ Mostrar histórico ------------------------------//

app.get("/historico", async (req, res) => {
  try {
    const fechaActual = new Date();

    const fechas = [0, 1, 2].map((diasAtras) => {
      const fecha = new Date(fechaActual);
      fecha.setDate(fecha.getDate() - diasAtras);
      return obtenerFechaFormatoFirestore(fecha); 
    });


    let historico = [];

    for (const fecha of fechas) {

      const docDia = doc(dbFireBase, "ArduinoDataHistorico", fecha);
      const subColeccion = collection(docDia, "datos");

      const querySnapshot = await getDocs(subColeccion);

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        historico.push({
          fecha,
          hora: data.hora,
          humedad: parseFloat(data.humedad),
          temperatura: parseFloat(data.temperatura),
          calor: parseFloat(data.calor),
          agua: parseFloat(data.agua),
        });
      });
    }

    historico.sort((a, b) => {
      const [horaA, minA, segA] = a.hora.split(":").map(Number);
      const [horaB, minB, segB] = b.hora.split(":").map(Number);

      const fechaA = new Date(
        parseInt(a.fecha.slice(4, 8)),  // Año
        parseInt(a.fecha.slice(2, 4)) - 1, // Mes (0-indexed)
        parseInt(a.fecha.slice(0, 2)),  // Día
        horaA, minA, segA
      );

      const fechaB = new Date(
        parseInt(b.fecha.slice(4, 8)),
        parseInt(b.fecha.slice(2, 4)) - 1,
        parseInt(b.fecha.slice(0, 2)),
        horaB, minB, segB
      );

      return fechaA - fechaB; // Orden ascendente
    });


    res.json({ success: true, data: historico });
  } catch (error) {
    console.error("Error obteniendo el histórico:", error);
    res.status(500).json({ success: false, message: "Error en el servidor" });
  }
});



/**
 * ************************************************************************************
 * ************************************************************************************
 * *******************************        SOCKETS      ********************************
 * ************************************************************************************
 * ************************************************************************************
 */



export const ioServerB = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
})

// Conexión con Servidor A. Así recibo los datos
connectToServerA(ioServerB)

// Manejo de clientes
handleClientConnections(ioServerB)



//***************************************************** */

// Iniciar servidor
server.listen(puertoServerB, () => {
  const ahora = new Date();
  const horaActual = ahora.toLocaleTimeString();
  console.log(`✅ Servidor B corriendo en puerto ${puertoServerB}. - - - - - - > ${horaActual}`);
})
