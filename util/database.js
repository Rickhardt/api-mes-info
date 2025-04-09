//third-party packages
const oracledb = require("oracledb");
const { QueryTypes } = require('sequelize');

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

//Custom references
const Credentials = require("../models/credentials-table.js");
const OracleDBConnections = require("../models/oracle-connections.js");
const ActivityPortalValidUsers = require("../models/activityportal-valid-users.js");
const PressingDimensionsParameters = require("../models/pressing_dimensions_parameters.js");
const ActivityPortalUsers = ActivityPortalValidUsers.ActivityPortalValidUsers;
const pressTols = PressingDimensionsParameters.PressingDimensionsParameters

/************************ Consultas bases MySQL ************************/

//Retorna las credenciales para la base seleccionada
exports.credentialResults = (tableToQuery) => {
  return new Promise((resolve, reject) => {
    Credentials.findAll({
      attributes: ["USER", "PASSWORD"],
      where: {
        DB: tableToQuery,
      },
    })
      .then((credentials) => resolve(credentials))
      .catch((err) => reject(err));
  });
};

//Retorna la cadena de conexion para la base seleccionada
exports.connectionString = (tableToQuery) => {
  return new Promise((resolve, reject) => {
    OracleDBConnections.findAll({
      attributes: ["CADENA"],
      where: {
        BASE: tableToQuery,
      },
    })
      .then((conectionStrings) => resolve(conectionStrings))
      .catch((err) => reject(err));
  });
};

//Retorna el nombre y apellido segun el usuario de Factory Works.
exports.fwUserName = (userID) => {
  return new Promise((resolve, reject) => {
    ActivityPortalUsers.findAll({
      attributes: ["USERNAME", "USERGROUP", "PLANT"],
      where: {
        USERID: userID
      },
    })
      .then((userFullName) => resolve(userFullName))
      .catch((err) => reject(err));
  });
};

/**
 * Se conecta la base de datos fw_extended_custom_values
 * @returns objecto de conexión de la tabla
 */
exports.pressingDimensionTols = () => {
  return new Promise((resolve, reject) => {
    pressTols.findAll()
      .then((credentials) => resolve(credentials))
      .catch((err) => reject(err));
  });
};

/**
 * Ejecuta SQL "crudo" a una base de datos. Utiliza la librarí `sequelize`
 * @param {string} databaseModel El nombre del modelo de la base de datos que se debe utilizar. Los valores disponibles son: credentials, oracleConn, activityPortals, pressTols
 * @param {object} valuesToUpdate Una matriz de objetos con las claves y valores de los campos que deben actualizarse en el modelo. Ver https://sequelize.org/docs/v6/core-concepts/model-querying-basics/#simple-update-queries para más información.
 * @param {object} whereClauseValues Una matriz de objetos con las claves y valores del campo que servirán como cláusula WHERE. Ídem
 * @returns true, si los valores fueron actualizados sin problemas; un objeto `error` en otro caso.
 */
exports.updateValuesOnDB = (databaseModel, valuesToUpdate, whereClauseValues) => {
  switch (databaseModel) {
    case "credentials":
      databaseModel = Credentials;
      break;
    case "oracleConn":
      databaseModel = OracleDBConnections;
      break;
    case "activityPortals":
      databaseModel = ActivityPortalUsers;
      break;
    case "pressTols":
      databaseModel = pressTols;
      break;
    default:
      break;
  }

  return new Promise((resolve, reject) => {
    for (let i = 0; i < valuesToUpdate.length; i++) {
      databaseModel
        .update(valuesToUpdate[i], { where: whereClauseValues[i] })
        .catch((error) => {
          reject(error);
          return;
        });
    }

    resolve(true);
  });
};
/***********************************************************************/

//Retorna un objeto de conexion para ejecutar consultas a Oracle (aunque el nombre diga "repmes" puede ser a cualquier base, el nombre es algo "legacy" en este punto XD)
exports.connectionRepmes = (credentials, connectionString) => {
  return new Promise((resolve, reject) => {
    oracledb
      .createPool({
        user: credentials[0]["dataValues"]["USER"].toString(),
        password: credentials[0]["dataValues"]["PASSWORD"].toString(),
        connectString: connectionString[0]["dataValues"]["CADENA"].toString(),
      })
      .then((connection) => resolve(connection))
      .catch((err) => reject(err));
  });
};
