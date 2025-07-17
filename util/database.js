//third-party packages
const oracledb = require("oracledb");
const { QueryTypes, where, Op } = require('sequelize');

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

//Custom references
const Credentials = require("../models/credentials-table.js");
const OracleDBConnections = require("../models/oracle-connections.js");
const ActivityPortalValidUsers = require("../models/activityportal-valid-users.js");
const PressingDimensionsParameters = require("../models/pressing_dimensions_parameters.js");
const AppUpdateLogModel = require("../models/app_update_log.js");
const NotificationsDBModel = require("../models/notifications-db.js");
const ActivityPortalUsers = ActivityPortalValidUsers.ActivityPortalValidUsers;
const pressTols = PressingDimensionsParameters.PressingDimensionsParameters
const appUpdateLog = AppUpdateLogModel.AppUpdateLogModel;
const notificationsDB = NotificationsDBModel.NotificationsDBModel;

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
exports.getPressingProductOnTolDimensionsTable = () => {
  return new Promise((resolve, reject) => {
    pressTols
      .findAll({
        attributes: ['PA_PART_TYPE'],
        where: { 
          PA_PART_TYPE: { 
            [Op.and]: { 
              [Op.ne]: null, 
              [Op.ne]: "" 
            } 
          } 
        }
      })
      .then((credentials) => resolve(credentials))
      .catch((err) => reject(err));
  });
};

exports.getPressingProductDimensions = (paProduct) => {
  return new Promise((resolve, reject) => {
    pressTols
      .findAll({
        attributes: ['DESIGN_ANODE_LENGTH', 'LOW_LENGTH_TOL', 'HIGH_LENGTH_TOL', 'MIN_ANODE_LENGTH', 'MAX_ANODE_LENGTH',
                     'DESIGN_ANODE_WIDTH', 'LOW_WIDTH_TOL', 'HIGH_WIDTH_TOL', 'MIN_ANODE_WIDTH', 'MAX_ANODE_WIDTH',
                     'DESIGN_ANODE_THICKNESS', 'LOW_THICK_TOL', 'HIGH_THICK_TOL', 'MIN_ANODE_THICKNESS', 'MAX_ANODE_THICKNESS'],
        where: { 
          PA_PART_TYPE: {
            [Op.eq]: paProduct,
          },
        }
      })
      .then((credentials) => resolve(credentials))
      .catch((err) => reject(err));
  });
};

/**
 * Busca la fecha y hora de la última vez que se hizo push a un repositorio. Esto se guarda en la tabla fw_extended_custom_values.apps_update_log
 * 
 * @param {string} appName 
 * @returns La fecha y hora de la última actualización
 */
exports.getAppLastUpdate = (appName) => {
  return new Promise((resolve, reject) => {
    appUpdateLog
      .findAll({
        attributes: ['LASTUPDATED'],
        where: { 
          APPNAME: {
            [Op.eq]: appName,
          },
        }
      })
      .then((results) => resolve(results))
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
  return new Promise((resolve, reject) => {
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
        for (let i = 0; i < valuesToUpdate.length; i++) {
          pressTols
            .update(valuesToUpdate[i], { where: whereClauseValues[i] })
            .then(() => resolve(true))
            .catch((error) => {
              reject(error);
              return;
            });
        }
        break;
      case "appUpdateLog":
        appUpdateLog
          .update(
            { LASTUPDATED: valuesToUpdate[0].LASTUPDATED },
            { 
              where: 
                    {
                      APPNAME: {
                        [Op.eq]: whereClauseValues[0].APPNAME,
                      }
                    }
            }
          )
          .then(() => resolve(true))
          .catch((error) => {
            reject(error);
            return;
          });
        break;
      case "notificationsDB":
        const mailRecipientArrayString = process.env.MAILRECIPIENT;
        const mailRecipientArray = mailRecipientArrayString.split(',');

        for (let index = 0; index < mailRecipientArray.length; index++) {
          notificationsDB
          .create(
            { 
              destinatario_correo: mailRecipientArray[index],
              Asunto: valuesToUpdate[0].mailSubject,
              Mensaje: valuesToUpdate[0].mailMessage,
            }
          )
          .then(() => resolve(true))
          .catch((error) => {
            reject(error);
          });
        }
        break;
    }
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
