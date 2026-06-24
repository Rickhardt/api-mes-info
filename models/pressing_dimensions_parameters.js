//third-party packages
const sequelizeRef = require("sequelize");
const sequelize = require("../util/mysql-database");
const newMySQLDatabase = sequelize.newMySQLDatabase;

exports.PressingDimensionsParameters = newMySQLDatabase.define(
  "pressing_dimensions_parameters",
  {
    ID: {
        type: sequelizeRef.INTEGER,
        allowNull: false,
    },
    PA_PART_TYPE: {
        type: sequelizeRef.STRING,
        allowNull: false,
    },
    DESIGN_ANODE_LENGTH: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    DESIGN_ANODE_WIDTH: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    DESIGN_ANODE_THICKNESS: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    MIN_ANODE_LENGTH: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    MIN_ANODE_WIDTH: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    MIN_ANODE_THICKNESS: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    MAX_ANODE_LENGTH: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    MAX_ANODE_WIDTH: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    MAX_ANODE_THICKNESS: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    LOW_LENGTH_TOL: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    LOW_WIDTH_TOL: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    LOW_THICK_TOL: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    HIGH_LENGTH_TOL: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    HIGH_WIDTH_TOL: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    HIGH_THICK_TOL: {
        type: sequelizeRef.DECIMAL(3, 4),
        allowNull: false,
    },
    MODIFIEDBY: {
        type: sequelizeRef.STRING,
        allowNull: false,
    },
    LAST_UPDATED: {
        type: sequelizeRef.DATE,
        allowNull: false,
    }
  },
  {
    // options
    newMySQLDatabase,
    modelName: "PressingDimensionsParameters",
    tableName: "pressing_dimensions_parameters",
    createdAt: "date_created",
    underscore: true,
    timestamps: false,
  }
);