# API-MES-INFO

> **Version 0.5 — work in progress.** This project is being actively polished. There are still some serious issues that need correcting, so treat the current state as a snapshot rather than a finished, production-hardened release.
>
> As strange as it sounds, it was decided to continue development toward version 1.0 in **TypeScript**. The migration (and the Node.js version bump that goes with it) lives on the **`migration-to-TS-and-updating-nodejs-version`** branch, which is where that work is being kept.

- A read-oriented REST API that sits between developers and the Manufacturing Execution System (MES) databases. The goal is that applications consume this API instead of querying the MES databases directly.

## Overview

The purpose of this API is to stop developers from interacting directly with the MES databases. Developers who are not familiar with the MES schema tend to brute-force their data extraction, which increases the chance of dangerous queries that could stall the service and, in turn, affect production processes. This API centralizes those queries behind a small, controlled surface so that data can be pulled safely and consistently.

At the time of writing, the API can answer requests for information about **batches, products, process plans, machines/equipment, and buffers**, plus a set of miscellaneous utilities (reject codes, EntireX status, session tokens, mail notifications, and tolerance updates).

## Tech stack

- **Node.js + TypeScript** (migration from JavaScript in progress).
- **Express 5** as the web framework.
- **oracledb** for the Oracle MES databases (`REPSALPROD`, `MESSALPROD`).
- **Kysely + mysql2** for the MySQL databases (credentials, connection strings, notifications, custom values).
- **Helmet**, **CORS**, and **cookie-parser** for hardening and session handling.
- **jose** for JSON Web Token generation and validation.
- **morgan** for access logging, **EJS** for the built-in documentation/landing pages.
- **HTTPS** (TLS) enabled in production via a certificate and key supplied through environment variables.

## Architecture

The API exposes MES data through routes that map to the underlying databases:

| Route      | Backing database | Purpose                                                                 |
| ---------- | ---------------- | ----------------------------------------------------------------------- |
| `/repmes`  | `REPSALPROD`     | Historical / reporting data. Preferred for anything not needing real time. |
| `/mes`     | `MESSALPROD`     | Real-time data, mirroring what is shown in the Factory Works client.    |
| *(root)*   | Mixed            | The "others" route: buffers, JWT, mail, EntireX checks, tolerance updates. |

Because most applications do **not** need real-time data, requests against `REPSALPROD` (the `/repmes` route) are strongly encouraged over the real-time `/mes` route.

Each request runs two lookups before the main query executes: one to fetch the credentials for the target database (REPSALPROD vs. MESSALPROD) and one to fetch the connection string. Both values live in a MySQL table rather than in code, which lets connection details change without redeploying.

## General usage

- The API currently serves **GET** requests for reads. `POST`, `PUT` and `PATCH` are reserved for the small number of write/utility endpoints (buffers, tolerances, JWT, mail); all requests are logged so any interaction can be traced.
- Request bodies, when required, must be **JSON**. URL-encoded values are used where the search value is encoded directly in the path (for example `.../rejectcode/S_ASO_Weld`).
- All responses are JSON, including error messages, and carry the appropriate HTTP status code.
- A landing page is served at the root that documents, for developers, what the API does and how to call it.

## Running the project

Two environment files (not committed, for security) drive the two modes:

```bash
# Development: tsx + nodemon, watches for changes, uses development.env
npm run start-dev-server

# Production: runs with node and production.env over HTTPS on port 2000
npm start
```

Key environment variables:

| Variable | Used for |
| --- | --- |
| `NODE_ENV` | Selects dev vs. production behaviour (TLS, env files). |
| `CORSORIGIN` | Regex string for the allowed CORS origin(s). |
| `APICERTIFICATE`, `APICERTIFICATEKEY` | Paths to the TLS certificate and key (production only). |
| `HOST`, `PORT`, `DIALECT` | MySQL connection settings. |
| `DBUSERNAME`, `DBPASSWORD` | MySQL credentials. |
| `CREDENTIALSTABLE`, `FWAPITABLE`, `NOTIFICATIONSDB` | MySQL databases/tables consumed by the API. |
| `EMAILNOTIFICATIONSDBUSERNAME`, `EMAILNOTIFICATIONSDBPASSWORD` | Credentials for the notifications database. |
| `MAILRECIPIENT` | Default recipient for mail notifications. |

## API reference

The formal contract lives in [`OpenAPI-based_API-MES-INFO_Documentation.yml`](./OpenAPI-based_API-MES-INFO_Documentation.yml). The tables below summarize the available methods. Dates in the changelog follow the convention **DD/MM/YYYY**.

### Batch

| Method | Routes | Description |
| --- | --- | --- |
| `batchinfo` | MES, REPMES | Status of one or more batches: last step and handle of the last TrackOut, new/old part type, active status, piece count up to the last TrackOut, case size, capacitance, voltage, and semifinished part type. The MES route adds live data (current rule, time on that rule, assigned process plan). |
| `batchattrib` | REPMES | All attributes a batch has up to the last TrackOut, with value, assignment/modification date, step, and handle. Accepts multiple batches (≤ 100 recommended, as the underlying table handles large `IN` lists poorly). |
| `batchstep` | REPMES | Per-step history up to the last TrackOut: shift, operator, piece count, equipment, handle, scrap on exit, and handling time. Accepts multiple batches. |
| `batchdefects` | MES | Scrap and good units per step up to the last TrackOut, units processed/tested, operator, shift, and Assembly-plant remnant units (good units held back so shipments are whole "standard reels"). Accepts multiple batches. |
| `batchtestresults` | REPMES | Test results per batch/step: median, mean, standard deviation, operator, date, and PASS/FAIL. Accepts multiple batches. |
| `batchrecipeinfo` | MES | Recipe assigned to a step for a batch: processing status, step name, and parameter value. One batch at a time. |

### Products

| Method | Route | Description |
| --- | --- | --- |
| `processplan` | MES | Process plans assigned to a product (active products with an active plan only): creator/modifier, current version, old/new part type, and plan name(s). Accepts multiple products. |
| `productattrib` | MES | Standard out-of-the-box product attributes assigned by Engineering (not batch/step specific): current version, creator/modifier, attribute name, and magnitude. Accepts multiple products. |

### Equipment

| Method | Route | Description |
| --- | --- | --- |
| `eqpattrib` | MES | Equipment attributes plus creator/modifier, description, currently loaded batch, current state (e.g. `IDLE`), capacity, last user, and assigned step. Accepts multiple equipments. |

### Buffers

| Method | Route | Description |
| --- | --- | --- |
| `updatelocator` | others (PUT) | Updates location data and status (enable/disable, available/unavailable) on `FWCATNS_LOCATIONS`. |
| `createlocator` | others (POST) | Creates a new entry on `FWCATNS_LOCATOR` and assigns it to a buffer. |
| `availablelocators` | others (GET) | Available locations in a buffer and their count. Value is encoded in the URL, e.g. `.../availablelocators/RABUFFER`. |
| `getLocationInformation` | others (GET) | General buffer search by `buffer` and `status`, with an optional initial/final location range. |

### Miscellaneous

| Method | Description |
| --- | --- |
| `rejectcode` | Reject codes, descriptions, and units for a step. One value, encoded in the URL, e.g. `.../rejectcode/S_ASO_Weld`. |
| `getEntireXStatus` | Checks whether the EntireX service is running; returns `OK` or `503` with the current status. |
| `getsoinfoentirex` | Returns Shop Order information and doubles as an EntireX health check. |
| `generatesessionjwt` / `verifyjwt` / `clearsessionjwt` | Issue, validate, and clear a session JWT delivered as an `HttpOnly`, `Secure` cookie. |
| `sendmail` | Sends mail notifications (e.g. alerting IT when a VB6 project is updated). |
| `getPaProductForTols` / `getPaProductDimensions` | PA products and their tolerance limits / design values from `fw_extended_custom_values.pressing_dimensions_parameters`. |
| `updatePressingProductTols` | Updates length/width/thickness tolerances for Pressing products via the generic `updateValuesOnDB` helper. |
| `getCurrentWipLotsInPlant` | Active/on-hold lots for a plant, using a 12-month window (`ADD_MONTHS(CURRENT_DATE, -12)`), for cases where REPMES lags real time. |

---

# Changelog

_Dates follow the convention DD/MM/YYYY. Some later entries were recorded in MM/DD/YYYY; they are kept as originally written._

## Changes done on 12/06/2022
- Added a landing page that serves as an instructive for developers about how the API works and what it can do.

## Changes done on 12/08/2022
- Added a miscellaneous method to search for the reject codes of a specific path.
- Added the explanation for that method on the landing page.
- Fixed minor typos in some explanations.

## Changes done on 01/05/2023
- Added methods to manage buffers. These update information about locations on the `FWCATNS_LOCATIONS` table and are reachable through the "others" route:
    - **updatelocator**: changes location data and status (enable, disable, available, unavailable). Each JSON element needs four values — the location to update, the batch (usually `INVALID` or `NULL`), and the Occupied and Capacity flags (`0` or `1`) — plus the user making the change. Element keys are numbered only for convenience; the inner key names are mandatory and must not be renamed.

    ![Example of the JSON for updatelocator](img/peticion-PUT-locators.png "Example of how the JSON for the updatelocator method must be formed")

    - **createlocator**: creates a new entry on the `FWCATNS_LOCATOR` table when new locations must be added to a buffer. Needs the locator name, the buffer it is assigned to, and the user who created it. The same rule about mandatory key names applies.

    ![Example of the JSON for createlocator](img/peticion-POST-locators.png "Example of how the JSON for the createlocator method must be formed")

    - **availablelocators**: returns the locations available in a buffer and their count. The search value is encoded in the URL, e.g. `.../availablelocators/RABUFFER`.

## Changes done on 02/01/2023
- Changed `batchinfo` into a standard GET method so the search value can travel in the URL instead of a request body.

## Changes done on 24/02/2023
- Added `getLocationInformation`, a more general buffer search that complements the other buffer methods. It takes two mandatory parameters — `buffer` (which of the three buffers to search) and `status` (all created locations, or only enabled/disabled) — plus an optional initial/final location range that narrows the response.

    ![How the initial/final location parameters affect the response](img/peticion-GET-locations-general.PNG "Pseudocode explaining how the initial/final location parameters affect what the API returns")

## Changes done on 13/03/2024
There were many changes since the previous commit, grouped here as improvements to functionality and stability.

- Added `batchrecipeinfo`, which returns the recipe assigned to a step for a batch: `PROCESSINGSTATUS`, `STEPNAME`, and `PARAMETER_VALUE_STRING` (the recipe value). One batch at a time; GET method.
- Removed the extra message that some methods (e.g. `getBatchActualPosition`) used to append to the response — it was counterproductive and unnecessary. The response is now just the queried data.

## Changes done on 16/11/2024
- Introduced environment variables. Two env files (not committed, for security) hold production and development configuration.
- SQL now reads its values from those environment variables instead of hard-coded values.
- Created a model for the connection-strings table in MySQL, used to retrieve the Oracle connection strings. This became necessary after the Node.js update, which rejected the old connection method.
- Every method now runs two lookups before the Oracle query: one for the credentials (REPSALPROD vs. MESSALPROD) and one for that database's connection string. Additional Oracle databases can be added the same way.
- Miscellaneous security and stability fixes.

## Changes done on 16/11/2024 (bis)
- Fixed `package.json`: the production and development env files were swapped, so production used development variables and vice versa.

## Changes done on 28/11/2024
- Began documenting the Factory Works API. Work in progress — some pages are reachable but still show dummy information.
- Added `getEntireXStatus`, which checks whether EntireX is running by calling its API. A `true` response is reported as `OK`; anything else returns `503` with a message describing the service status.

## Changes done on 01/12/2024
- Added environment variables for the certificate and certificate-key files, for security.
- Added an env variable indicating whether the server runs in dev or prod mode, so it knows whether to load those files.

## Changes done on 01/12/2024 (bis)
- Adjusted variables in `app.js`: in production, some variables were not being written/read correctly.

## Changes done on 01/27/2025
- Added `/getsoinfoentirex/:shopOrderNbr?` on the "others" route. It returns information about a Shop Order and, as a bonus, helps confirm whether EntireX is up.

## Changes done on 02/11/2025
- Modified `getBatchActualPositionSingle` on the `mes` route so it also returns the current processing status of the searched lot — needed by a web app that queries lots.
- Added `app.use(cors())` to avoid problems when consuming the API from localhost.

## Changes done on 03/20/2025
- Added methods to generate (`generatesessionjwt`) and validate (`verifyjwt`) JSON Web Tokens (POST methods).

    Request body for `generatesessionjwt`:

    ```json
    {
      "UserID": "user",
      "UserName": "User Name",
      "UserPlant": "plant",
      "RequestAppName": "app-name"
    }
    ```

    Request body for `verifyjwt`:

    ```json
    {
      "Token": "a-230plus-string-representing-the-generated-token"
    }
    ```

- At this point the token was stored as a plain key/value pair in the browser's `localStorage`. Moving it to dedicated cookie storage was flagged as a priority, but generation/validation was already complete and functional. *(Superseded by the 04/21/2026 changes.)*

## Changes done on 04/08/2025
- Added `updatePressingProductTols` to update length/width/thickness tolerances for Pressing products. It relies on a new, table- and database-agnostic helper, `updateValuesOnDB`. This is a PUT method whose body must be:

    ```json
    {
      "DESIGN_ANODE_LENGTH": "decimal",
      "DESIGN_ANODE_WIDTH": "decimal",
      "DESIGN_ANODE_THICKNESS": "decimal",
      "MIN_ANODE_LENGTH": "decimal",
      "MIN_ANODE_WIDTH": "decimal",
      "MIN_ANODE_THICKNESS": "decimal",
      "MAX_ANODE_LENGTH": "decimal",
      "MAX_ANODE_WIDTH": "decimal",
      "MAX_ANODE_THICKNESS": "decimal",
      "LOW_LENGTH_TOL": "decimal",
      "LOW_WIDTH_TOL": "decimal",
      "LOW_THICK_TOL": "decimal",
      "HIGH_LENGTH_TOL": "decimal",
      "HIGH_WIDTH_TOL": "decimal",
      "HIGH_THICK_TOL": "decimal",
      "MODIFIEDBY": "UserID on Factory Works",
      "PA_PART_TYPE": "ProductName on Factory Works"
    }
    ```

- `updateValuesOnDB` works with any table already supported by the API. To support a new table, create its model first (see `activityportal-valid-users.js` for an example). `databaseModel` selects the model; `valuesToUpdate` holds the fields to update (keys must match the column names exactly); `whereClauseValues` holds the values used in the `WHERE` clause (same rules apply). The method has no cap on how many records it can update in one request, so larger requests take longer. Adding equivalent create/delete helpers is not out of the question.

## Changes done on 05/26/2025
- Added `sendmail` on the "others" route. By default it notifies IT when a VB6 project used in Ceramics (e.g. LQPPI) is updated and pushed to its repository.

## Changes done on 07/17/2025
- Added `getPaProductForTols` on the "others" route: returns all PA products available in the MySQL table `fw_extended_custom_values.pressing_dimensions_parameters`. Intended for a web page that will replace the existing engineering-activities page.
- Added `getPaProductDimensions` on the "others" route: returns tolerance limits and design values for those same PA products.
- Added `verifyIsRepoHasBeenModified` on the "others" route: uses GitHub's API to read the last-push time of a repository. If the value stored in the database is older, it updates the database with the new push time and emails the recipients to alert them that a newer version is available.
- Added `getCurrentWipLotsInPlant` on the `mes` route. Created because REPMES can take ~12 hours to update some lots, which is too slow for an application that tracks urgent products and WIP on the shop floor. It returns all active or on-hold lots for the requested plant, using a 12-month window (`ADD_MONTHS(CURRENT_DATE, -12)`).

## Changes done on 12/11/2025
- Fixed a column name in `getCurrentWipLotsInPlant`: it read `DUMMY` where it should have read `NEWSTEP`.

## Changes done on 04/21/2026
- Improved the security of the session JWT mechanism:
    - `generatesessionjwt` now sets the token as an `HttpOnly`, `Secure` cookie (`sessionId`) instead of returning it in plain text. The response body is now just `{ "MESSAGE": "OK" }`. This keeps client-side JavaScript from reading the token directly, reducing XSS exposure.
    - Changed the CORS `origin` from the wildcard `"*"` to a regex matching any subdomain under `avxels.com` (`/^https:\/\/.*\.avxels\.com$/`), because browsers reject credentialed (cookie-bearing) requests when any origin is allowed.
    - Added `clearsessionjwt` on the "others" route — a POST method with no body that expires and deletes the `sessionId` cookie (`Set-Cookie: sessionId=; Max-Age=0`). Client applications should call it on logout.
    - Modified `verifyjwt` to read the token from the `sessionId` cookie instead of the request body. Since no body is needed, it is now a GET method. It returns `401` when the cookie is missing or the token is expired/invalid.

## Changes done on 04/21/2026 (bis)
- Moved the CORS allowed-origin patterns from hard-coded regex literals to environment variables (`CORS_ALLOWED_ORIGIN_DEV`, `CORS_ALLOWED_ORIGIN_PROD`). Store them as plain regex strings (no surrounding slashes), for example:
    - `CORS_ALLOWED_ORIGIN_DEV=^http:\/\/localhost(:\d+)?$`
    - `CORS_ALLOWED_ORIGIN_PROD=^https:\/\/.*\.avxels\.com$`
