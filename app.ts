//Native Nodejs modules
import path from "path";
import https from "https";

//third-party packages
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import helmet from "helmet";
import morgan from "morgan";
import fs from "fs";
import cookieParser from "cookie-parser";

//Custom references
import repmesRoutes from "./routes/repmes";
import mesRoutes from "./routes/mesprod";
import otherRoutes from "./routes/others";
import * as errorController from "./controllers/404";

let privateKey: string | null = null;
let certificate: string | null = null;

if (process.env.NODE_ENV === 'production') {
  if (!process.env.APICERTIFICATEKEY || !process.env.APICERTIFICATE) {
    throw new Error("APICERTIFICATEKEY and APICERTIFICATE environment variables are required in production");
  }
  privateKey  = fs.readFileSync(process.env.APICERTIFICATEKEY, 'utf8');
  certificate = fs.readFileSync(process.env.APICERTIFICATE, 'utf8');
}

const app = express();

const corsOrigin = process.env.CORSORIGIN;
if (!corsOrigin) {
  throw new Error("CORSORIGIN environment variable is required");
}
const allowedOrigin = new RegExp(corsOrigin);

app.use(cors({
  credentials: true,
  origin: (origin: string | undefined, callback: any) => {
    if (!origin || allowedOrigin.test(origin)) {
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

app.use(bodyParser.json({limit: '4gb'}))
app.use(bodyParser.urlencoded({ limit: '4gb', extended: true }));

app.use((req, res, next) => {
  next();
});

app.use("/repmes", repmesRoutes);
app.use("/mes", mesRoutes);
app.use(otherRoutes);
app.use(errorController.get404);

if (process.env.NODE_ENV === 'production') {
  if (!privateKey || !certificate) {
    throw new Error("TLS key/certificate were not loaded");
  }
  https.createServer({ key: privateKey, cert: certificate }, app).listen(2000);
} else {
  app.listen(2000);
}