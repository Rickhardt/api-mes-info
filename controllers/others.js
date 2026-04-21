//third-party packages
const { validationResult } = require("express-validator");
const oracledb = require("oracledb");
const soapRequest = require('easy-soap-request');
const { XMLParser } = require("fast-xml-parser");
const jwt = require('jose');
const nodemailer = require('nodemailer');
const exec = require("child_process").exec;

//Custom References
const RepmesTables = require("../util/database");
const { error } = require("console");
const { stdout, stderr } = require("process");

//Variables
let batch;
let locator;
let buffer;
let user;
let occupied;
let capacity;
let sql;

let yearActual;
let monthActual;
let dayActual;
let hourActual;
let minutesActual;
let secondsActual;

let credentials;
let connectionString;

//Array de valores que se van a insertar en una tabla
const arrayValuesToInsert = Array();

//Array de valores a modificar en tabla
const arrayValuesToModify = Array();

/****************************** GET methods **********************************/

///Información de las razones de rechazo según el paso
///Extraído de MES
exports.getRejectCodes = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  const rejectCodesStep = req.params.stepName;
  let responseToSend = {
    MENSAJE: "Razones de rechazo del paso enviado.",
  };

  batch = [];

  //Formando la sentencia para número desconocido de valores
  sql =
    "SELECT STEP_NAME, REJECT_CODE, REJECT_CATEGORY, STATE, DESCRIPTION, DESCRIPTION_LL, SHORTCUT, UNITS_LL " +
    "FROM FW_PROD.FWCATNS_REJECT_CODES " +
    "WHERE STEP_NAME = :v0";

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, [rejectCodesStep])
                .then((results) => {
                  results.rows.push(responseToSend);
                  res.status(200).json(results.rows);
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE: error.message,
                    ERRORES: error,
                  });
                });
            });
          })
          .catch((error) => {
            res.status(422).json({
              MENSAJE: error.message,
              ERRORES: error.array(),
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

///Información de la recete de AcidClean para los lotes de proceso quimico
///Extraído de MES
exports.getBatchRecipe = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  const batch = req.params.batch;

  //Formando la sentencia para número desconocido de valores
  sql =
    "WITH PART_NBR_OLD AS " +
    "(SELECT A.NAME AS PRODUCTNAME, G.NAME AS ATTRIBUTE, F.MAGNITUDE " +
    "      FROM FW_PROD.FWPRODUCT A " +
    "      INNER JOIN FW_PROD.FWPRODUCT_N2M B ON B.FROMID = A.SYSID " +
    "      INNER JOIN FW_PROD.FWPRODUCTVERSION C ON C.SYSID = B.TOID " +
    "      INNER JOIN FW_PROD.FWPRODUCTVERSION_N2M D ON D.FROMID = C.SYSID " +
    "      INNER JOIN FW_PROD.FWPRPATTRIBUTEINSTANCE F ON F.SYSID = D.TOID " +
    "      INNER JOIN FW_PROD.FWPRPATTRIBUTE G ON G.SYSID = F.ATTRCLASS " +
    "      WHERE C.REVSTATE = 'Active' AND D.KEYDATA = 'Form_Recipe') " +
    "SELECT A.PRODUCTNAME, I.PARAMETER_NAME, I.RECIPE_NAME, I.PARAMETER_VALUE_STRING, " +
    "     A.COMPONENTQTY, H.VALDATA AS QTY_PALLETS, C.STEPNAME " +
    "FROM FW_PROD.FWLOT A " +
    "INNER JOIN FW_PROD.FWLOT_N2M B ON B.FROMID = A.SYSID " +
    "INNER JOIN FW_PROD.FWWIPSTEP C ON C.SYSID = B.TOID " +
    "INNER JOIN FW_PROD.FWWIPSTEP_N2M E ON E.FROMID = C.SYSID AND C.CURRENTRULEINDEX = E.SEQUENCE " +
    "INNER JOIN FW_PROD.FWWIPSTEPRULE F ON F.SYSID = E.TOID " +
    "INNER JOIN PART_NBR_OLD G ON G.PRODUCTNAME = A.PRODUCTNAME " +
    "INNER JOIN FW_PROD.FWLOT_PN2M H ON H.FROMID = A.SYSID " +
    "INNER JOIN FW_PROD.FWCATNS_PROCESS_RECIPES I ON I.RECIPE_NAME = G.MAGNITUDE AND I.PARAMETER_NAME = 'Acid_Clean' " +
    "WHERE A.APPID = :v0 AND H.KEYDATA = 'QTY_PALLETS' AND I.STATE = 'Active'";

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, [batch])
                .then((results) => {
                  res.status(200).json(results.rows);
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE: error.message,
                    ERRORES: error,
                  });
                });
            });
          })
          .catch((error) => {
            res.status(422).json({
              MENSAJE: error.message,
              ERRORES: error.array(),
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

///Retorna el nombre asociado al badge en la tabla FWCATNS_OPERATORS. De no existir retorna un espacio en blanco
///Extraído de MES
exports.getOperatorName = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  const badge = req.params.badge;

  //Formando la sentencia para número desconocido de valores
  sql =
    `SELECT NVL((FIRST_NAME || LAST_NAME), '') AS "userName"
     FROM FW_PROD.FWCATNS_OPERATORS
     WHERE PERSONAL_ID = :v0`;

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, [badge])
                .then((results) => {
                  res.status(200).json(results.rows);
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE: error.message,
                    ERRORES: error,
                  });
                });
            });
          })
          .catch((error) => {
            res.status(422).json({
              MENSAJE: error.message,
              ERRORES: error.array(),
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

///Cantidad de ubicaciones disponibles para un Buffer determinado
///Extraído de MES
exports.getAvailableLocators = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";
  let protoResponse = null;
  let connectionResource = null;

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  const buffer = req.params.bufferName;
  let responseToSend = {
    MENSAJE:
      "Se toma como ubicación disponible la que cumpla la siguiente condición: (OCCUPIED = 0 AND CAPACITY = 1 AND CURRENT_LOT IS NULL)",
  };

  batch = [];

  //Formando la sentencia para número desconocido de valores
  sql =
    "SELECT LOCATION, USERID, TIMEOFCHANGE " +
    "FROM FW_PROD.FWCATNS_LOCATIONS " +
    "WHERE BUFFER = :v0 AND OCCUPIED = 0 AND CAPACITY = 1 AND CURRENT_LOT IS NULL";

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            connectionResource = results;
            //Retorna las ubicaciones que están disponibles, el último usuario que modificó el estado de la ubicación y la hora en que sucedió
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, [buffer])
                .then((results) => {
                  protoResponse = results.rows;
                }) //Obtiene el total de ubicaciones que se consideran disponibles
                .then((results) => {
                  connectionResource
                    .getConnection()
                    .then((oracleDbConnection) => {
                      sql =
                        "SELECT COUNT(*) Total_Ubicaciones_Disponibles " +
                        "FROM FW_PROD.FWCATNS_LOCATIONS " +
                        "WHERE BUFFER = :v0 AND OCCUPIED = 0 AND CAPACITY = 1 AND CURRENT_LOT IS NULL";

                      oracleDbConnection
                        .execute(sql, [buffer])
                        .then((results) => {
                          protoResponse.push(results.rows);
                          protoResponse.push(responseToSend);
                          res.status(200).json(protoResponse);
                        })
                        .catch((error) => {
                          res.status(422).json({
                            MENSAJE: error.message,
                            ERRORES: error,
                          });
                        });
                    });
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE: error.message,
                    ERRORES: error,
                  });
                });
            });
          })
          .catch((error) => {
            res.status(422).json({
              MENSAJE: error.message,
              ERRORES: error.array(),
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

///Retorna información de ubicaciones de buffer según petición del usuario. Las consultas se generan basados en estos parámetros
///Extraído de MES
exports.getLocationInformation = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  //Variables para determinar si se han enviado ubicaciones en específico o no
  let initialNumberFieldsSet = false;
  let finalNumberFieldsSet = false;

  //Variables que tendran las ubicaciones en específico
  let initialNumberFields;
  let finalNumberFields;

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  let bufferType = "";
  const estadoBuffer = req.query.estadoBuffer;

  if (req.query.initialNumberFields != null) {
    initialNumberFieldsSet = true;
    initialNumberFields = req.query.initialNumberFields;
  }

  if (req.query.finalNumberFields != null) {
    finalNumberFieldsSet = true;
    finalNumberFields = req.query.finalNumberFields;
  }

  switch (req.query.bufferType) {
    case "paBuffer":
      bufferType = "PABUFFER";
      break;
    case "raBuffer":
      bufferType = "RABUFFER";
      break;
      case "rnBuffer":
        bufferType = "RNBUFFER";
        break;
    case "cfBuffer":
      bufferType = "CFBUFFER";
      break;
    default:
      bufferType = "RABUFFER";
      break;
  }

  //Conformal y solo las ubicaciones que se ingresaron (sino todas las ubicaciones)
  if (estadoBuffer == "all" && bufferType == "CFBUFFER") {
    /// Se comprueba si los usuarios han ingresado un rango específico de ubicaciones, de no haberlas retorna todas las ubicaciones creadas para el buffer seleccionado.
    /// Luego arma la consulta dependiendo de cuantos "rangos" diferentes se ingresaron. En caso de ser más de 1 la consulta se construye con UNION para retornar los diferentes rangos en una sola respuesta
    if (initialNumberFieldsSet && finalNumberFieldsSet) {
      for (i = 0; i < initialNumberFields.length; i++) {
        if (i == initialNumberFields.length - 1) {
          sql =
            sql +
            `SELECT * FROM (SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
            `FROM FW_PROD.FWCATNS_LOCATIONS ` +
            `WHERE BUFFER = '` +
            bufferType +
            `' AND REGEXP_LIKE(LOCATION, '^CF\\\\d{2,4}$')) WHERE ` +
            `(TO_NUMBER(SUBSTR(LOCATION, 3)) >= ` +
            parseInt(initialNumberFields[i]) +
            ` AND ` +
            `TO_NUMBER(SUBSTR(LOCATION, 3)) <= ` +
            parseInt(finalNumberFields[i]) +
            `)`;
        } else {
          sql =
            sql +
            `SELECT * FROM (SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
            `FROM FW_PROD.FWCATNS_LOCATIONS ` +
            `WHERE BUFFER = '` +
            bufferType +
            `' AND REGEXP_LIKE(LOCATION, '^CF\\\\d{2,4}$')) WHERE ` +
            `(TO_NUMBER(SUBSTR(LOCATION, 3)) >= ` +
            parseInt(initialNumberFields[i]) +
            ` AND ` +
            `TO_NUMBER(SUBSTR(LOCATION, 3)) <= ` +
            parseInt(finalNumberFields[i]) +
            `) UNION `;
        }
      }
    } else {
      sql =
        `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
        `FROM FW_PROD.FWCATNS_LOCATIONS ` +
        `WHERE BUFFER = '` +
        bufferType +
        `'`;
    }
    //Conformal y solo ubicaciones activas
  } else if (estadoBuffer == "available" && bufferType == "CFBUFFER") {
    sql =
      `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
      `FROM FW_PROD.FWCATNS_LOCATIONS ` +
      `WHERE BUFFER = 'CFBUFFER' AND REGEXP_LIKE(LOCATION, '^\\\w{2}\\\d{2,4}') AND ` +
      `      ((OCCUPIED = 1 AND CAPACITY = 1 AND CURRENT_LOT != 'INVALID') OR ` +
      `     (OCCUPIED = 0 AND CAPACITY = 1 AND CURRENT_LOT IS NULL))`;
    //Conformal y solo ubicaciones inactivas
  } else if (estadoBuffer == "disable" && bufferType == "CFBUFFER") {
    sql =
      `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
      `FROM FW_PROD.FWCATNS_LOCATIONS ` +
      `WHERE BUFFER = 'CFBUFFER' AND REGEXP_LIKE(LOCATION, '^\\\w{2}\\\d{2,4}') AND ` +
      `      (OCCUPIED = 0 AND CAPACITY = 0 AND (CURRENT_LOT = 'INVALID' OR CURRENT_LOT IS NULL))`;
    //Cualquiera que no sea Conformal y solo las que se seleccionaron (sino todas las ubicaciones)
  } else if (estadoBuffer == "all" && bufferType == "RABUFFER") {
    if (initialNumberFieldsSet && finalNumberFieldsSet) {
      for (i = 0; i < initialNumberFields.length; i++) {
        if (i == initialNumberFields.length - 1) {
          sql =
            sql +
            `SELECT * FROM (SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
            `FROM FW_PROD.FWCATNS_LOCATIONS ` +
            `WHERE BUFFER = '` +
            bufferType +
            `' AND REGEXP_LIKE(LOCATION, '\\\w{1,2}\\\d{2,4}\\\w{1}')) WHERE ` +
            `(TO_NUMBER(SUBSTR(LOCATION, 3, (LENGTH(LOCATION) - 3))) >= ` +
            parseInt(initialNumberFields[i]) +
            ` AND ` +
            `TO_NUMBER(SUBSTR(LOCATION, 3, (LENGTH(LOCATION) - 3))) <= ` +
            parseInt(finalNumberFields[i]) +
            `)`;
        } else {
          sql =
            sql +
            `SELECT * FROM (SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
            `FROM FW_PROD.FWCATNS_LOCATIONS ` +
            `WHERE BUFFER = '` +
            bufferType +
            `' AND REGEXP_LIKE(LOCATION, '\\\w{1,2}\\\d{2,4}\\\w{1}')) WHERE ` +
            `(TO_NUMBER(SUBSTR(LOCATION, 3, (LENGTH(LOCATION) - 3))) >= ` +
            parseInt(initialNumberFields[i]) +
            ` AND ` +
            `TO_NUMBER(SUBSTR(LOCATION, 3, (LENGTH(LOCATION) - 3))) <= ` +
            parseInt(finalNumberFields[i]) +
            `) UNION `;
        }
      }
    } else {
      sql =
        `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
        `FROM FW_PROD.FWCATNS_LOCATIONS ` +
        `WHERE BUFFER = '` +
        bufferType +
        `'`;
    }
    //Conformal y solo ubicaciones activas
  } else if (estadoBuffer == "available" && bufferType == "RABUFFER") {
    sql =
      `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
      ` FROM FW_PROD.FWCATNS_LOCATIONS ` +
      ` WHERE BUFFER = 'RABUFFER' AND REGEXP_LIKE(LOCATION, '\\\w{1,2}\\\d{2,4}\\\w{1}') AND ` +
      `       (OCCUPIED = 0 AND CAPACITY = 1 AND CURRENT_LOT IS NULL)`;
    //Conformal y solo ubicaciones inactivas
  } else if (estadoBuffer == "disable" && bufferType == "RABUFFER") {
    sql =
      `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
      `FROM FW_PROD.FWCATNS_LOCATIONS ` +
      `WHERE BUFFER = 'RABUFFER' AND REGEXP_LIKE(LOCATION, '\\\w{1,2}\\\d{2,4}\\\w{1}') AND ` +
      `      (OCCUPIED = 0 AND CAPACITY = 0 AND CURRENT_LOT = 'INVALID')`;
    //Cualquiera que no sea Conformal y solo las que se seleccionaron (sino todas las ubicaciones)
  } else if (estadoBuffer == "all" && bufferType == "RNBUFFER") {
    if (initialNumberFieldsSet && finalNumberFieldsSet) {
      for (i = 0; i < initialNumberFields.length; i++) {
        if (i == initialNumberFields.length - 1) {
          sql =
            sql +
            `SELECT * FROM (SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
            `FROM FW_PROD.FWCATNS_LOCATIONS ` +
            `WHERE BUFFER = '` +
            bufferType +
            `' AND REGEXP_LIKE(LOCATION, '\\\w{1,2}\\\d{2,4}\\\w{1}')) WHERE ` +
            `(TO_NUMBER(SUBSTR(LOCATION, 3, (LENGTH(LOCATION) - 3))) >= ` +
            parseInt(initialNumberFields[i]) +
            ` AND ` +
            `TO_NUMBER(SUBSTR(LOCATION, 3, (LENGTH(LOCATION) - 3))) <= ` +
            parseInt(finalNumberFields[i]) +
            `)`;
        } else {
          sql =
            sql +
            `SELECT * FROM (SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
            `FROM FW_PROD.FWCATNS_LOCATIONS ` +
            `WHERE BUFFER = '` +
            bufferType +
            `' AND REGEXP_LIKE(LOCATION, '^\\\\w{2}\\\\d{3,4}\\\\w{1}')) WHERE ` +
            `(TO_NUMBER(SUBSTR(LOCATION, 3, (LENGTH(LOCATION) - 3))) >= ` +
            parseInt(initialNumberFields[i]) +
            ` AND ` +
            `TO_NUMBER(SUBSTR(LOCATION, 3, (LENGTH(LOCATION) - 3))) <= ` +
            parseInt(finalNumberFields[i]) +
            `) UNION `;
        }
      }
    } else {
      sql =
        `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
        `FROM FW_PROD.FWCATNS_LOCATIONS ` +
        `WHERE BUFFER = '` +
        bufferType +
        `'`;
    }
    //RNBUFFER y solo ubicaciones activas
  } else if (estadoBuffer == "available" && bufferType == "RNBUFFER") {
    sql =
      `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
      ` FROM FW_PROD.FWCATNS_LOCATIONS ` +
      ` WHERE BUFFER = 'RNBUFFER' AND REGEXP_LIKE(LOCATION, '\\\w{1,2}\\\d{2,4}\\\w{1}') AND ` +
      `      (OCCUPIED = 0 AND CAPACITY = 0 AND (CURRENT_LOT = 'INVALID' OR CURRENT_LOT IS NULL))`;
    //RNBUFFER y solo ubicaciones inactivas
  } else if (estadoBuffer == "disable" && bufferType == "RNBUFFER") {
    sql =
      `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
      `FROM FW_PROD.FWCATNS_LOCATIONS ` +
      `WHERE BUFFER = 'RNBUFFER' AND REGEXP_LIKE(LOCATION, '\\\w{1,2}\\\d{2,4}\\\w{1}') AND ` +
      `   ((OCCUPIED = 1 AND CAPACITY = 1 AND CURRENT_LOT != 'INVALID') OR ` +
      `    (OCCUPIED = 0 AND CAPACITY = 1 AND CURRENT_LOT IS NULL))`;
    //Cualquiera que no sea RNBUFFER y solo las que se seleccionaron (sino todas las ubicaciones)
  } else if (estadoBuffer == "all" && bufferType == "PABUFFER") {
    if (initialNumberFieldsSet && finalNumberFieldsSet) {
      for (i = 0; i < initialNumberFields.length; i++) {
        if (i == initialNumberFields.length - 1) {
          sql =
            sql +
            `SELECT * FROM (SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
            `FROM FW_PROD.FWCATNS_LOCATIONS ` +
            `WHERE BUFFER = '` +
            bufferType +
            `' AND REGEXP_LIKE(LOCATION, '^C\\\\d{3}\\\\w{1}')) WHERE ` +
            `(TO_NUMBER(SUBSTR(LOCATION, 2, 3)) >= ` +
            parseInt(initialNumberFields[i]) +
            ` AND ` +
            `TO_NUMBER(SUBSTR(LOCATION, 2, 3)) <= ` +
            parseInt(finalNumberFields[i]) +
            `)`;
        } else {
          sql =
            sql +
            `SELECT * FROM (SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
            `FROM FW_PROD.FWCATNS_LOCATIONS ` +
            `WHERE BUFFER = '` +
            bufferType +
            `' AND REGEXP_LIKE(LOCATION, '^C\\\\d{3}\\\\w{1}')) WHERE ` +
            `(TO_NUMBER(SUBSTR(LOCATION, 2, 3)) >= ` +
            parseInt(initialNumberFields[i]) +
            ` AND ` +
            `TO_NUMBER(SUBSTR(LOCATION, 2, 3)) <= ` +
            parseInt(finalNumberFields[i]) +
            `) UNION `;
        }
      }
    } else {
      sql =
        `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
        `FROM FW_PROD.FWCATNS_LOCATIONS ` +
        `WHERE BUFFER = '` +
        bufferType +
        `'`;
    }
    //Conformal y solo ubicaciones activas
  } else if (estadoBuffer == "available" && bufferType == "PABUFFER") {
    sql =
      `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
      ` FROM FW_PROD.FWCATNS_LOCATIONS ` +
      ` WHERE BUFFER = 'PABUFFER' AND REGEXP_LIKE(LOCATION, '^C\\\d{2,4}\\\w{1}') AND ` +
      `      (OCCUPIED = 0 AND CAPACITY = 0 AND (CURRENT_LOT = 'INVALID' OR CURRENT_LOT IS NULL))`;
    //Conformal y solo ubicaciones inactivas
  } else if (estadoBuffer == "disable" && bufferType == "PABUFFER") {
    sql =
      `SELECT BUFFER, LOCATION, CURRENT_LOT, OCCUPIED, CAPACITY, USERID, TIMEOFCHANGE ` +
      `FROM FW_PROD.FWCATNS_LOCATIONS ` +
      `WHERE BUFFER = 'PABUFFER' AND REGEXP_LIKE(LOCATION, '^C\\\d{2,4}') AND ` +
      `   ((OCCUPIED = 1 AND CAPACITY = 1 AND CURRENT_LOT != 'INVALID') OR ` +
      `    (OCCUPIED = 0 AND CAPACITY = 1 AND CURRENT_LOT IS NULL))`;
    //Cualquiera que no sea Conformal y solo las que se seleccionaron (sino todas las ubicaciones)
  }

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql)
                .then((results) => {
                  res.status(200).json(results.rows);
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE: error.message,
                    ERRORES: error,
                  });
                });
            });
          })
          .catch((error) => {
            res.status(422).json({
              MENSAJE: error.message,
              ERRORES: error.array(),
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

/**
 * Nombre completo de usurio logueado a pagina https://fwrulesapi.avxels.com/eng-activities/main-page/ (La version que escrita en React)
 * La forma que este metodo va a esperar la respuesta es /fwusernamebyid?userid=user. Por ejemplo, /fwusernamebyid?userid=LetoA
 * @param {*} req
 * @param {*} res
 * @param {*} next
 * @returns Un string con el nombre completo
 */
///Extraído de MySQL
exports.getFWUserNameByUserId = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  const userid = req.query.userid;
  let responseToSend = {
    MENSAJE:
      "Hubo un problema con el ID del usuario enviado.",
  };

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.fwUserName(userid).then((results) => {
      res.status(200).json(results[0].dataValues);
    }).catch((error) => {
        res.status(400).json({
          MENSAJE: responseToSend,
          ERRORES: error.message,
        });
      });
  } catch (error) {
    res.status(400).json({
      MENSAJE: responseToSend,
      ERRORES: error.message,
    });
  }
};

/**
 * Roles asociados al usuario logueado a pagina https://fwrulesapi.avxels.com/eng-activities/main-page/ (La version que está escrita en React)
 * @param {*} req El cuerpo de la petición debe ser el usuario con el se loguea a Factory Works. Por ejemplo, LetoA
 * @param {*} res
 * @param {*} next
 * @returns Un JSON con los roles asociados al usuario
 */
//Extraído de Oracle
exports.getFWUserRoles = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  let responseToSend = {
    MENSAJE:
      "Hubo un problema al buscar los roles asignados al usuario.",
  };

  if(req.query.userid === undefined || req.query.userid === null || req.query.userid === "") {
    return res.status(422).json({
      MENSAJE: "No se puede buscar información sin un ID de usuario.",
    });
  }

  const userid = req.query.userid;

  //Formando la sentencia para número desconocido de valores
  sql = `SELECT A.USERGROUPNAME
         FROM FW_PROD.FWUSERGROUP A
         INNER JOIN FW_PROD.FWUSERGROUP_N2M B ON B.FROMID = A.SYSID
         INNER JOIN FW_PROD.FWUSERPROFILE C ON C.SYSID = B.TOID
         WHERE C.USERNAME = :v0`;

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;
      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, [userid])
                .then((results) => {
                  res.status(200).json(results.rows);
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE: error.message,
                    ERRORES: error,
                  });
                });
            });
          })
          .catch((error) => {
            res.status(400).json({
              MENSAJE: responseToSend,
              ERRORES: error.message,
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: responseToSend,
      ERRORES: error.message,
    });
  }
};

/****************************** POST methods **********************************/

///Inserta localizadores nuevos
///Inserción a MES
exports.postNewLocators = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";
  user = "";
  let commitingUser = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  //Se forma la hora con el formato aceptado actualmente por Factory Works
  const dateActual = new Date();

  yearActual = dateActual.toLocaleDateString("es-SV", { year: "numeric" });
  monthActual = dateActual.toLocaleDateString("es-SV", {
    month: "2-digit",
  });
  dayActual = dateActual.toLocaleDateString("es-SV", { day: "2-digit" });

  hourActual = dateActual.toLocaleTimeString("es-SV", {
    hour: "2-digit",
    hour12: false,
  });
  minutesActual = dateActual.toLocaleTimeString("es-SV", {
    minute: "2-digit",
  });
  secondsActual = dateActual.toLocaleTimeString("es-SV", {
    second: "2-digit",
  });

  formattedDate =
    yearActual +
    monthActual +
    dayActual +
    " " +
    hourActual +
    minutesActual +
    secondsActual +
    "000";

  arrayValuesToInsert.length = 0;
  locator = [];
  buffer = [];

  switch (Object.keys(req.body).length) {
    case 0:
      return res.status(422).json({
        MENSAJE:
          "No se puede insertar datos, un par LOCALIZADOR-BUFFER está incompleto. Verifique el cuerpo de la petición",
      });
      break;
    default:
      Object.keys(req.body).forEach((element) => {
        locator.push(req.body[element]["LOCATOR"]);
      });

      Object.keys(req.body).forEach((element) => {
        buffer.push(req.body[element]["BUFFER"]);
      });
      break;
  }

  //Usuario utilizado para la inserción de datos
  user =
    req.body[Object.keys(req.body)[Object.keys(req.body).length - 1]]["USER"];

  //Se verifica que el usuario exista y que tenga permisos de escritura en la base (por el momento esto significa que el rol sea UNIVERSAl)
  //Sentencia a utilizar para la verificación
  sql =
    "SELECT USERNAME, NICKNAME FROM FW_PROD.FWUSERPROFILE WHERE USERNAME = :v1";

  //Ejecutando consulta a base de datos.
  try {
    RepmesTables.credentialResults("MESSAL_PROD_RW").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        connectionString = results;

        RepmesTables.connectionRepmes(credentials, connectionString)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, [user])
                .then((results) => {
                  if (results.rows.length === 0) {
                    const error = new Error(
                      "No se encontró ningún registro para el usuario ingresado. Verifique que fue escrito de forma correcta y pruebe de nuevo."
                    );

                    error.statusCode = 404;
                    throw error;
                  }

                  if (results.rows[0]["NICKNAME"] === null) {
                    commitingUser = results.rows[0]["USERNAME"];
                  } else {
                    commitingUser = results.rows[0]["NICKNAME"];
                  }

                  //Formando la sentencia para número desconocido de valores
                  sql =
                    "INSERT INTO FW_PROD.FWCATNS_LOCATIONS VALUES(:v1, :v2, :v3, :v4, :v5, :v6, :v7)";

                  for (let index = 0; index < locator.length; index++) {
                    //Valores a insertar en tabla
                    arrayValuesToInsert[index] = [
                      buffer[index], //Tipo de bodega
                      locator[index], //Ubicación física en bodega
                      null, //Lote actual en ubicación
                      0, //Ocupado (sí, no)
                      1, //Disponibilidad (sí, no)
                      commitingUser, //Usuario que agregó las ubicaciones
                      formattedDate, //Fecha en la que se realizó la inserción
                    ];
                  }

                  const executionOptions = {
                    autoCommit: true,
                    batcheErrors: true,
                    bindDefs: [
                      { type: oracledb.STRING, maxSize: 8 },
                      { type: oracledb.STRING, maxSize: 8 },
                      { type: oracledb.STRING, maxSize: 15 },
                      { type: oracledb.NUMBER },
                      { type: oracledb.NUMBER },
                      { type: oracledb.STRING, maxSize: 100 },
                      { type: oracledb.STRING, maxSize: 18 },
                    ],
                  };

                  //Inserta datos en la tabla
                  RepmesTables.connectionRepmes(credentials, connectionString)
                    .then((results) => {
                      results.getConnection().then((oracleDbConnection) => {
                        oracleDbConnection
                          .executeMany(sql, arrayValuesToInsert, executionOptions)
                          .then((results) => {
                            if (results.rowsAffected > 0) {
                              res.status(200).json(results.rows);
                            }
                          })
                          .catch((error) => {
                            res.status(422).json({
                              MENSAJE: error.message,
                              ERRORES: error,
                            });
                          });
                      });
                    })
                    .catch((error) => {
                      res.status(422).json({
                        MENSAJE: error.message,
                        ERRORES: error.array(),
                      });
                    });
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE: error.message,
                    ERRORES: error,
                  });
                });
            });
          })
          .catch((error) => {
            res.status(422).json({
              MENSAJE: error.message,
              ERRORES: error.array(),
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

///Envía una petición al servidor de EntireX para conocer si está activo o no.
///Hacer ping a la IP de ese servidor no es suficiente para saber si el servicio está funcionando.
exports.getEntireXStatus = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  try {
    const parser = new XMLParser();

    const url = process.env.SOAPAPIURL;
    const sampleHeaders = {
      'user-agent': 'sampleTest',
      'Content-Type': 'text/xml;charset=UTF-8',
      'soapAction': 'urn:isServiceActive',
    };

    const xml = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:adm="http://administration.wsstack.softwareag.com">
                   <soapenv:Header/>
                   <soapenv:Body>
                       <adm:isServiceActive>
                         <!--Optional:-->
                         <adm:serviceName>MES CMAP</adm:serviceName>
                       </adm:isServiceActive>
                   </soapenv:Body>
                 </soapenv:Envelope>`;

    // usage of module
    (async () => {
      const { response } = await soapRequest({ url: url, headers: sampleHeaders, xml: xml, timeout: 1000 });
      const { headers, body, statusCode } = response;
      let jobj = parser.parse(body);

      if(jobj['soapenv:Envelope']['soapenv:Body']['ns:isServiceActiveResponse']['ns:return'] === true && statusCode === 200){
        res.status(200).json({
         "El servidor respondió": "OK"
        });
      } else {
        res.status(503).json({
          "MENSAJE": `El servidor respondió con estado ${statusCode}`,
          "ERRORES": "El servidor no está activo. Espere problemas con algunos servicios"
        });
      }
    })();

  } catch (error) {
    res.status(400).json({
      MENSAJE: responseToSend,
      ERRORES: error.message,
    });
  }
};

///Peticion al metodo PSM999N1 el cual brinda informacion de una Shop Order
///De acuerdo a William Strange, con esto tambien se puede saber si Entire-X esta funcionando o no
exports.getShopOrderInfoFromEntireX = (req, res, next) => {
  let shopOrderNbr = "";
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  shopOrderNbr = req.params.shopOrderNbr;

  try {
    const parser = new XMLParser();
    const url = process.env.SOAPAPISOINFOURL;
    const sampleHeaders = {
      'user-agent': 'sampleTest',
      'Content-Type': 'text/xml;charset=UTF-8',
      'soapAction': 'urn:isServiceActive',
    };

    let xml = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:com-softwareag-entirex-rpc:SYSTEM-PSM999N1">
                   <soapenv:Header/>
                   <soapenv:Body>
                       <urn:PSM999N1>
                         <pPSM999N1>
                             <!--Optional:-->
                             <ShopOrderNbr>:v0</ShopOrderNbr>
                         </pPSM999N1>
                       </urn:PSM999N1>
                   </soapenv:Body>
                 </soapenv:Envelope>`;

    //Si en la peticion no se envia una Shop Order, se busca una al "azar" en el MP08 (asumiendo que tiene conexion)
    if( shopOrderNbr === "" || shopOrderNbr === null || shopOrderNbr === undefined){
      //Primero, se busca las credenciales de usuario para el MP08
      RepmesTables.credentialResults("MP08").then((results) => {
        credentials = results;
        //Luego, se busca la cadena de conexion para el MP08
        RepmesTables.connectionString("MP08").then((results) => {
          RepmesTables.connectionRepmes(credentials, results)
            .then((results) => {
              //Por ultimo, se ejecuta la consulta al MP08
              results.getConnection().then((oracleDbConnection) => {
                sql = `SELECT SHOP_ORDER_NBR, ROWNUM
                       FROM DSSLOAD.SM_ORDER_ID_PROD_DEF_UV02
                       WHERE MFG_PLANT = '08' AND ORDER_STATUS = '40' AND ROWNUM < 2`

                oracleDbConnection
                  .execute(sql)
                  .then((results) => {
                    shopOrderNbr = results.rows[0]["SHOP_ORDER_NBR"];

                    xml = xml.replace(":v0", shopOrderNbr);

                    soapRequest({ url: url, headers: sampleHeaders, xml: xml, timeout: 1000 }).then((response) => {
                      const { headers, body, statusCode } = response.response;
                      let jobj = parser.parse(body);

                      if (
                        ((jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                          "pPSM999N1"
                        ].ShopOrderNbr === null &&
                          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                            "pPSM999N1"
                          ].ShopOrderExists === null &&
                          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                            "pPSM999N1"
                          ].WorkCenterNbr === null &&
                          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                            "pPSM999N1"
                          ].AvxSpecNbr === null) ||
                          (jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                            "pPSM999N1"
                          ].ShopOrderNbr === shopOrderNbr &&
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].ShopOrderExists === "N" &&
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].WorkCenterNbr === null &&
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].AvxSpecNbr === null)) &&
                        statusCode === 200
                      ) {
                        res.status(503).json({
                          "El servidor respondió": "EntireX currently down.",
                        });
                      } else if (
                        ((jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                          "pPSM999N1"
                        ].ShopOrderNbr !== null &&
                          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                            "pPSM999N1"
                          ].ShopOrderExists !== null &&
                          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                            "pPSM999N1"
                          ].WorkCenterNbr !== null &&
                          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                            "pPSM999N1"
                          ].AvxSpecNbr !== null) ||
                          (jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                            "pPSM999N1"
                          ].ShopOrderNbr !== shopOrderNbr &&
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].ShopOrderExists !== "N" &&
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].WorkCenterNbr !== null &&
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].AvxSpecNbr !== null)) &&
                        statusCode === 200
                      ) {
                        res.status(200).json({
                          ShopOrderNbr:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].ShopOrderNbr,
                          ShopOrderExists:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].ShopOrderExists,
                          WorkCenterNbr:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].WorkCenterNbr,
                          AvxSpecNbr:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].AvxSpecNbr,
                          CatalogPartNbr:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].CatalogPartNbr,
                          ProductLine:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].ProductLine,
                          CurrentOperationDte:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].CurrentOperationDte,
                          CurrentOperationTme:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].CurrentOperationTme,
                          CurrentQty:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].CurrentQty,
                          OrderStatus:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].OrderStatus,
                          MfgPlant:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].MfgPlant,
                          Body: jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"][
                            "m:PSM999N1Response"
                          ]["pPSM999N1"].Body,
                          Style:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].Style,
                          CapValue:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].CapValue,
                          CapUOM:
                            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                              "pPSM999N1"
                            ].CapUOM,
                        });
                      } else {
                        res.status(503).json({
                          MENSAJE: `El servidor respondió con estado ${statusCode}`,
                          ERRORES:
                            "El servidor no está activo. Espere problemas con algunos servicios",
                        });
                      }

                    });
                  })
                  .catch((error) => {
                    res.status(422).json({
                      ERRCODE: error.code === undefined ? "GENERIC_ERROR" : error.code,
                      ERRMSG: error.message
                    });
                    return;
                  });
              });
            })
            .catch((error) => {
              res.status(422).json({
                ERRCODE: error["parent"].message.code,
                ERRMSG: error["parent"].message
              });
              return;
            });
        });
      }).catch((error) => {
        res.status(422).json({
          ERRCODE: error["parent"].message.code,
          ERRMSG: error["parent"].message
        });
        return;
      });
    } else {
      (async () => {
            xml = xml.replace(":v0", shopOrderNbr);

            const { response } = await soapRequest({ url: url, headers: sampleHeaders, xml: xml, timeout: 1000 });
            const { headers, body, statusCode } = response;
            let jobj = parser.parse(body);

            if (
              ((jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                "pPSM999N1"
              ].ShopOrderNbr === null &&
                jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                  "pPSM999N1"
                ].ShopOrderExists === null &&
                jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                  "pPSM999N1"
                ].WorkCenterNbr === null &&
                jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                  "pPSM999N1"
                ].AvxSpecNbr === null) ||
                (jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                  "pPSM999N1"
                ].ShopOrderNbr === shopOrderNbr &&
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].ShopOrderExists === "N" &&
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].WorkCenterNbr === null &&
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].AvxSpecNbr === null)) &&
              statusCode === 200
            ) {
              res.status(503).json({
                "El servidor respondió": "EntireX currently down.",
              });
            } else if (
              ((jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                "pPSM999N1"
              ].ShopOrderNbr !== null &&
                jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                  "pPSM999N1"
                ].ShopOrderExists !== null &&
                jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                  "pPSM999N1"
                ].WorkCenterNbr !== null &&
                jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                  "pPSM999N1"
                ].AvxSpecNbr !== null) ||
                (jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                  "pPSM999N1"
                ].ShopOrderNbr !== shopOrderNbr &&
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].ShopOrderExists !== "N" &&
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].WorkCenterNbr !== null &&
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].AvxSpecNbr !== null)) &&
              statusCode === 200
            ) {
              res.status(200).json({
                ShopOrderNbr:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].ShopOrderNbr,
                ShopOrderExists:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].ShopOrderExists,
                WorkCenterNbr:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].WorkCenterNbr,
                AvxSpecNbr:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].AvxSpecNbr,
                CatalogPartNbr:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].CatalogPartNbr,
                ProductLine:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].ProductLine,
                CurrentOperationDte:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].CurrentOperationDte,
                CurrentOperationTme:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].CurrentOperationTme,
                CurrentQty:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].CurrentQty,
                OrderStatus:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].OrderStatus,
                MfgPlant:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].MfgPlant,
                Body: jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"][
                  "m:PSM999N1Response"
                ]["pPSM999N1"].Body,
                Style:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].Style,
                CapValue:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].CapValue,
                CapUOM:
                  jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
                    "pPSM999N1"
                  ].CapUOM,
              });
            } else {
              res.status(503).json({
                MENSAJE: `El servidor respondió con estado ${statusCode}`,
                ERRORES:
                  "El servidor no está activo. Espere problemas con algunos servicios",
              });
            }
          })().catch((error) => {
            res.status(503).json({
              ERRCODE: error.code,
              ERRMSG: error.message
            });
            return;
          });
    }

    if(res.headerSent === true)
      return;

    // usage of module
    /*(async () => {
      const { response } = await soapRequest({ url: url, headers: sampleHeaders, xml: xml, timeout: 1000 });
      const { headers, body, statusCode } = response;
      let jobj = parser.parse(body);

      if (
        ((jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
          "pPSM999N1"
        ].ShopOrderNbr === null &&
          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
            "pPSM999N1"
          ].ShopOrderExists === null &&
          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
            "pPSM999N1"
          ].WorkCenterNbr === null &&
          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
            "pPSM999N1"
          ].AvxSpecNbr === null) ||
          (jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
            "pPSM999N1"
          ].ShopOrderNbr === shopOrderNbr &&
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].ShopOrderExists === "N" &&
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].WorkCenterNbr === null &&
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].AvxSpecNbr === null)) &&
        statusCode === 200
      ) {
        res.status(503).json({
          "El servidor respondió": "EntireX currently down.",
        });
      } else if (
        ((jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
          "pPSM999N1"
        ].ShopOrderNbr !== null &&
          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
            "pPSM999N1"
          ].ShopOrderExists !== null &&
          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
            "pPSM999N1"
          ].WorkCenterNbr !== null &&
          jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
            "pPSM999N1"
          ].AvxSpecNbr !== null) ||
          (jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
            "pPSM999N1"
          ].ShopOrderNbr !== shopOrderNbr &&
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].ShopOrderExists !== "N" &&
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].WorkCenterNbr !== null &&
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].AvxSpecNbr !== null)) &&
        statusCode === 200
      ) {
        res.status(200).json({
          ShopOrderNbr:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].ShopOrderNbr,
          ShopOrderExists:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].ShopOrderExists,
          WorkCenterNbr:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].WorkCenterNbr,
          AvxSpecNbr:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].AvxSpecNbr,
          CatalogPartNbr:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].CatalogPartNbr,
          ProductLine:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].ProductLine,
          CurrentOperationDte:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].CurrentOperationDte,
          CurrentOperationTme:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].CurrentOperationTme,
          CurrentQty:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].CurrentQty,
          OrderStatus:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].OrderStatus,
          MfgPlant:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].MfgPlant,
          Body: jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"][
            "m:PSM999N1Response"
          ]["pPSM999N1"].Body,
          Style:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].Style,
          CapValue:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].CapValue,
          CapUOM:
            jobj["SOAP-ENV:Envelope"]["SOAP-ENV:Body"]["m:PSM999N1Response"][
              "pPSM999N1"
            ].CapUOM,
        });
      } else {
        res.status(503).json({
          MENSAJE: `El servidor respondió con estado ${statusCode}`,
          ERRORES:
            "El servidor no está activo. Espere problemas con algunos servicios",
        });
      }
    })().catch((error) => {
      res.status(503).json({
        ERRCODE: error.code,
        ERRMSG: error.message
      });
      return;
    });*/

  } catch (error) {
    res.status(400).json({
      ERRCODE: error.code,
      ERRMSG: error.message
    });
    return;
  }
};

/**
 * Genera un JWT. Esto puede ser utilizado por diversas aplicaciones.
 * El cuerpo de la petición debe ser un JSON que contenga la siguiente información
 *    @UserID: es el identificador del usuario en el sistema (Puede ser un valor numérico, o alfanumérico)
 *    @UserName: es el nombre y apellido del usuario (Esto se pensó en caso se necesite identificar en la aplicación al usuario que ha iniciado sesión por ejemplo)
 *    @UserPlant: el nivel de acceso (Por ejemplo, el uso original de esto es para delimitar las plantas de Tantalio: Pressing, PQ, Assy o GLOBAL). Esto depende de cada aplicación
 *    @RequesterAppName: el nombre de la aplicación que solicita la creación del JWT. Esto depende de qué nombre le da cada desarrollador a su aplicación.
 * Solo puede enviarse JSON a la vez.
 * @returns Un token encriptado
 */
exports.generatesessionjwt = (req, res, next) => {
  try {
    const privateKey = new TextEncoder().encode(process.env.JWTSECRET);
    const customClaims = {
      'UserID': req.body[0].UserID,
      'UserName': req.body[0].UserName,
      'UserPlant': req.body[0].UserPlant,
      'UserGroups': req.body[0].UserGroups
    }

    new jwt.SignJWT(customClaims)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer(req.body.RequesterAppName)
    .setExpirationTime(process.env.JWTEXPIRYTIME.toString() + 's')
    .sign(privateKey).then((token) => {
      res.cookie("sessionId", token, {
        httpOnly: true,
        secure: true,
        maxAge: process.env.EXPIRYBASETIME * process.env.EXPIRYTIMEMULTIPLIER,
        sameSite: 'strict'
      });

      res.status(200).json({
        "MESSAGE": "OK"
      });
    }).catch((err) => {
      res.status(400).json({
        ERRORES: err.message,
      });
    });
  } catch (error) {
    console.log(error);
  }
};

/**
 * Elimina la cookie de sesión del cliente.
 */
exports.clearsessionjwt = (req, res, next) => {
  res.cookie("sessionId", "", {
    httpOnly: true,
    secure: true,
    maxAge: 0,
    sameSite: 'strict'
  });
  res.status(200).json({ MESSAGE: "OK" });
};

/**
 * Verifica la validez del JWT (Si no se ha alcanzado el tiempo expiración; si fue generado por esta API)
 * @returns Los valores necesarios para reautenticar a un usuario en una aplicación.
 */
exports.verifyjwt = (req, res, next) => {
  try {
    const token = req.cookies.sessionId;

    if (!token) {
      return res.status(401).json({ ERRORES: "No session cookie found." });
    }

    const privateKey = new TextEncoder().encode(process.env.JWTSECRET);

    jwt.jwtVerify(token, privateKey).then((results) => {
      res.status(200).json({
        "UserID": results.payload.UserID,
        "UserName": results.payload.UserName,
        "UserPlant": results.payload.UserPlant,
        "UserGroups": results.payload.UserGroups
      });
    }).catch((err) => {
      res.status(401).json({
        ERRORES: err.message,
      });
    });
  } catch (error) {
    res.status(400).json({
      ERRORES: error.message,
    });
  }
};

/************************************* PUT methods ****************************************/

//Actualiza localizadores
//Base afectada: MESSALPROD
exports.putUpdateLocators = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";
  user = "";
  let commitingUser = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  //Se forma la hora con el formato aceptado actualmente por Factory Works
  const dateActual = new Date();

  yearActual = dateActual.toLocaleDateString("es-SV", { year: "numeric" });
  monthActual = dateActual.toLocaleDateString("es-SV", {
    month: "2-digit",
  });
  dayActual = dateActual.toLocaleDateString("es-SV", { day: "2-digit" });

  hourActual = dateActual.toLocaleTimeString("es-SV", {
    hour: "2-digit",
    hour12: false,
  });
  minutesActual = dateActual.toLocaleTimeString("es-SV", {
    minute: "2-digit",
  });
  secondsActual = dateActual.toLocaleTimeString("es-SV", {
    second: "2-digit",
  });

  formattedDate =
    yearActual +
    monthActual +
    dayActual +
    " " +
    hourActual +
    minutesActual +
    secondsActual +
    "000";

  arrayValuesToModify.length = 0;
  locator = [];
  occupied = [];
  capacity = [];
  batch = [];
  bufferType = "";

  switch (Object.keys(req.body).length) {
    case 0:
      return res.status(422).json({
        MENSAJE:
          "No se puede insertar datos, un par LOCALIZADOR-BUFFER está incompleto. Verifique el cuerpo de la petición",
      });
    default:
      try {
        Object.keys(req.body).forEach((element) => {
          locator.push(req.body[element].LOCATOR);
          occupied.push(parseInt(req.body[element].OCCUPIED));
          capacity.push(parseInt(req.body[element].CAPACITY));

          if (
            req.body[element].BATCH === "null" ||
            req.body[element].BATCH === "NULL"
          ) {
            batch.push(null);
          } else {
            batch.push(req.body[element].BATCH);
          }
        });

        bufferType = req.body[0].BUFFER;
        break;
      } catch (error) {
        return res.status(400).json({
          ERRMSG:
            error,
        });
      }
  }

  //Usuario utilizado para la inserción de datos
  user =
    req.body[0].USER;

  //Se verifica que el usuario exista y que tenga permisos de escritura en la base (por el momento esto significa que el rol sea UNIVERSAl)
  //Sentencia a utilizar para la verificación
  sql =
    "SELECT USERNAME, NICKNAME FROM FW_PROD.FWUSERPROFILE WHERE USERNAME = :v1 AND USERGROUP = 'Universal'";

  //Ejecuta la consulta a la base de datos.
  try {
    RepmesTables.credentialResults("MESSAL_PROD_RW").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        connectionString = results;

        RepmesTables.connectionRepmes(credentials, connectionString)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, [user])
                .then((results) => {
                  if (results.rows.length === 0) {
                    const error = new Error(
                      "No se encontró ningún registro para el usuario ingresado. Verifique que fue escrito de forma correcta y pruebe de nuevo."
                    );

                    error.statusCode = 404;
                    throw error;
                  }

                  if (results.rows[0]["NICKNAME"] === null) {
                    commitingUser = user;
                  } else {
                    commitingUser = results.rows[0]["NICKNAME"];
                  }

                  //Formando la sentencia para número desconocido de valores
                  sql =
                    "UPDATE FW_PROD.FWCATNS_LOCATIONS " +
                    "SET CURRENT_LOT = :v1, OCCUPIED = :v2, CAPACITY = :v3, USERID = :v4, TIMEOFCHANGE = :v5 " +
                    "WHERE LOCATION = :v6 AND BUFFER = '" + bufferType + "'";

                  for (let index = 0; index < locator.length - 1; index++) {
                    //Valores a insertar en tabla
                    arrayValuesToModify[index] = [
                      batch[index], //Lote actual en ubicación
                      occupied[index], //Ocupado (sí, no)
                      capacity[index], //Disponibilidad (sí, no)
                      commitingUser, //Usuario que agregó las ubicaciones
                      formattedDate, //Fecha en la que se realizó la inserción
                      locator[index], //Ubicación física en bodega,
                    ];
                  }

                  const executionOptions = {
                    autoCommit: true,
                    batcheErrors: true,
                    bindDefs: [
                      { type: oracledb.STRING, maxSize: 15 },
                      { type: oracledb.NUMBER },
                      { type: oracledb.NUMBER },
                      { type: oracledb.STRING, maxSize: 100 },
                      { type: oracledb.STRING, maxSize: 18 },
                      { type: oracledb.STRING, maxSize: 18 },
                    ],
                  };

                  //Inserta datos en la tabla
                  RepmesTables.connectionRepmes(credentials, connectionString)
                    .then((results) => {
                      results.getConnection().then((oracleDbConnection) => {
                        oracleDbConnection
                          .executeMany(sql, arrayValuesToModify, executionOptions)
                          .then((results) => {
                            if (results.rowsAffected > 0) {
                              res.status(200).json(results.rows);
                            }
                          })
                          .catch((error) => {
                            res.status(422).json({
                              MENSAJE: error.message,
                              ERRORES: error,
                            });
                          });
                      });
                    })
                    .catch((error) => {
                      res.status(422).json({
                        MENSAJE: error.message,
                        ERRORES: error.array(),
                      });
                    });
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE: error.message,
                    ERRORES: error,
                  });
                });
            });
          })
          .catch((error) => {
            res.status(422).json({
              MENSAJE: error.message,
              ERRORES: error.array(),
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

/**
 * Actuliza la tabla fw_extended_custom_values.pressing_dimensions_parameters con los valores enviados en la petición.
 * El cuerpo de la petición debe tener los siguientes valores:
 * @PART_TYPE: El producto al que se le quiere actualizar los valores.
 * @LENGTH: La longitud nominal para el producto.
 * @WIDTH: El ancho nominal para el producto.
 * @THICKNESS: El grosor nominal para el producto.
 * @LEN_MIN: La longitud mínima para el producto (tomando en cuenta la tolerancia).
 * @WIDTH_MIN: El ancho mínimo para el producto (tomando en cuenta la tolerancia).
 * @THICK_MIN: El grosor mínimo para el producto (tomando en cuenta la tolerancia).
 * @LEN_MAX: La longitud máxima para el producto (tomando en cuenta la tolerancia).
 * @WIDTH_MAX: El ancho máximo para el producto (tomando en cuenta la tolerancia).
 * @THICK_MAX: El grosor máximo para el producto (tomando en cuenta la tolerancia).
 * @TOL_LOW_LEN: Que porcentaje hacia bajo puede variar la longitud.
 * @TOL_LOW_WIDTH: Que porcentaje hacia bajo puede variar el ancho.
 * @TOL_LOW_THICK: Que porcentaje hacia bajo puede variar el grosor.
 * @TOL_HIGH_LEN: Que porcentaje hacia arriba puede variar la longitud.
 * @TOL_HIGH_WIDTH: Que porcentaje hacia arriba puede variar el ancho.
 * @TOL_HIGH_THICK: Que porcentaje hacia arriba puede variar el grosor.
 * @MODIFIEDBY: El nombre del usuario que ha iniciado sesión en la aplicación que está intentando actualizar esta tabla.
 * Los valore se van a redondear (hacia arriba) a 4 decimales.
 * Pueden enviarse 1 o más JSON a la vez.
 */
exports.updatePressingProductTols = (req, res, next) => {
  const errors = validationResult(req);
  let valuesToUpdateArray = Array();
  let partTypesToUpdate = Array();

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  //Se creean los objetos requeridos para usar en la función propia de actualización
  req.body.forEach( element => {
    element.forEach(value => {
      valuesToUpdateArray.push({
        "DESIGN_ANODE_LENGTH": value.DESIGN_ANODE_LENGTH,
        "DESIGN_ANODE_WIDTH": value.DESIGN_ANODE_WIDTH,
        "DESIGN_ANODE_THICKNESS": value.DESIGN_ANODE_THICKNESS,
        "MIN_ANODE_LENGTH": value.MIN_ANODE_LENGTH,
        "MIN_ANODE_WIDTH": value.MIN_ANODE_WIDTH,
        "MIN_ANODE_THICKNESS": value.MIN_ANODE_THICKNESS,
        "MAX_ANODE_LENGTH": value.MAX_ANODE_LENGTH,
        "MAX_ANODE_WIDTH": value.MAX_ANODE_WIDTH,
        "MAX_ANODE_THICKNESS": value.MAX_ANODE_THICKNESS,
        "LOW_LENGTH_TOL": value.LOW_LENGTH_TOL,
        "LOW_WIDTH_TOL": value.LOW_WIDTH_TOL,
        "LOW_THICK_TOL": value.LOW_THICK_TOL,
        "HIGH_LENGTH_TOL": value.HIGH_LENGTH_TOL,
        "HIGH_WIDTH_TOL": value.HIGH_WIDTH_TOL,
        "HIGH_THICK_TOL": value.HIGH_THICK_TOL,
        "MODIFIEDBY": value.MODIFIEDBY
      });

      partTypesToUpdate.push({
        "PA_PART_TYPE": value.PA_PART_TYPE
      });
    });
  });

  //Ejecutando consulta a base de datos.
  try {
    RepmesTables.updateValuesOnDB(
      "pressTols",
      valuesToUpdateArray,
      partTypesToUpdate
    )
      .then((results) => {
        if (results) {
          res.status(200).json("Table updated correctly");
        } else {
          throw new Error(results);
        }
      })
      .catch((error) => {
        res.status(422).json({
          MENSAJE:
            "Error while inserting values to table fw_extended_custom_values.pressing_dimensions_parameters",
          ERRORES: error.message,
        });
      });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

/**
 * Verifica si un repositorio ha sido actualizado o no.
 *
 * El cuerpo de la peticion deberia de tener:
 * @repoOwner: Nombre del propietario del repositorio,
 * @repoName: Nombre del repositorio
 *
 * @returns Un mensaje diciendo si el repositorio ha sido actualizado o no.
 */
exports.verifyIsRepoHasBeenModified = (req, res, next) => {
  let valuesToUpdateArray = Array();
  let whereClauseValues = Array();

  // Se verifica que ambas variable (Nombre de repositorio y propietario, hayan sido enviadas en la petición)
  if (
    (req.params.repoOwner === undefined && req.params.repoName === undefined) ||
    (req.params.repoOwner === null && req.params.repoName === null) ||
    (req.params.repoOwner === "" && req.params.repoName === "")
  )
    res
      .status(400)
      .json({
        ERRORES:
          "There's a problem with the Repo name and/or the owner; either none or one of them have not been sent.",
      });

  const repoOwner = req.params.repoOwner;
  const repoName = req.params.repoName;
  // const subject = `There's a new version for ${repoName}`;
  const subject = ` THIS IS A TEST.`;
  // const body = `A new version for the app: ${repoName} has been deployed.

  //               Please, inform users that an update will be necesary so they allocate time to do so and avoid downtime as much as possible.`;

    const body = `THIS IS A TEST. THIS IS A TEST. THIS IS A TEST. THIS IS A TEST. THIS IS A TEST. THIS IS A TEST. THIS IS A TEST.`;
  const command =
    `curl -L \ -H "Accept: application/vnd.github+json" \ -H "Authorization: Bearer ${process.env.GITHUBTOKEN}" \ ` +
    `-H "X-GitHub-Api-Version: 2022-11-28" \ https://api.github.com/repos/${repoOwner}/${repoName}`;

  try {
    child = exec(command, (error, stdout, stderr) => {
      if (error !== null) {
        res.status(403).json({
          ERRORES: error,
        });
      }

      //Se convierte en objeto el string que se obtiene de la standard output del comando
      const commandResponse = JSON.parse(stdout);

      //Se busca la hora de la última vez que se hizo push al repositorio
      RepmesTables.getAppLastUpdate(commandResponse.name)
        .then((results) => {
          if (results !== undefined || results.length > 0) {
            const lastUpdated = new Date(results[0].LASTUPDATED).toISOString();
            const currentUpdate = new Date(
              commandResponse.pushed_at
            ).toISOString();

            // Se verifica que la fecha de la última vez que se actualizó sea mayor que la fecha del último push que tiene el repositorio
            //Si la última fecha es mayor, se debe enviar unn correo.
            if (lastUpdated < currentUpdate) {
              //Primero, se actualiza la hora en la que se actualizó el repositorio en la base de datos (Para evitar que se esté haciendo de forma manual)
              valuesToUpdateArray.push({
                "LASTUPDATED": currentUpdate.replace('T', ' ').replace('Z', ''),
              });

              whereClauseValues.push({
                "APPNAME": repoName,
              });

              RepmesTables.updateValuesOnDB(
                "appUpdateLog",
                valuesToUpdateArray,
                whereClauseValues
              )
                .then(() => {
                  //Ahora sí, se envía el correo
                  // Se crea el transporter para el servidor SMTP
                  //Se ocupa una utilidad creada por IT El Salvador, que consiste en insertar el mensaje en una base de datos.
                  valuesToUpdateArray = [];

                  valuesToUpdateArray.push({
                    "mailSubject": subject,
                    "mailMessage": body
                  });

                  RepmesTables.updateValuesOnDB(
                    "notificationsDB",
                    valuesToUpdateArray,
                    {}
                  )
                  .then(() => {
                    res.status(200).json({
                      MESSAGE: "Mail was queued to be sent.",
                    });
                  })
                  .catch((error) => {
                    res.status(400).json({
                      ERRORES: error.message,
                    })
                  });
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE:
                      "Error while inserting values to table fw_extended_custom_values.apps_update_log",
                    ERRORES: error.message,
                  });
                });
            } else {
              res
                .status(200)
                .json({ MESSAGE: "App version is still the most up-to-date" });
            }
          } else {
            throw new Error(results);
          }
        })
        .catch((error) => {
          res.status(422).json({
            MENSAJE:
              "Error while reading table fw_extended_custom_values.apps_update_log",
            ERRORES: `${error.message}. Check is the repo name is added to table fw_extended_custom_values.apps_update_log; if it is, submit a ticket @ITHelp so the API maintainer checks what's wrong.`,
          });
        });
    });
  } catch (error) {
    res.status(400).json({
      ERRORES: error,
    });
  }
};


/**
 *
 * Envía un correo usando un servidor SMTP para notificar diversas acciones.
 * Este método inicialmente se creo para enviar notificaciones cuando los repositorios de los proyectos escritos en VB6 de Cerámica se habían actualizados.
 *
 * El cuerpo de la peticion deberia de tener:
 * @smtpUser: Es quien envía el correo.
 * @toUser: Es a quien se le quiere enviar el correo (Pueden ser varias personas, en ese caso los correos deben estar separados por coma: user1@domain.com, user2@domain.com, ... userN@domain.com).
 *
 */
exports.sendemail = (req, res, next) => {
  try {
    const smtpUser = req.body.SenderMail;
    const toUser = req.body.RecipientMail;
    const repoName = req.body.RepoName === undefined ? null : req.body.RepoName;
    const smtpHost = process.env.SMTPHOST;
    const smtpPort = process.env.SMTPPORT;

    // Se verifica que si no se ha enviado el asunto (Subject) y el cuerpo (Body) del correo, entonces el nombre del repositorio se tuvo que haber enviado porque, por defecto, se entiende que este endpoint se va a usar para notificaciones de actualizaciones en los repositorios.
    // Si ninguno de los tres valores se envía, entonces retornar con error y no hacer nada más
    if(req.body.RepoName === undefined && req.body.MailSubject === undefined && req.body.MailBody === undefined)
      res.status(400).json({ ERRORES: "Neither the subject nor the body of the email has been sent. You have to send both values to send a custom message or a repo name to send a default message"});


    const subject = req.body.MailSubject === undefined ? `**THIS IS A TEST** There's a version for ${repoName}` : req.body.MailSubject;
    const body =
      req.body.MailBody === undefined
        ? `**THIS IS A TEST**\n\n\n\n A new version for the app: ${repoName} has been deployed. Please, inform users that an update will be necesary so they allocate time to do so and avoid downtime as much as possible.\n\n\n\n This message was a test, please, dismissed this email.`
        : req.body.MailBody;

    // Se crea el transporter para el servidor SMTP
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: false,
      ignoreTLS: true,
    });

    transporter
      .verify()
      .then(() => {
        transporter.sendMail({
          from: smtpUser,
          to: toUser,
          subject: subject,
          text: body,
        });
      })
      .then(() => {
        res.status(200).json({
          MESSAGE: "Mail Send Sucessfully.",
        });
      })
      .catch((error) =>
        res.status(400).json({
          ERRORES: error,
        })
      )
      .catch((error) =>
        res.status(400).json({
          ERRORES: error,
        })
      );
  } catch (error) {
    res.status(400).json({
      ERRORES: error,
    });
  }
};

/**
 *
 * Método que busca todos los números de parte que están existen en la tabla fw_extended_custom_values.pressing_dimensions_parameters
 * Está consulta se usa principalmente en el sitio https://fwrulesapi.avxels.com/eng-activities/main-page/
 *
 * Extraído de MYSQL
 * @returns Un objeto con todos los números de parte de PA disponibles actualmente
 */
exports.getPaProductForTols = (req, res, next) => {
  const productsArray = Array();

  //Ejecutando consulta a base de datos.
  try {
    RepmesTables.getPressingProductOnTolDimensionsTable()
      .then((results) => {
        if (results !== undefined || results.length > 0 ) {
          res.status(200).json(results);
        } else {
          throw new Error(results);
        }
      })
      .catch((error) => {
        res.status(422).json({
          MENSAJE:
            "Error while reading table fw_extended_custom_values.pressing_dimensions_parameters",
          ERRORES: error.message,
        });
      });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

/**
 *
 * Método que busca los límites inferior y superior, valores mínimos y máximos actuales para los productos PA. Está información se busca en la tabla fw_extended_custom_values.pressing_dimensions_parameters.
 * Esta consulta se usa principalmente en el sitio https://fwrulesapi.avxels.com/eng-activities/main-page/
 *
 * Extraído de MYSQL
 */
exports.getPaProductDimensions = (req, res, next) => {
  //Ejecutando consulta a base de datos.
  try {
    RepmesTables.getPressingProductDimensions(req.params.paProduct)
      .then((results) => {
        if (results !== undefined || results.length > 0 ) {
          res.status(200).json(results);
        } else {
          throw new Error(results);
        }
      })
      .catch((error) => {
        res.status(422).json({
          MENSAJE:
            "Error while reading table fw_extended_custom_values.pressing_dimensions_parameters",
          ERRORES: error.message,
        });
      });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

/**
 *
 * Método que busca los pasos activos en las plantas. Se puede enviar una planta a la vez (Como S_PSO_ o S_ASO_) o nada, en caso de no enviar nada en la petición va retornar todos los pasos que existen en MES para las 4 plantas (Pressing, Proceso Químico, Ensamble y Conformal).
 * Esta consulta se usa principalmente en el sitio https://fwrulesapi.avxels.com/eng-activities/main-page/ (La versión de React)
 *
 * Extraído de MESSALPROD
 */
exports.getActiveStepsInPlant = (req, res, next) => {
  let responseToSend = {
    MENSAJE:
      "Hubo un problema al buscar los pasos activos.",
  };

  // if(req.query.plantNickName !== undefined && req.query.plantNickName !== null && req.query.plantNickName !== "") {
  //   return res.status(422).json({
  //     MENSAJE: "Se envío un nombre de planta incorrecto.",
  //   });
  // }
  
  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;
      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            if (
              req.query.plantNickName === undefined ||
              req.query.plantNickName === null ||
              req.query.plantNickName === ""
            ) {
              //Formando la sentencia para número desconocido de valores
              sql = `SELECT C.STEPNAME
                     FROM FW_PROD.FWSTEP A
                     INNER JOIN FW_PROD.FWSTEP_N2M B ON B.FROMID = A.SYSID
                     INNER JOIN FW_PROD.FWSTEPVERSION C ON C.SYSID = B.TOID
                     WHERE C.REVSTATE = 'Active'`;

              results.getConnection().then((oracleDbConnection) => {
                oracleDbConnection
                  .execute(sql)
                  .then((results) => {
                    res.status(200).json(results.rows);
                  })
                  .catch((error) => {
                    res.status(422).json({
                      MENSAJE: error.message,
                      ERRORES: error,
                    });
                  });
              });
            } else if (
              req.query.plantNickName === "S_PSO_" ||
              req.query.plantNickName === "S_PRO_" ||
              req.query.plantNickName === "S_ASO_" ||
              req.query.plantNickName === "S_ACO_"
            ) {
              const plantNickName = req.query.plantNickName;

              //Formando la sentencia para número desconocido de valores
              sql = `SELECT C.STEPNAME
                     FROM FW_PROD.FWSTEP A
                     INNER JOIN FW_PROD.FWSTEP_N2M B ON B.FROMID = A.SYSID
                     INNER JOIN FW_PROD.FWSTEPVERSION C ON C.SYSID = B.TOID
                     WHERE SUBSTR(C.STEPNAME, 1, 6) = :v0 AND C.REVSTATE = 'Active'`;

              results.getConnection().then((oracleDbConnection) => {
                oracleDbConnection
                  .execute(sql, [plantNickName])
                  .then((results) => {
                    res.status(200).json(results.rows);
                  })
                  .catch((error) => {
                    res.status(422).json({
                      MENSAJE: error.message,
                      ERRORES: error,
                    });
                  });
              });
            } else if (
              req.query.plantNickName.includes(",")
            ) {
              //Formando la sentencia para número desconocido de valores
              sql = `SELECT C.STEPNAME
                     FROM FW_PROD.FWSTEP A
                     INNER JOIN FW_PROD.FWSTEP_N2M B ON B.FROMID = A.SYSID
                     INNER JOIN FW_PROD.FWSTEPVERSION C ON C.SYSID = B.TOID
                     WHERE SUBSTR(C.STEPNAME, 1, 6) IN (`;

              const plantNickName = req.query.plantNickName.split(",");

              for (let index = 0; index < plantNickName.length; index++) {
                if (index == 0) {
                  sql += ":v" + index.toString();
                } else {
                  sql += ", :v" + index.toString();
                }
              }

              sql += ") AND C.REVSTATE = 'Active'";

              results.getConnection().then((oracleDbConnection) => {
                oracleDbConnection
                  .execute(sql, plantNickName)
                  .then((results) => {
                    res.status(200).json(results.rows);
                  })
                  .catch((error) => {
                    res.status(422).json({
                      MENSAJE: error.message,
                      ERRORES: error,
                    });
                  });
              });
            }
          })
          .catch((error) => {
            res.status(400).json({
              MENSAJE: responseToSend,
              ERRORES: error.message,
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: responseToSend,
      ERRORES: error.message,
    });
  }
};

/*Retorna todos los handles por los que debe pasar un lote dentro de un Process Plan determinado.
 * 
 * Extraído de MESSALPROD
 */
exports.getHandlesForProcessPlan = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  //Formando la sentencia para número desconocido de valores
  sql = `SELECT F.STEPSEQ AS STEP_HANDLE
         FROM FW_PROD.FWPROCESSPLAN A
         INNER JOIN FW_PROD.FWPROCESSPLAN_N2M B ON B.FROMID = A.SYSID
         INNER JOIN FW_PROD.FWPROCESSPLANVERSION C ON C.SYSID = B.TOID
         INNER JOIN FW_PROD.FWFLATPLAN D ON D.PLANNAME = C.PROCESSPLANNAME AND D.PLANVERSION = C.REVISION
         INNER JOIN FW_PROD.FWFLATPLAN_N2M E ON E.FROMID = D.SYSID
         INNER JOIN FW_PROD.FWFLATNODE F ON F.SYSID = E.TOID
         WHERE C.REVSTATE = 'Active' AND D.REVSTATE = 'Frozen' AND C.PROCESSPLANNAME = :v0
         ORDER BY E."SEQUENCE" ASC`;

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, [req.query.processPlan])
                .then((results) => {
                  res.status(200).json(results.rows);
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE: error.message,
                    ERRORES: error,
                  });
                });
            });
          })
          .catch((error) => {
            res.status(422).json({
              MENSAJE: error.message,
              ERRORES: error.array(),
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};

/*Retorna todos los handles disponibles para Process Plan activos en la planta de Tantalio (Sin incluir Conformal).
 * 
 * Extraído de MESSALPROD
 */
exports.getHandlesForProcessPlan = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  //Formando la sentencia para número desconocido de valores
  sql = `SELECT F.STEPSEQ AS STEP_HANDLE
         FROM FW_PROD.FWPROCESSPLAN A
         INNER JOIN FW_PROD.FWPROCESSPLAN_N2M B ON B.FROMID = A.SYSID
         INNER JOIN FW_PROD.FWPROCESSPLANVERSION C ON C.SYSID = B.TOID
         INNER JOIN FW_PROD.FWFLATPLAN D ON D.PLANNAME = C.PROCESSPLANNAME AND D.PLANVERSION = C.REVISION
         INNER JOIN FW_PROD.FWFLATPLAN_N2M E ON E.FROMID = D.SYSID
         INNER JOIN FW_PROD.FWFLATNODE F ON F.SYSID = E.TOID
         WHERE C.REVSTATE = 'Active' AND D.REVSTATE = 'Frozen'
         ORDER BY E."SEQUENCE" ASC`;

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, [req.query.processPlan])
                .then((results) => {
                  res.status(200).json(results.rows);
                })
                .catch((error) => {
                  res.status(422).json({
                    MENSAJE: error.message,
                    ERRORES: error,
                  });
                });
            });
          })
          .catch((error) => {
            res.status(422).json({
              MENSAJE: error.message,
              ERRORES: error.array(),
            });
          });
      });
    });
  } catch (error) {
    res.status(400).json({
      MENSAJE: error.message,
      ERRORES: error.array(),
    });
  }
};