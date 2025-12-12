# Application Programming Interface (API) for querying data from ME system.

The purpose of this API is to avoid developers from directly interacting with the MES database. One of the objetives is that developers not used with the MES database structure avoid brute force a extraction of data, thus minimizing the occurence of dangerous queries that could potentially stop the service (and, in turn, affecting production processes).

The API is split in two "routes" or ways to access MES data, in the form of two seperate files:
- repmes.js
- mesprod.js

Each one handles similar requests but the database accessed is different; for example repmes.js access the REPSALPROD database. 

Currently (04/12/2022) this API can handle request for information about:
- Batches,
- Products,
- Process Plans, and
- Machines.

Methods added on 05/01/2023:
- Buffers

this was done taking into account was is often requested from users (for example, for batches new part type and old part type are always requested in a query); some took into account that the information is not so simple to extract from the database and could be of great use (for example, the attributes of equipments). More request could be added if it seems worthy, but queries that are used for specific applications and seem to be of no use for the general public (i.e. that are only used in one and one application only and other users see them as meaningless) must be done by each developer individually.

## General information about the API

This API currently can only handle GET request. POST, PUT, PATCH or DELETE request should not be, for any circumstance, be used by developers, if a need like this arises, all request will be log to track any and all interactions in case a problem occurs; also, request like should be done by developers with proper clearence.

The requests must have a body that is a JSON object, no other type of data will be accepted. If necessary, url-encoded variables could be accepted if the need arises. There's a logic to check if the JSON sent in the request has the correct form, this was properly explained to Rolando Aguinada acting as developer manager, and he should have inform the developer team.

All responses are a JSON object, this includes error messages. Also, the proper status code is sent. A message is sent at the end of the response telling what type of information is returned

## Methods type. Types of information that can be returned

### Batch

Information from batches can be return from either from MES or REPMES databases. REPMES request are highly encourage for batch information because barely any application needs real-time data. The methods for batch are thus:

- batchinfo (for MES and REPMES routes):
    - this query the information of the status of batches. This method can be used to query data from multiple batches at once and, depending of the route use, the information returned will be different:
            - REPMES: data about the last step and handle where a TrackOut occur, new part type, old part type, status (i.e. active or otherwise), quantity of pieces up to the last TrackOut operation, case size, capacitance, voltage, semifinished new part type.
            - MES: the same information as for the REPMES route but as it appears in the Factory Works Client, so, this is up-to-date information. It also returns the current rule being executed (or waiting to be executed), the time since a batch change the rule applied to it process plan it has assing.

- batchattrib (for REPMES only):
    - this query the information of all attributes a batch has up to the last TrackOut. It returns the attribute, its value, the date when it was assign (or modified), the step and the handle. This method accepts multiple batches but is advised to query for not more than 100 batches as this table used is one of the least optimized to handle large amount of parameter in an IN condition.

- batchstep (for REPMES only):
    - returns information of when a batch was process at a particular step up to the last TrackOut, shift, operator quantity of pieces at each step, equipment, handle, quantity of scrap when it left a step and handling time. This method accepts multiple batches.

- batchdefects (for MES only):
    - returns the amount of units of scrap and good units at each step up to the last TrackOut, how many were processed in that step, how many were tested (if at all), the operator that entered the amounts to the client, shift and of remnant units in the Assembly plant (this is a portion of the good units that were left out to ship "standard reels"; for example if the total of good units after the Complete step are 11600 for a case C/D/E product with a type "R" reel, then 100 units will be left out of the total shipped to the client because the amount of standard reels in this case -a reel with 500 units- that returns a integer for the operation 11600/500 is 230 or 11500 units). This method can accept multiples batches.

- batchtestresults (for REPMES only):
    - returns the values for a tested perfomed on a batch, step, median, mean, standard deviation, operator that performed the test, date and the result of the test (PASS or FAIL). This method can accept multiples batches.


### Products

- processplan (for MES only):
    - returns information about the process plans assing to a product. Only if a product is active and has an active process plan data will be returned. The information returned is the person that created or modified a process plan, current version, old and new part type and the process plan(s) name(s). Information for multiple products can be requested.

- productattrib (for MES only):
    - returns attributes assign to a product. These are irrespective of the batch or step and are the standard, out-of-the-box attributes assing by Engineering; for batch attributes the batchattrib method would be prefered. The informtation returned is current version, person who created or modified the current version, the name of the attribute and its magnitude. Multiples products can be sent to this method.


### Equipment

- eqpattrib (for MES only):
    - returns attributes assign to equipments; also, who created or modified the current version of the equipment, the description, the current batch loaded into it, the current state (e.g. IDLE), current capacity, user that interacted with it and the step it is assign to. Multiple equipments can be query at the same time.


### Miscellaneous

- rejectcode (for MES only):
    - returns the rejects code for a specific step, their description and units. This method only accepts 1 value at a time and only accepts GET requests. The value search is encoded in the url, like so https://10.0.51.253:2000/rejectcode/S_ASO_Weld

<span style="font-weight:700;font-size:9px">
    (Dates follow the convention DD/MM/YYYY)
</span>

# Changes done on 12/06/2022
- Added a "landing page" that serves as instructive for developers about how the API works and what can it do.


# Changes done on 12/08/2022
- Added a misc method to search for the reject codes of a specific path.
- Added the explanation for that method on the landing page.
- Fix minor typos for some explanations


# Changes done on 01/05/2023
- Added a methods to manage buffers. Methods were created to update information about locations on the table FWCATNS_LOCATIONS, this methods are accesible through the "others" route. The methods are:
    - updatelocator: use to change information of locations and to change their status (able, disable, availabel, unavailable). This method needs 4 values for each JSON element: Location to update, batch (usually it will be either "INVALID" or NULL values) and Occupied and Capacity flag (that takes 0 or 1 values). It also needs an element that shows the user that is making the modifications, the image below shows an example, note that the number for the key of each element don't really matter, as they don't necessarily need to be numbers, also, the names for the keys inside each element ARE MANDATORY AND SHOULD NOT BE NAME IN ANY OTHER WAY.

    ![Alt text](img/peticion-PUT-locators.png "Example of how the JSON for the method updatelocator needs to be form")


    - createlocator: create a new entry on the FWCATNS_LOCATOR table. Is used when new locations need to be added to a particular buffer, this method needs the locator name and the buffer to it will be assign; we also need to specify the user that created the new locations.the image below shows an example, note that the number for the key of each element don't really matter, as they don't necessarily need to be numbers, also, the names for the keys inside each element ARE MANDATORY AND SHOULD NOT BE NAME IN ANY OTHER WAY.

        ![Alt text](img/peticion-POST-locators.png "Example of how the JSON for the method createlocator needs to be form")


    - availablelocators: returns the locations available in a particular buffer and the quantity of locations availables. The value search is encoded in the url, like so https://10.0.51.253:2000/availablelocators/RABUFFER


# Changes done on 02/01/2023
- changed the batchinfo to be a standard get method, so the value search could be in the URL, instead of sending a body.


# Changes done on 24/02/2023
- added a new method (getLocationInformation) that search information from the buffers depending in the user input. This not substitues the other buffer related method, because this one is more general in its usage and can manage different kind of petitions. This method have two mandatory parameter: buffer and status; buffer means which of the three buffers should it search in, status mean if it should return all locations that are created or only enable/disable. A third optional parameter is the initial and final locations. If a user wants to search for an specific range of locations, they change how the API response, like so

    ![Alt text](img/peticion-GET-locations-general.PNG "pseudocode explaining how the parameter of initial and final locations affects what the API returns.")


# Changes done on 13/03/2024
There are so many changes since the last commit, so we will group then with the following reason:
    - Changes to improve functionality and stability of the API.

The newest addition is the method batchrecipeinfo. This method searches information about the recipe assigned to a step for a batch, it returns:
    - PROCESSINGSTATUS.
    - STEPNAME.
    - PARAMETER_VALUE_STRING (or the value for that recipe).
This method can process only 1 batch at a time. Is a GET method.

We changed the response of some of the methods:
    - The additional message sent with some of the methods (like getBatchActualPosition) is not longer sent. It was counterproductive (And, honestly, unncecessary). So now, the message is only the information returned by the query.


# Changes done on 16/11/2024
- Added environment variables to the API: added two files (that are not commited to the repository for security reasons) one used during production and the other when debugging or modifying/adding features.
- With these environment varible I substituted the way SQL is used: values are read from the environmental variables and no longer from hard-coded values.
- Created a new model for the connection strings table on MySQL: this is used to retrieved the string for the Oracle connections, because after NodeJS was updated it was throwing an error about how the old way of connecting was doing it.
- Change all method to use two queries before executing the Oracle query: one query is for returning the credentials depending on whether or not the database to be used is REPSALPROD or MESSALPROD; the other, is to return the connection string for that database (depending of the use from the API other Oracle databases will be added using this same approach).
- Some fixes to security and stability.


# Changes done on 16/11/2024 BIS
- Modified package.json file: production and development env files were switch up, so for production it was using the development variable, and for development it was using production's.


# Changes done on 28/11/2024
- Began to add the documentation for the Factory Works API. This is a WIP right now, but some pages can be access, but with dummy information.
- Added a new method call getEntireXStatus; this method checks if the EntireX service is running or not by sending a request to its API. If the response from the EntireX API is a "true", then we respond with a "OK". For any other response we send the status code 503 (Service not available) and a message telling the user what is the status of the service.


# Changes done on 01/12/2024
- Added env variables for the certificate and certificate key file. This is for security reasons.
- Added a new env varible that tell the server if it's running in dev or prod mode; this is to know if it should use those files or not.


# Changes done on 01/12/2024 BIS
- Adjusments to variables in the app.js file, when running the server on a production environment some variables were not written/read correctly.


# Changes done on 01/27/2025
- Added a method (On the _others_ route) called `/getsoinfoentirex/:shopOrderNbr?` that returns some information about a Shop Order, that, as a bonus, can help us check whether or not EntireX is up.


# Changes done on 02/11/2025
- Modified the `getBatchActualPositionSingle` method from the mesprod route. IT is going to use to query lots from a web app, and they needed the current processing status of the searched lot, something that previously wasn't return by the method.
- added the line `app.use(cors())` (Line 29 on the app.js file) to avoid problems when consuming the API from localhost.


# Changes done on 03/20/2025
- Added a method to generate (`generatesessionjwt`) and validate (`verifyjwt`) JSON Web Tokens. These are POST methods. For the `generatesessionjwt`, the request body should be:

          {
            "UserID": "user",
            "UserName": "User Name",
            "UserPlant": "plant",
            "RequestAppName": "app-name"
          }


For `verifyjwt`, the request body should be:

          {
            "Token": "a-230plus-string-representing-the-generated-token"
          }


- As for now, the token is stored as a normal key-value pair on the localStorage of the browser; it should be imperative to try to store it on the dedicated cookieStorage as this should be treated as such, but the generation/validation of the token is complete and functional as expected.


# Changes done on 04/08/2025
- Added a method (`updatePressingProductTols`) to update tolerances for length, width and thickness for Pressing products, for this method a function to update records on tables on the different databases supported by this API was created and is called `updateValuesOnDB`. This is a PUT method, as such it should send a JSON as body of the request; for this method specifically, this JSON must be of the form:

          {
            "DESIGN_ANODE_LENGTH": value as decimal,
            "DESIGN_ANODE_WIDTH": value as decimal,
            "DESIGN_ANODE_THICKNESS": value as decimal,
            "MIN_ANODE_LENGTH": value as decimal,
            "MIN_ANODE_WIDTH": value as decimal,
            "MIN_ANODE_THICKNESS": value as decimal,
            "MAX_ANODE_LENGTH": value as decimal,
            "MAX_ANODE_WIDTH": value as decimal,
            "MAX_ANODE_THICKNESS": value as decimal,
            "LOW_LENGTH_TOL": value as decimal,
            "LOW_WIDTH_TOL": value as decimal,
            "LOW_THICK_TOL": value as decimal,
            "HIGH_LENGTH_TOL": value as decimal,
            "HIGH_WIDTH_TOL": value as decimal,
            "HIGH_THICK_TOL": value as decimal,
            "MODIFIEDBY": UserID on Factory Work,
            "PA_PART_TYPE": ProductName on Factory Work
          }

- Function `updateValuesOnDB` is table and database agnostic, meaning that it will work with any table so long as it already supported by the API. If a new table is to be supported the model should be created first (See file `activityportal-valid-users.js` to look at an example). Variable `databaseModel` let the function know which model should be use, again, this model should already exist on the API; `valuesToUpdate` is an JSON with all the fields that should be updated, the names of the keys should be the same as they are define on the table if they differ, an error would be thrown saying that the column(s) does not exists, the value should coincide with what is define on the table; `whereClauseValues` is another JSON with all the values that would appear on a WHERE clause in an standard SQL statement, what I said about key names and values for the other variable also apply here.

It goes without saying that this method does not have a limit of how many units (i.e. each JSON correspond of a single record, to avoid confusion I will called them "units") can be send on the request, this implies that the request will take longer to process when many records need to be updated. Adding a similar function to delete and create records is not out of the question.


# Changes done on 05/26/2025
- Added the `sendmail` method on the "others" route. This will be used to send mails using some information Stephen McDonagh told us on [this ticket](https://help.avx.com/a/tickets/809023?current_tab=details); by default, this method sends a notification to IT when a VB6 project used in Ceramics (e.g. LQPPI) is updated and a push has been perfom on it repository on Github.


# Changes done on 07/17/2025
- Added the `getPaProductForTols` method on the "others" route. This will be used to return all PA products that are available on a MySQL table called fw_extended_custom_values.pressing_dimensions_parameters; this will be primarily used on a web page (That is currently being develop) that will substitute the existing https://fwrulesapi.avxels.com/eng-activities/main-page/.
- Added the `getPaProductDimensions` method on the "others" route. This will be used to return tolerance limits and design values for all PA products that are available on a MySQL table called fw_extended_custom_values.pressing_dimensions_parameters; this will be primarily used on a web page (That is currently being develop) that will substitute the existing https://fwrulesapi.avxels.com/eng-activities/main-page/. Yes, is almost the same as the last entry.
- Added the `verifyIsRepoHasBeenModified` method on the "others" route. Uses a GitHub command to retrieve some information about the repository (You can check [this](https://docs.github.com/es/enterprise-cloud@latest/rest/quickstart?tool=curl&apiVersion=2022-11-28) to know about GitHub's API). We compare the value of a column on a database with the time the repository was last pushed to the GitHub, if the value of the DB is older than what the GitHub command returns then we do two things: first, update the vlue on the DB with the push time return by the command; second, send and email to various recipients to alert that a new version of the program is available and update if necessary.
- Added the `getCurrentWipLotsInPlant` method on the "mes" route, this was created to satisfy a request by Daniel Diaz. he told me that, for some reason, REPMES takes like 12 hours to update for some lots; since the information he needs is for a application that is critial to know what products are urgent on the shop floor and how much its on WIP they couldn't afford to wait that long. This method will returns all lots that are active or on hold for the plan that is send on the request. One important WHERE condition is that it will search for everything using a 12-month window (It uses ADD_MONTHS(CURRENT_DATE, -12)).


# Changes done on 12/11/2025
- Modified the `generatesessionjwt` method on the "others" route. The expiry time is now read from an environmental variable so it can be change easily at runtime without the need to modified the code; added a new element to the claims: UserGroups, this is used on the React version of the site https://fwrulesapi.avxels.com/eng-activities/main-page/ to get the roles assigned to a user and serves to do various checks on that application.
- Modified the `verifyjwt` method on the "others" route. Added a new element to the claims: UserGroups, this is to have the same values as when the JWT is generated.
- Added the `getFWUserRoles` method on the "others" route. This is a query to multiple tables on MES to get all the groups assigned to a user; this will be primarily used on a web page (That is currently being develop) that will substitute the existing https://fwrulesapi.avxels.com/eng-activities/main-page/.The method is a GET request and expects a parameter called "userid".
- Added the `getActiveStepsInPlant` method on the "mes" route. Gets all the steps active in a particular plant, with plant I mean Pressing And Sinter or Chemical Process and the value should be sent as "S_TMO_" for example on parameter "plantNickName"; right now the only plant supported by the query is: Pressing and Sinter, Chemical Process, Assembly and Conformal. This is used on the React version of the site https://fwrulesapi.avxels.com/eng-activities/main-page/.
- Added the `getWipLotsInStep` method on the "mes" route. Returns all lots that are either active or on hold in a particular step. This is used on the React version of the site https://fwrulesapi.avxels.com/eng-activities/main-page/. The parameter that the method expects is called "stepName", it can be the name of the step (e.g. S_ASO_TicketPrint) or the <i>nickname<i> of the plant (e.g. S_ASO_).
