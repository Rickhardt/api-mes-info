//third-party packages
const express = require("express");
const { body } = require("express-validator");
const bodyParser = require("body-parser");

//Custom references
const apiInfoController = require("../controllers/api-info");
const othersController = require("../controllers/others");

const router = express.Router();

let contadorMalas;
let contador;
const locatorKeys = ["LOCATOR", "BUFFER"];
const updateLocatorKeys = ["LOCATOR", "BUFFER", "BATCH", "OCCUPIED", "CAPACITY"];
const userKeys = ["USER"];

router.get("/", apiInfoController.getIndex);
router.get("/FwRulesApi/:lang", apiInfoController.getFwApiIndex);
router.get("/FwRulesApi/es/:topic", apiInfoController.getFwApiIndex);
router.get("/api-info-lotes", apiInfoController.getLotMethodExplanation);
router.get("/api-info-misc", apiInfoController.getMiscMethodExplanation);
router.get("/rejectcode/:stepName", othersController.getRejectCodes);
router.get(
  "/availablelocators/:bufferName",
  othersController.getAvailableLocators
);
router.get("/batchrecipe/:batch", othersController.getBatchRecipe);
router.get("/operator/:badge", othersController.getOperatorName);
router.get("/locationInformation", othersController.getLocationInformation);
router.get("/fwusernamebyid", othersController.getFWUserNameByUserId);
router.get("/fwuserroles", othersController.getFWUserRoles);

router.get("/checkentirexstatus", othersController.getEntireXStatus);
router.get(
  "/getsoinfoentirex/:shopOrderNbr?",
  [
    body()
      .custom((body, { req }) => {
        if ( req.params.shopOrderNbr !== undefined && (req.params.shopOrderNbr.length !== 10) && (req.params.shopOrderNbr.substring(10, 9) !== "X") ) {
          return false;
        } else {
          return true;
        }
      })
      .withMessage(
        "El valor enviado en la peticion no parecer un lote valido"
      ),
  ],
  othersController.getShopOrderInfoFromEntireX
);

router.get("/getpaproductsfortol", othersController.getPaProductForTols);
router.get("/verifyisrepomodified/:repoOwner/:repoName", othersController.verifyIsRepoHasBeenModified);
router.get("/getpaproductsdimensions/:paProduct", othersController.getPaProductDimensions);

/************************************************************/

router.post(
  "/createlocator",
  [
    body()
      .custom((body, { req }) => {
        contadorMalas = 0;
        contador = 0;

        Object.keys(req.body).forEach((element) => {
          if (
            (!Object.keys(req.body[element]).every((key) => {
              return locatorKeys.includes(key);
            }) &&
              !Object.keys(req.body[element]).every((key) => {
                return userKeys.includes(key);
              })) ||
            (Object.keys(req.body[element]).every((key) => {
              return locatorKeys.includes(key);
            }) &&
              Object.keys(req.body[element]).every((key) => {
                return userKeys.includes(key);
              }))
          ) {
            contadorMalas++;
          }

          contador++;
        });

        if (contadorMalas > 0) {
          return false;
        } else {
          return true;
        }
      })
      .withMessage(
        "Se ha omitido, o se ha agregado de más, un parámetro en el cuerpo de la petición"
      ),
  ],
  othersController.postNewLocators
);

router.post(
  "/generatesessionjwt",
  othersController.generatesessionjwt
);

router.post(
  "/clearsessionjwt",
  othersController.clearsessionjwt
);

router.get(
  "/verifyjwt",
  othersController.verifyjwt
);

router.post(
  "/sendemail",
  othersController.sendemail
);

/***********************************************************/

router.put(
  "/updatelocator",
  [
    body()
      .custom((body, { req }) => {
        contadorMalas = 0;
        contador = 0;

        req.body.map((element) => {
          if (
            !element.hasOwnProperty("LOCATOR") &&
            !element.hasOwnProperty("USER") &&
            !element.hasOwnProperty("BUFFER") &&
            !element.hasOwnProperty("BATCH") &&
            !element.hasOwnProperty("OCCUPIED") &&
            !element.hasOwnProperty("CAPACITY")
          ) {
            contadorMalas++;
          }

          contador++;
        });

        if (contadorMalas > 0) {
          return false;
        } else {
          return true;
        }
      })
      .withMessage(
        "Se ha omitido, o se ha agregado de más, un parámetro en el cuerpo de la petición"
      ),
  ],
  othersController.putUpdateLocators
);

router.put(
  "/updatepressproducttols",
  bodyParser.json({limit: '4gb'}),
  othersController.updatePressingProductTols
);

module.exports = router;
