//third-party packages
const sequelizeRef = require("sequelize");
const sequelize = require("../util/mysql-database");
const newMySQLDatabase = sequelize.newMySQLDatabase;

exports.ActivityPortalValidUsers = newMySQLDatabase.define(
  "fw_activityportal_valid_users",
  {
    ID: {
      type: sequelizeRef.INTEGER,
      autoIncrement: true,
      allowNull: false,
      primaryKey: true,
    },
    USERID: {
      type: sequelizeRef.STRING,
      allowNull: false,
    },
    USERNAME: {
      type: sequelizeRef.STRING,
      allowNull: false,
    },
    USERGROUP: {
      type: sequelizeRef.STRING,
      allowNull: false,
    },
    PLANT: {
      type: sequelizeRef.STRING,
      allowNull: false,
    },
    ACTIVE: {
      type: sequelizeRef.INTEGER,
      allowNull: false,
    },
    LASTMODIFIED: {
      type: sequelizeRef.DATE,
      allowNull: false,
    },
  },
  {
    // options
    newMySQLDatabase,
    modelName: "ActivityPortalValidUsers",
    tableName: "fw_activityportal_valid_users",
    createdAt: "date_created",
    underscore: true,
    timestamps: false,
  }
);
