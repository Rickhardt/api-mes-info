//third-party packages
import { createPool } from 'mysql2';
import { Kysely, MysqlDialect } from 'kysely';

// Custom files
import { Database } from '../types.ts';

const host = process.env.HOST;
if (!host) {
  throw new Error("host environment variable is required");
}

const database = process.env.CREDENTIALSTABLE;
if (!database) {
  throw new Error("database environment variable is required");
}

const port = process.env.PORT;
if (!port) {
  throw new Error("host environment variable is required");
}

const dialect = new MysqlDialect({
  pool: createPool({
    database: database,
    host: host,
    user: 'admin',
    password: '123',
    port: parseInt(port),
    connectionLimit: 10,
  })
});


// Database interface is passed to Kysely's constructor, and from now on, Kysely 
// knows your database structure.
// Dialect is passed to Kysely's constructor, and from now on, Kysely knows how 
// to communicate with your database.
export const db = new Kysely<Database>({
  dialect,
})

// exports.sequelize = new sequelizeRef(process.env.CREDENTIALSTABLE, process.env.DBUSERNAME, process.env.DBPASSWORD, {
//   dialect: process.env.DIALECT,
//   host: process.env.HOST,
//   port: process.env.PORT
// });

// exports.newMySQLDatabase = new sequelizeRef(process.env.FWAPITABLE, process.env.DBUSERNAME, process.env.DBPASSWORD, {
//   dialect: process.env.DIALECT,
//   host: process.env.HOST,
//   port: process.env.PORT
// });

// exports.emailNotificationsMySQLDatabase = new sequelizeRef(process.env.NOTIFICATIONSDB, process.env.EMAILNOTIFICATIONSDBUSERNAME, process.env.EMAILNOTIFICATIONSDBPASSWORD, {
//   dialect: process.env.DIALECT,
//   host: process.env.HOST,
//   port: process.env.PORT
// });
