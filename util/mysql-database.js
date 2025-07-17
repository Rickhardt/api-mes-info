//third-party packages
const sequelizeRef = require("sequelize");

exports.sequelize = new sequelizeRef(process.env.CREDENTIALSTABLE, process.env.DBUSERNAME, process.env.DBPASSWORD, {
  dialect: process.env.DIALECT,
  host: process.env.HOST,
  port: process.env.PORT
});

exports.newMySQLDatabase = new sequelizeRef(process.env.FWAPITABLE, process.env.DBUSERNAME, process.env.DBPASSWORD, {
  dialect: process.env.DIALECT,
  host: process.env.HOST,
  port: process.env.PORT
});

exports.emailNotificationsMySQLDatabase = new sequelizeRef(process.env.NOTIFICATIONSDB, process.env.EMAILNOTIFICATIONSDBUSERNAME, process.env.EMAILNOTIFICATIONSDBPASSWORD, {
  dialect: process.env.DIALECT,
  host: process.env.HOST,
  port: process.env.PORT
});
