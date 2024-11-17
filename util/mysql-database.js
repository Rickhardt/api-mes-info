//third-party packages
const sequelizeRef = require("sequelize");

const sequelize = new sequelizeRef(process.env.CREDENTIALSTABLE, process.env.DBUSERNAME, process.env.DBPASSWORD, {
  dialect: process.env.DIALECT,
  host: process.env.HOST,
  port: process.env.PORT
});

const newMySQLDatabase = new sequelizeRef(process.env.CREDENTIALSTABLE, process.env.DBUSERNAME, process.env.DBPASSWORD, {
  dialect: process.env.DIALECT,
  host: process.env.HOST,
  port: process.env.PORT
});

module.exports = newMySQLDatabase;
module.exports = sequelize;
