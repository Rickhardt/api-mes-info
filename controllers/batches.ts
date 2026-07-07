//third-party packages
import validationResult from "express-validator";

//Custom References
import RepmesTables from "../util/database";

//Variables
let batch: string = "";
let contador: number = 0;
let sql: string = "";
let credentials: string = "";

///Información acerca del estado, último paso y última ubicación de un lote hasta el último TrackOut
///Extraído de REPMES
export const getBatchInfo = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  let responseToSend = {
    MENSAJE: "Información del estado del lote hasta el último TrackOut.",
  };

  batch = [];

  if (Object.keys(req.body).length > 1000) {
    return res.status(422).json({
      MENSAJE:
        "Las consultas en ORACLE solo aceptan 1000 valores dentro de una condición IN.",
    });
  }

  switch (Object.keys(req.body).length) {
    case 0:
      return res.status(422).json({
        MENSAJE:
          "Para obtener resultados debe enviar al menos 1 BATCH en el cuerpo de la petición.",
      });
      break;
    default:
      Object.keys(req.body).forEach((index) => {
        batch.push(req.body[index.toString()]["BATCH"]);
      });
      break;
  }

  //Formando la sentencia para número desconocido de valores
  sql = `SELECT *
         FROM MANUFACT_HIST.FACT_BATCH
         WHERE BATCH IN (`;

  for (let index = 0; index < batch.length; index++) {
    if (index == 0) {
      sql += ":v" + index.toString();
    } else {
      sql += ", :v" + index.toString();
    }
  }

  sql += ")";

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("REPSALPROD_RM").then((results) => {
      credentials = results;

      RepmesTables.connectionString("REPSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, batch)
                .then((results) => {
                  //results.rows.push(responseToSend);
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

///Información de los atributos de un lote hasta el último TrackOut
///Extraído de REPMES
export const getBatchAttrib = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  let responseToSend = {
    MENSAJE: "Información de los atributos del lote hasta el último TrackOut.",
  };

  batch = [];

  if (Object.keys(req.body).length > 1000) {
    return res.status(422).json({
      MENSAJE:
        "Las consultas en ORACLE solo aceptan 1000 valores dentro de una condición IN.",
    });
  }

  switch (Object.keys(req.body).length) {
    case 0:
      return res.status(422).json({
        MENSAJE:
          "Para obtener resultados debe enviar al menos 1 BATCH en el cuerpo de la petición.",
      });
      break;
    default:
      Object.keys(req.body).forEach((index) => {
        batch.push(req.body[index.toString()]["BATCH"]);
      });
      break;
  }

  //Formando la sentencia para número desconocido de valores
  sql = `SELECT RECORDED_DATE, BATCHNO, ATTRIBUTE, ATTRIBUTE_VALUE,
                OCCURSINSTEP, LOCATION, HANDLE
         FROM MANUFACT_HIST.FACT_LOT_ATTRIBUTES
         WHERE BATCHNO IN (`;

  for (let index = 0; index < batch.length; index++) {
    if (index == 0) {
      sql += ":v" + index.toString();
    } else {
      sql += ", :v" + index.toString();
    }
  }

  sql += ")";

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("REPSALPROD_RM").then((results) => {
      credentials = results;

      RepmesTables.connectionString("REPSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, batch)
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

///Información de los pasos de un lote hasta el último TrackOut
///Extraído de REPMES
exports.getBatchStep = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  let responseToSend = {
    MENSAJE: "Información de los pasos del lote hasta el último TrackOut.",
  };

  batch = [];

  if (Object.keys(req.body).length > 1000) {
    return res.status(422).json({
      MENSAJE:
        "Las consultas en ORACLE solo aceptan 1000 valores dentro de una condición IN.",
    });
  }

  switch (Object.keys(req.body).length) {
    case 0:
      return res.status(422).json({
        MENSAJE:
          "Para obtener resultados debe enviar al menos 1 BATCH en el cuerpo de la petición.",
      });
      break;
    default:
      Object.keys(req.body).forEach((index) => {
        batch.push(req.body[index.toString()]["BATCH"]);
      });
      break;
  }

  //Formando la sentencia para número desconocido de valores
  sql = `SELECT A.BATCH, B.PART_TYPE, B.OLD_PART_TYPE, A.MES_STEP_NAME, A.HANDLE,
                A.STEP_DATETIME, A.FISCAL_DATE, A.SHIFT, A.EQP, A.ENTERED_BY,
                A.QTY_PCS, A.SCRAPPED_PCS, A.HANDLING_TIME
         FROM MANUFACT_HIST.FACT_STEP_V A
         INNER JOIN MANUFACT_HIST.FACT_BATCH B ON B.BATCH = A.BATCH
         WHERE A.BATCH IN (`;

  for (let index = 0; index < batch.length; index++) {
    if (index == 0) {
      sql += ":v" + index.toString();
    } else {
      sql += ", :v" + index.toString();
    }
  }

  sql += ")";

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("REPSALPROD_RM").then((results) => {
      credentials = results;

      RepmesTables.connectionString("REPSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, batch)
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

///Información de los defectos de un lote hasta el último TrackOut
///Extraído de REPMES
exports.getBatchDefects = (req, res, next) => {
  const errors = validationResult(req);
  let totalProcessedUnits;
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  let responseToSend = {
    MENSAJE:
      "Información de los defectos y rechazos de un lote hasta el último TrackOut.",
  };

  batch = [];

  if (Object.keys(req.body).length > 1000) {
    return res.status(422).json({
      MENSAJE:
        "Las consultas en ORACLE solo aceptan 1000 valores dentro de una condición IN.",
    });
  }

  switch (Object.keys(req.body).length) {
    case 0:
      return res.status(422).json({
        MENSAJE:
          "Para obtener resultados debe enviar al menos 1 BATCH en el cuerpo de la petición.",
      });
      break;
    default:
      Object.keys(req.body).forEach((index) => {
        batch.push(req.body[index.toString()]["BATCH"]);
      });
      break;
  }

  //Formando la sentencia para número desconocido de valores
  sql = `SELECT NVL(QTY_PCS, 0) AS QTY_PCS
         FROM MANUFACT_HIST.FACT_STEP
         WHERE MES_STEP_NAME = 'S_ASO_SamXRay' AND BATCH IN (`;

  for (let index = 0; index < batch.length; index++) {
    if (index == 0) {
      sql += ":v" + index.toString();
    } else {
      sql += ", :v" + index.toString();
    }
  }

  sql += ")";

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("REPSALPROD_RM").then((results) => {
      credentials = results;

      RepmesTables.connectionString("REPSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection.execute(sql, batch).then((results) => {
                //totalProcessedUnits = parseInt(results.rows[0]["QTY_PCS"]);
                totalProcessedUnits = [];
                sql = "";
                let sqlCaseStatement = "";

                for (
                  let index = 0;
                  index < Object.keys(results.rows).length;
                  index++
                ) {
                  totalProcessedUnits.push(results.rows[index]["QTY_PCS"]);
                }

                sql = `SELECT BATCH, PART_TYPE, (GOOD_UNITS + SUM(SCRAP)) AS PROCESSED_UNITS, GOOD_UNITS AS GOOD_UNITS,
                              NVL(SUM(SCRAP), 0) AS SCRAP_PER_AREA, NVL(TESTED_QTY, 0) AS TESTED_QTY,
                              CASE `;

                for (let index = 0; index < batch.length; index++) {
                  sqlCaseStatement +=
                    "WHEN MES_STEP_NAME = 'S_ASO_CompleteScan' AND BATCH = " +
                    ":v" +
                    index.toString() +
                    " THEN (" +
                    (totalProcessedUnits[index] == null
                      ? 0
                      : totalProcessedUnits[index]) +
                    " - GOOD_UNITS) ";
                }

                sql += sqlCaseStatement;
                sql +=
                  "		                      ELSE 0 " +
                  "END AS REMANENTE, " +
                  "MES_STEP_NAME, STEP_DATETIME, OPERATOR, NVL(SHIFT, 0) AS SHIFT " +
                  "FROM ( " +
                  "SELECT A.BATCH, A.PART_TYPE, A.QTY_PCS AS GOOD_UNITS, " +
                  "       NVL(B.SCRAP, 0) SCRAP, B.TESTED_QTY, A.MES_STEP_NAME, B.REASON, B.D_TYPE, A.STEP_DATETIME, " +
                  "       TO_NUMBER(SUBSTR(B.OPERATOR, 1, 5)) AS OPERATOR, B.SHIFT SHIFT " +
                  "FROM " +
                  "(SELECT C.BATCH, A.PART_TYPE, C.QTY_PCS, C.MES_STEP_NAME, C.STEP_DATETIME " +
                  " FROM MANUFACT_HIST.FACT_STEP C " +
                  " INNER JOIN MANUFACT_HIST.FACT_BATCH A ON C.BATCH = A.BATCH " +
                  " WHERE A.BATCH IN (";

                for (let index = 0; index < batch.length; index++) {
                  if (index == 0) {
                    sql += ":v" + index.toString();
                  } else {
                    sql += ", :v" + index.toString();
                  }
                }

                sql +=
                  ")) A " +
                  "LEFT JOIN (SELECT A.BATCHNO, A.PARTTYPE, A.QTY SCRAP, A.TESTED_QTY, A.OCCURSINSTEP, A.REASON, A.D_TYPE, " +
                  "                  A.RECORDED_DATE, A.OPERATOR, A.SHIFT " +
                  "           FROM MANUFACT_HIST.FACT_SCRAPS_DEFECTS A) B ON B.BATCHNO = A.BATCH AND B.OCCURSINSTEP = A.MES_STEP_NAME) " +
                  "GROUP BY BATCH, PART_TYPE, GOOD_UNITS, TESTED_QTY, MES_STEP_NAME, OPERATOR, SHIFT, STEP_DATETIME " +
                  "ORDER BY STEP_DATETIME, BATCH";

                oracleDbConnection
                  .execute(sql, batch)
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

/*Posición actual de un lote. Esto es tal cual aparece en el cliente
 *Retorna:
 *        - Número de lote
 *        - Producto (o "nuevo" número de parte)
 *        - Estado del lote en MES
 *        - PlanName
 *         - Cantidad de unidades al ingresar al paso
 *         - Lote originador
 *         - Producto del lote originador
 *         - Paso actual
 *         - Handle
 *         - Máquina en la que se ha cargado (si se ha cargado a una, en otro caso muestra NULL)
 *         - Esto de la regla actual
 *         - Nombre de la regla que se está ejecutando o que se va a ejecutar (ya sea por intervención de usuario o no)
 *         - Cuando ingreso al paso
 *Extraído de MES*/
exports.getBatchActualPosition = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  let responseToSend = {
    MENSAJE:
      "Información actual del lote. Esto es tal cual se ve en el cliente de Factory Works.",
  };

  batch = [];

  if (Object.keys(req.body).length > 1000) {
    return res.status(422).json({
      MENSAJE:
        "Las consultas en ORACLE solo aceptan 1000 valores dentro de una condición IN.",
    });
  }

  switch (Object.keys(req.body).length) {
    case 0:
      return res.status(422).json({
        MENSAJE: "No se puede buscar información sin un lote.",
      });
      break;
    default:
      Object.keys(req.body).forEach((index) => {
        batch.push(req.body[index]["BATCH"]);
      });
      break;
  }

  //Formando la sentencia para número desconocido de valores
  sql = `WITH PART_NBR_OLD AS
         (SELECT A.NAME AS PRODUCTNAME, F.MAGNITUDE
               FROM FW_PROD.FWPRODUCT A
               INNER JOIN FW_PROD.FWPRODUCT_N2M B ON B.FROMID = A.SYSID
               INNER JOIN FW_PROD.FWPRODUCTVERSION C ON C.SYSID = B.TOID
               INNER JOIN FW_PROD.FWPRODUCTVERSION_N2M D ON D.FROMID = C.SYSID
               INNER JOIN FW_PROD.FWPRPATTRIBUTEINSTANCE F ON F.SYSID = D.TOID
               INNER JOIN FW_PROD.FWPRPATTRIBUTE G ON G.SYSID = F.ATTRCLASS
               WHERE C.REVSTATE = 'Active' AND D.KEYDATA = 'Product_CrossRef_ID')
         SELECT A.APPID, C.PROCESSINGSTATE, A.PRODUCTNAME, G.MAGNITUDE AS OLD_PART_TYPE, A.PLANNAME, A.COMPONENTQTY,
              A.VENDORLOTID, A.VENDORID, C.STEPNAME, C.HANDLE, C.LOCATION, F.RULENAME, C.TIMEHERESINCE
         FROM FW_PROD.FWLOT A
         INNER JOIN FW_PROD.FWLOT_N2M B ON B.FROMID = A.SYSID
         INNER JOIN FW_PROD.FWWIPSTEP C ON C.SYSID = B.TOID
         INNER JOIN FW_PROD.FWWIPSTEP_N2M E ON E.FROMID = C.SYSID AND C.CURRENTRULEINDEX = E.SEQUENCE
         INNER JOIN FW_PROD.FWWIPSTEPRULE F ON F.SYSID = E.TOID
         INNER JOIN PART_NBR_OLD G ON G.PRODUCTNAME = A.PRODUCTNAME
         WHERE A.APPID IN (`;

  for (let index = 0; index < batch.length; index++) {
    if (index == 0) {
      sql += ":v" + index.toString();
    } else {
      sql += ", :v" + index.toString();
    }
  }

  sql += ")";

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, batch)
                .then((results) => {
                  //results.rows.push(responseToSend);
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

/*Posición actual de un lote. Esto es tal cual aparece en el cliente
 *Retorna:
 *        - Número de lote
 *        - Producto (o "nuevo" número de parte)
 *        - Estado del lote en MES
 *        - PlanName
 *        - Cantidad de unidades al ingresar al paso
 *        - Lote originador
 *        - Producto del lote originador
 *        - Paso actual
 *        - Handle
 *        - Máquina en la que se ha cargado (si se ha cargado a una, en otro caso muestra NULL)
 *        - Esto de la regla actual
 *        - Nombre de la regla que se está ejecutando o que se va a ejecutar (ya sea por intervención de usuario o no)
 *        - Cuando ingreso al paso
 *Extraído de MES*/
exports.getBatchActualPositionSingle = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  let responseToSend = {
    MENSAJE:
      "Información actual del lote. Esto es tal cual se ve en el cliente de Factory Works.",
  };

  const batch = req.params.batchName;

  //Formando la sentencia para número desconocido de valores
  sql = `WITH PART_NBR_OLD AS
         (SELECT A.NAME AS PRODUCTNAME, F.MAGNITUDE
               FROM FW_PROD.FWPRODUCT A
               INNER JOIN FW_PROD.FWPRODUCT_N2M B ON B.FROMID = A.SYSID
               INNER JOIN FW_PROD.FWPRODUCTVERSION C ON C.SYSID = B.TOID
               INNER JOIN FW_PROD.FWPRODUCTVERSION_N2M D ON D.FROMID = C.SYSID
               INNER JOIN FW_PROD.FWPRPATTRIBUTEINSTANCE F ON F.SYSID = D.TOID
               INNER JOIN FW_PROD.FWPRPATTRIBUTE G ON G.SYSID = F.ATTRCLASS
               WHERE C.REVSTATE = 'Active' AND D.KEYDATA = 'Product_CrossRef_ID')
         SELECT A.AppID "AppID", C.ProcessingState "ProcessingState", A.ProductName "ProductName", G.MAGNITUDE AS "OldPartType",
                A.PlanName "PlanName", A.ComponentQty "ComponentQty", A.VendorLotId "VendorLotId", A.VendorId "VendorId", C.StepName "StepName",
                C.Handle "Handle", C.Location "Location", F.RuleName "RuleName", C.TimeHereSince "TimeHereSince", A.PROCESSINGSTATUS "Status"
         FROM FW_PROD.FWLOT A
         INNER JOIN FW_PROD.FWLOT_N2M B ON B.FROMID = A.SYSID
         INNER JOIN FW_PROD.FWWIPSTEP C ON C.SYSID = B.TOID
         INNER JOIN FW_PROD.FWWIPSTEP_N2M E ON E.FROMID = C.SYSID AND C.CURRENTRULEINDEX = E.SEQUENCE
         INNER JOIN FW_PROD.FWWIPSTEPRULE F ON F.SYSID = E.TOID
         INNER JOIN PART_NBR_OLD G ON G.PRODUCTNAME = A.PRODUCTNAME
         WHERE A.APPID = :v0`;


  /* TODO
   * Add a file similar to credentials-table.js but for connections of the Oracle tables, this should come from cadenas_conexion table
   * This should be done on the database.js file where the Oracle connections are form.
   */


  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD")
        .then((results) => {
          RepmesTables.connectionRepmes(credentials, results)
            .then((results) => {
              results
                .getConnection()
                .then((oracleDbConnection) => {
                  oracleDbConnection
                    .execute(sql, [batch])
                    .then((results) => {
                      //results.rows.push(responseToSend);
                      if(results.rows.length === 0){
                        res.status(200).json({"RESPONSE": "El lote posiblemente tenga estado Finished o GSOP."});
                      } else {
                        res.status(200).json(results.rows);
                      }
                    })
                    .catch((error) => {
                      res.status(422).json({
                        ERRCODE:
                          error.code === undefined
                            ? "GENERIC_ERROR"
                            : error.code,
                        ERRMSG: error.message,
                      });
                      // res.status(422).json({
                      //   MENSAJE: error.message,
                      //   ERRORES: error,
                      // });
                    });
                })
                .catch((error) => {
                  res.status(422).json({
                    ERRCODE:
                      error.code === undefined ? "GENERIC_ERROR" : error.code,
                    ERRMSG: error.message,
                  });
                  // res.status(422).json({
                  //   MENSAJE: error.message,
                  //   ERRORES: error.array(),
                  // });
                });
            })
            .catch((error) => {
              res.status(422).json({
                ERRCODE:
                  error.code === undefined ? "GENERIC_ERROR" : error.code,
                ERRMSG: error.message,
              });
              // res.status(422).json({
              //   MENSAJE: error.message,
              //   ERRORES: error.array(),
              // });
            });
        })
        .catch((error) => {
          res.status(422).json({
            ERRCODE: error.code === undefined ? "GENERIC_ERROR" : error.code,
            ERRMSG: error.message,
          });
          // res.status(422).json({
          //   MENSAJE: error.message,
          //   ERRORES: error.array(),
          // });
        });
    });
  } catch (error) {
    res.status(422).json({
      ERRCODE: error.code === undefined ? "GENERIC_ERROR" : error.code,
      ERRMSG: error.message
    });
    // res.status(400).json({
    //   MENSAJE: error.message,
    //   ERRORES: error.array(),
    // });
  }
};

///Información de las mediciones de los lotes para diferentes pruebas (como la WetScan por ejemplo)
exports.getBatchTestResults = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  let responseToSend = {
    MENSAJE:
      "Información de las mediciones de los lotes para diferentes pruebas (como la WetScan por ejemplo).",
  };

  batch = [];
  test = [];

  if (Object.keys(req.body).length > 1000) {
    return res.status(422).json({
      MENSAJE:
        "Las consultas en ORACLE solo aceptan 1000 valores dentro de una condición IN.",
    });
  }

  switch (Object.keys(req.body).length) {
    case 0:
      return res.status(422).json({
        MENSAJE: "No se puede buscar información sin los pares lote-prueba.",
      });
      break;
    default:
      Object.keys(req.body).forEach((index) => {
        batch.push(req.body[index]["BATCH"]);
      });

      Object.keys(req.body).forEach((index) => {
        batch.push(req.body[index]["PRUEBA"]);
      });
      break;
  }

  //Formando la sentencia para número desconocido de valores
  let sql = `SELECT BATCH, PROCESS, TESTED_PARAMETR, TEST_DATE, OPERATOR, PART, PARTTYPE, TEST_RESULT, TEST_COMMENT,
                    TEST_VALUE1, TEST_VALUE2, TEST_VALUE3, TEST_VALUE4, TEST_VALUE5, TEST_VALUE6, TEST_VALUE7, TEST_VALUE8,
                    TEST_VALUE9, TEST_VALUE10, TEST_VALUE11, TEST_VALUE12, TEST_VALUE13, TEST_VALUE14, TEST_VALUE15,
                    TEST_VALUE16, TEST_VALUE17, TEST_VALUE18, TEST_VALUE19, TEST_VALUE20, MIN, MAX, MEAN, MEDIAN, STDEV, STEP
             FROM MANUFACT_HIST.FACT_LOT_TESTS
             WHERE BATCH IN (`;

  for (
    let index = 0;
    index < Math.ceil(Object.keys(req.body).length);
    index++
  ) {
    if (index == 0) {
      sql += ":v" + index.toString();
    } else {
      sql += ", :v" + index.toString();
    }
  }

  sql += ") AND TESTED_PARAMETR IN (";

  contador = Math.ceil(Object.keys(req.body).length);

  for (let index = contador; index < batch.length; index++) {
    if (index == contador) {
      sql += ":v" + index.toString();
    } else {
      sql += ", :v" + index.toString();
    }
  }

  sql += ")";

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, batch)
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

/*Cuenta por cuántos paso ha sido procesado el lote hasta el momento de la consulta. Esto se ocupa al hacer el trackIn, pero podría resultar útil
 *en otras aplicaciones
 *Extraído de MES*/
exports.getBatchStepCount = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  const batch = req.params.batchName;

  //Formando la sentencia para número desconocido de valores
  sql = `SELECT COUNT(STEPID) AS "StepCount"
         FROM
         (SELECT DISTINCT A.WIPID, C.STEPID
         FROM FW_PROD.FWWIPHISTORY A
         INNER JOIN FW_PROD.FWWIPHISTORY_N2M B ON B.FROMID = A.SYSID
         INNER JOIN FW_PROD.FWWIPSTEPHISTORY C ON C.SYSID = B.TOID
         WHERE A.WIPID = :v0 AND C.PROCESSINGSTATUS = 'WaitingForDispatch' AND a.LASTSTEPID IS NOT NULL)`;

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

/*Retorna el paso actual del lote y la sequence de las reglas a ejecutar. Por ejemplo, 0 o 1
 *Extraído de MES
 */
 exports.getBatchRuleSequence = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  const batch = req.params.batchName;

  //Formando la sentencia para número desconocido de valores
  sql = `SELECT C.STEPNAME "StepName", C.CURRENTRULEINDEX "SequenceActual"
         FROM FW_PROD.FWLOT A
         INNER JOIN FW_PROD.FWLOT_N2M B ON B.FROMID = A.SYSID
         INNER JOIN FW_PROD.FWWIPSTEP C ON C.SYSID = B.TOID
         WHERE A.PROCESSINGSTATUS = 'Active' AND A.APPID = :v0`;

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

/*Información de receta según el paso actual del lote
 *Retorna:
 *        - Estado actual del lote (PROCESSINGSTATUS): Active, Hold, Inventory, etc.
 *        - Paso actual del lote (STEPNAME).
 *        - Valor de la receta para el paso (PARAMETER_VALUE_STRING). Lo que significa dependerá de la receta.
 *Extraído de MES*/
 exports.getBatchRecipeInfo = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  const batch = req.params.batchName;

  sql = `SELECT A.PROCESSINGSTATUS, D.STEPNAME, NVL(E.PARAMETER_VALUE_STRING, '') AS RECIPEVALUE
         FROM FW_PROD.FWLOT A
         INNER JOIN FW_PROD.FWLOT_PN2M B ON B.FROMID = A.SYSID
         INNER JOIN FW_PROD.FWLOT_N2M C ON C.FROMID = A.SYSID
         INNER JOIN FW_PROD.FWWIPSTEP D ON D.SYSID = C.TOID
         INNER JOIN FW_PROD.FWCATNS_PROCESS_RECIPES E ON E.STEP_NAME = D.STEPNAME AND E.RECIPE_NAME = B.VALDATA
         WHERE E.STATE = 'Active' AND A.APPID = :v0`;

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

/*Retorna todos los lotes activos o en Hold en la planta que se haya enviado en la petición
 * Retorna:
 *        - Número del lote
 *        - Estado del lote (Active o Hold)
 *        - Cantidad de unidades
 *        - Paso actual del lote
 *        - Handle
 * 
 * Extraído de MESSALPROD
 */
exports.getCurrentWipLotsInPlant = (req, res, next) => {
  const errors = validationResult(req);
  sql = "";
  let plantToSearch = "";

  if (!errors.isEmpty()) {
    return res.json({
      ERRORES: errors.array(),
    });
  }

  switch (req.params.plantName) {
    case "ASSY":
      plantToSearch = "S_ASO_";
      break;
    case "CHEMICAL":
      plantToSearch = "S_PRO_";
      break;
    case "PRESS":
      plantToSearch = "S_PSO_";
      break;
    case "ANODE":
      plantToSearch = "S_ALO_";
      break;
    case "CONF":
      plantToSearch = "S_ACO_";
      break;

    default:
      plantToSearch = "S_ASO_";
      break;
  }

  //Formando la sentencia para número desconocido de valores
  sql = `WITH
             PART_NBR_OLD
             AS
                 (SELECT
                    A.NAME AS PRODUCTNAME, C.REVISION, F.MAGNITUDE, C.REVSTATE
                  FROM FW_PROD.FWPRODUCT  A
                         INNER JOIN FW_PROD.FWPRODUCT_N2M B ON B.FROMID = A.SYSID
                         INNER JOIN FW_PROD.FWPRODUCTVERSION C ON C.SYSID = B.TOID
                         INNER JOIN FW_PROD.FWPRODUCTVERSION_N2M D
                             ON D.FROMID = C.SYSID
                         INNER JOIN FW_PROD.FWPRPATTRIBUTEINSTANCE F
                             ON F.SYSID = D.TOID
                         INNER JOIN FW_PROD.FWPRPATTRIBUTE G ON G.SYSID = F.ATTRCLASS
                   WHERE D.KEYDATA = 'Product_CrossRef_ID')
         SELECT A.APPID, D.MAGNITUDE AS OLD_PART_NBR, A.PROCESSINGSTATUS, A.COMPONENTQTY, C.STEPNAME, C.HANDLE
         FROM FW_PROD.FWLOT A
         INNER JOIN FW_PROD.FWLOT_N2M B ON B.FROMID = A.SYSID
         INNER JOIN FW_PROD.FWWIPSTEP C ON C.SYSID = B.TOID
         INNER JOIN PART_NBR_OLD D ON D.PRODUCTNAME = A.PRODUCTNAME AND D.REVISION = A.PRODUCTREVISION
         WHERE A.PROCESSINGSTATUS IN ('Active', 'Hold') AND REGEXP_LIKE(C.STEPNAME, :v1) AND
               TO_DATE(SUBSTR(C.TIMEHERESINCE, 1, 15), 'YYYY-MM-DD HH24:MI:SS') >= ADD_MONTHS(CURRENT_DATE, -12)`;

  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;

      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            results.getConnection().then((oracleDbConnection) => {
              oracleDbConnection
                .execute(sql, [plantToSearch])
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
 *
 * Método que busca los lotes en WIP en un paso específico.
 *
 * Parámetros de entrada:
 *  - stepName: Nombre del paso a consultar (obligatorio).
 * Esta consulta se usa principalmente en el sitio https://fwrulesapi.avxels.com/eng-activities/main-page/ (La versión de React)
 *
 * Extraído de MESSALPROD
 */
exports.getWipLotsInStep = (req, res, next) => {
  let responseToSend = {
    MENSAJE:
      "Hubo un problema al buscar los roles asignados al usuario.",
  };

  if(req.query.stepName === undefined && req.query.stepName === null && req.query.stepName === "") {
    return res.status(422).json({
      MENSAJE: "Se envío un nombre de planta incorrecto.",
    });
  }
  
  //Ejecutando consulta en la base de datos
  try {
    RepmesTables.credentialResults("MESSALPROD").then((results) => {
      credentials = results;
      RepmesTables.connectionString("MESSALPROD").then((results) => {
        RepmesTables.connectionRepmes(credentials, results)
          .then((results) => {
            if (
              req.query.stepName === "S_PSO_" ||
              req.query.stepName === "S_PRO_" ||
              req.query.stepName === "S_ASO_" ||
              req.query.stepName === "S_ACO_"
            ) {
              //Formando la sentencia para número desconocido de valores
              sql = `WITH PART_NBR_OLD AS
                     (SELECT A.NAME AS PRODUCTNAME, C.REVISION, F.MAGNITUDE
                      FROM FW_PROD.FWPRODUCT A
                      INNER JOIN FW_PROD.FWPRODUCT_N2M B ON B.FROMID = A.SYSID
                      INNER JOIN FW_PROD.FWPRODUCTVERSION C ON C.SYSID = B.TOID
                      INNER JOIN FW_PROD.FWPRODUCTVERSION_N2M D ON D.FROMID = C.SYSID
                      INNER JOIN FW_PROD.FWPRPATTRIBUTEINSTANCE F ON F.SYSID = D.TOID
                      INNER JOIN FW_PROD.FWPRPATTRIBUTE G ON G.SYSID = F.ATTRCLASS
                      WHERE D.KEYDATA = 'Product_CrossRef_ID')
                     SELECT '' AS NEWSTEP, A.APPID, A.PROCESSINGSTATUS "STATUS", A.COMPONENTQTY, A.PRODUCTNAME,
                            D.MAGNITUDE AS "OLDPARTTYPE", c.STEPNAME, C.HANDLE, C.LOCATION "LOCATION",
                            A.PLANNAME "PLANNAME", TO_DATE(SUBSTR(C.TIMEHERESINCE, 1, 15), 'YYYY-MM-DD HH24:MI:SS') "TIMEHERESINCE"
                     FROM FW_PROD.FWLOT A
                     INNER JOIN FW_PROD.FWLOT_N2M B ON B.FROMID = A.SYSID
                     INNER JOIN FW_PROD.FWWIPSTEP C ON C.SYSID = B.TOID
                     INNER JOIN PART_NBR_OLD D ON D.PRODUCTNAME = A.PRODUCTNAME AND A.PRODUCTREVISION = D.REVISION
                     WHERE SUBSTR(C.STEPNAME, 1, 6) = :v0 AND A.PROCESSINGSTATUS IN ('Active', 'Hold')`;

              results.getConnection().then((oracleDbConnection) => {
                oracleDbConnection
                  .execute(sql, [req.query.stepName])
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
            } else {
              //Formando la sentencia para número desconocido de valores
              sql = `WITH PART_NBR_OLD AS
                     (SELECT /*+ MATERIALIZE */ A.NAME AS PRODUCTNAME, C.REVSTATE, C.REVISION, F.MAGNITUDE
                      FROM FW_PROD.FWPRODUCT A
                      INNER JOIN FW_PROD.FWPRODUCT_N2M B ON B.FROMID = A.SYSID
                      INNER JOIN FW_PROD.FWPRODUCTVERSION C ON C.SYSID = B.TOID
                      INNER JOIN FW_PROD.FWPRODUCTVERSION_N2M D ON D.FROMID = C.SYSID
                      INNER JOIN FW_PROD.FWPRPATTRIBUTEINSTANCE F ON F.SYSID = D.TOID
                      INNER JOIN FW_PROD.FWPRPATTRIBUTE G ON G.SYSID = F.ATTRCLASS
                      WHERE D.KEYDATA = 'Product_CrossRef_ID')
                     SELECT  '' AS NEWHANDLE, A.APPID, A.PROCESSINGSTATUS "STATUS", A.COMPONENTQTY, A.PRODUCTNAME, D.REVSTATE,
                            D.MAGNITUDE AS "OLDPARTTYPE", c.STEPNAME, C.HANDLE, C.LOCATION "LOCATION",
                            A.PLANNAME "PLANNAME", TO_DATE(SUBSTR(C.TIMEHERESINCE, 1, 15), 'YYYY-MM-DD HH24:MI:SS') "TIMEHERESINCE"
                     FROM FW_PROD.FWLOT A
                     INNER JOIN FW_PROD.FWLOT_N2M B ON B.FROMID = A.SYSID
                     INNER JOIN FW_PROD.FWWIPSTEP C ON C.SYSID = B.TOID
                     INNER JOIN PART_NBR_OLD D ON D.PRODUCTNAME = A.PRODUCTNAME AND A.PRODUCTREVISION = D.REVISION
                     WHERE C.STEPNAME = :v0 AND A.PROCESSINGSTATUS IN ('Active', 'Hold') AND D.REVSTATE IN ('Active', 'Frozen')`;

              results.getConnection().then((oracleDbConnection) => {
                oracleDbConnection
                  .execute(sql, [req.query.stepName])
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