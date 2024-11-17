//third-party packages
const sequelizeRef = require("sequelize");
const newMySQLDatabase = require("../util/mysql-database");

const OracleDBConnections = newMySQLDatabase.define(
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
    newMySQLDatabase,
    modelName: "OracleDBConnections",
    tableName: "cadenas_conexion",
    createdAt: "date_created",
    underscore: true,
    timestamps: false,
  }
);

module.exports = OracleDBConnections;
