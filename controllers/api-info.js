//Native Nodejs modules
const path = require("path");

exports.getIndex = (req, res, next) => {
  res.render("api-info/api-info", {
    pageTitle: "Información de la API",
  });
};

exports.getLotMethodExplanation = (req, res, next) => {
  res.render("api-info/api-info-lotes", {
    pageTitle: "Métodos relacionados con lotes",
  });
};

exports.getMiscMethodExplanation = (req, res, next) => {
  res.render("api-info/api-info-misc", {
    pageTitle: "Métodos misceláneos",
  });
};

exports.getFwApiIndex = (req, res, next) => {
  switch (req.params.lang) {
    case "es":
      res.render("fw-rules-api/api-info-es", {
        pageTitle: "Información de la API",
        currentRoute : req.url + "/"
      }); 
      break;
    case "en":
      res.render("fw-rules-api/api-info", {
        pageTitle: "Información de la API",
        currentRoute: req.url
      });
    default:
      res.render("fw-rules-api/" + req.params.topic, {
        pageTitle: "Información de la API",
        currentRoute: req.url.replace(req.params.topic, "").substring(0, (req.url.replace(req.params.topic, "").length - 1))
      });
      break;
  }
};
