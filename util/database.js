//third-party packages
const oracledb = require("oracledb");

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

//Custom references
const Credentials = require("../models/credentials-table");
const OracleDBConnections = require("../models/oracle-connections.js");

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
