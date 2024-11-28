//third-party packages
const sequelizeRef = require("sequelize");
const sequelize = require("../util/mysql-database");
const connectionStringsDB = sequelize.sequelize;

const OracleDBConnections = connectionStringsDB.define(
  "cadenas_conexion",
  {
    ID: {
      type: sequelizeRef.INTEGER,
      autoIncrement: true,
      allowNull: false,
      primaryKey: true,
    },
    CADENA: {
      type: sequelizeRef.STRING,
      allowNull: false,
    },
    BASE: {
      type: sequelizeRef.STRING,
      allowNull: false,
    }
  },
  {
    // options
    connectionStringsDB,
    modelName: "OracleDBConnections",
    tableName: "cadenas_conexion",
    createdAt: "date_created",
    underscore: true,
    timestamps: false,
  }
);

module.exports = OracleDBConnections;
