//third-party packages
const sequelizeRef = require("sequelize");
const sequelize = require("../util/mysql-database");
const newMySQLDatabase = sequelize.newMySQLDatabase;

exports.AppUpdateLogModel = newMySQLDatabase.define(
  "apps_update_log",
  {
    ID: {
        type: sequelizeRef.INTEGER,
        allowNull: false,
    },
    APPNAME: {
        type: sequelizeRef.STRING,
        allowNull: false,
    },
    LASTUPDATED: {
        type: sequelizeRef.DATE,
        allowNull: false,
    }
  },
  {
    // options
    newMySQLDatabase,
    modelName: "AppUpdateLogModel",
    tableName: "apps_update_log",
    createdAt: "date_created",
    underscore: true,
    timestamps: false,
  }
);