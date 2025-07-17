//third-party packages
const sequelizeRef = require("sequelize");
const sequelize = require("../util/mysql-database");
const emailNotificationsMySQLDatabase = sequelize.emailNotificationsMySQLDatabase;

exports.NotificationsDBModel = emailNotificationsMySQLDatabase.define(
  "notificaciones",
  {
    idNotificaciones: {
        type: sequelizeRef.INTEGER,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
    },
    destinatario_correo: {
        type: sequelizeRef.STRING,
        allowNull: false,
    },
    destinatario_nombre: {
        type: sequelizeRef.STRING,
        allowNull: false,
        defaultValue: '',
    },
    Asunto: {
        type: sequelizeRef.STRING,
        allowNull: true,
    },
    Mensaje: {
        type: sequelizeRef.STRING,
        allowNull: false,
    },
    Adjunto: {
        type: sequelizeRef.STRING,
        allowNull: true,
    },
    enviado: {
        type: sequelizeRef.INTEGER,
        allowNull: false,
        defaultValue: 0,
    },
    fecha: {
        type: sequelizeRef.DATE,
        allowNull: true,
    }
  },
  {
    // options
    emailNotificationsMySQLDatabase,
    modelName: "avx_anexo",
    tableName: "notificaciones",
    createdAt: "date_created",
    underscore: true,
    timestamps: false,
  }
);