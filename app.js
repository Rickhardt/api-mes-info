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
const cookieParser = require('cookie-parser');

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
const allowedOriginDev = new RegExp(process.env.CORS_ALLOWED_ORIGIN_DEV);
const allowedOriginProd = new RegExp(process.env.CORS_ALLOWED_ORIGIN_PROD);

app.use(cors({
  credentials: true,
  origin: (origin, callback) => {
    if (!origin || allowedOriginProd.test(origin) || allowedOriginDev.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: 'GET,PUT,POST,PATCH',
  allowedHeaders: "Content-Type, Authorization"
}));
app.use(cookieParser());
const accessLogStream = fs.createWriteStream(
  path.join(__dirname, "access.log"),
  { flags: "a" }
);

app.set("view engine", "ejs");
app.set("views", "views");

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

// app.use(bodyParser.json());
app.use(bodyParser.json({limit: '4gb'}))
app.use(bodyParser.urlencoded({ limit: '4gb',extended: true }));

app.use((req, res, next) => {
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