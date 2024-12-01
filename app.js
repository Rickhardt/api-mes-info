//Native Nodejs modules
const path = require("path");
const https = require("https");
const cors = require("cors");

//third-party packages
const express = require("express");
const bodyParser = require("body-parser");
const helmet = require("helmet");
const morgan = require("morgan");
const fs = require("fs");
const dotEnv = require('dotenv').config();

//Custom references
const repmesRoutes = require("./routes/repmes");
const mesRoutes = require("./routes/mesprod");
const otherRoutes = require("./routes/others");
const errorController = require("./controllers/404");

let privateKey = null;
let certificate = null;

if(process.env.NODE_ENV === "Production") {
  privateKey = fs.readFileSync(__dirname + process.env.APICERTIFICATEKEY, "utf8");
  certificate = fs.readFileSync(__dirname + process.env.APICERTIFICATE, "utf8");
}

const app = express();
const accessLogStream = fs.createWriteStream(
  path.join(__dirname, "access.log"),
  { flags: "a" }
);

var corsOptions = {
  "origin": "*",
  "methods": "GET,PUT,POST",
  "preflightContinue": true,
  "optionsSuccessStatus": 200
}

app.set("view engine", "ejs");
app.set("views", "views");

app.use(cors(corsOptions));

app.use(
  "/css",
  express.static(path.join(__dirname, "node_modules/bootstrap/dist/css"))
);

app.use(
  "/js",
  express.static(path.join(__dirname, "node_modules/bootstrap/dist/js"))
);

app.use(
  "/js",
  express.static(path.join(__dirname, "node_modules/jquery/dist"))
);

app.use("/img", express.static(path.join(__dirname, "img")));

app.use(helmet());
app.use(morgan("combined", { stream: accessLogStream }));

app.use(bodyParser.json());

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  next();
});

app.use("/repmes", repmesRoutes);
app.use("/mes", mesRoutes);
app.use(otherRoutes);
app.use(otherRoutes);
app.use(otherRoutes);
app.use(errorController.get404);

if(process.env.NODE_ENV === "Production") {
  https.createServer({ key: privateKey, cert: certificate }, app).listen(2000);
} else {
  app.listen(2000);
}