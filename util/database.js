//third-party packages
const oracledb = require("oracledb");

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

//Custom references
const Credentials = require("../models/credentials-table.js");
const OracleDBConnections = require("../models/oracle-connections.js");
const ActivityPortalValidUsers = require("../models/activityportal-valid-users.js");
const asas = ActivityPortalValidUsers.ActivityPortalValidUsers;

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
    asas.findAll({
      attributes: ["USERNAME", "USERGROUP", "PLANT"],
      where: {
        USERID: userID
      },
    })
      .then((userFullName) => resolve(userFullName))
      .catch((err) => reject(err));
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