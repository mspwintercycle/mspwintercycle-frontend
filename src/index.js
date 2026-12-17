"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
exports.__esModule = true;
var facilmap_client_1 = require("facilmap-client");
var turf = require("@turf/turf");
// Facilmap stuff
// User sandbox map
var client = new facilmap_client_1["default"]("https://facilmap.org/");
// TOOD: marker events dont work without setting the bbox. See github issue I submitted
client.on("marker", function (markerData) {
    console.log("Marker just changed.");
    console.log(markerData.id, markerData.name);
    console.log("Printing client markers now: ");
    console.log(client.markers);
});
// this is kind of bad coding practice, but fuck it. the type IDs will 
// probably never change. Just change the type id manually, everything else
// is the same between the sandbox map and the master map. This map is populated
// when the "Get started" button is pressed.
var idMap = new Map();
var COND_TEXT_ID = "condText";
var COND_DROP_ID = "condDrop";
var LINE_DIV_ID = "lineformdiv";
var FORM_ID = "lineform";
var FULL_VAL = "full";
var PARTIAL_VAL = "partial";
var UNPLOWED_VAL = "noplow";
var NEWMAP_ID = "createmap";
var NEWMAPDIV_ID = "usermap";
// TODO!!!! ADD A LEGEND ON THIS PAGE
var FULLYPLOWED_COLOR = "0af907";
var PARTPLOWED_COLOR = "fb8056";
var UNPLOWED_COLOR = "fdfd0b";
var colorMap = new Map([[FULL_VAL, FULLYPLOWED_COLOR], [PARTIAL_VAL, PARTPLOWED_COLOR], [UNPLOWED_VAL, UNPLOWED_COLOR]]);
// How many lines have the user has added
var lineNum = 0;
// heartbeat timer id
var timerId = -1;
// Has the user already created a map
var mapCreated = false;
// map IDs
var serverReadId = "";
var serverWriteId = "";
var serverAdminId = "";
// lines inside of the bbox of the master client
var nearbyMasterLines = [];
// The line of the bbox for the user's map. Since the route could be made 
// of multiple lines, make this an array.
var nearbyUserLines = [];
var createTimer = function (callback, delay) {
    return function () { return setInterval(callback, delay); };
};
var heartbeatTimer = createTimer(function heartbeat() {
    return __awaiter(this, void 0, void 0, function () {
        var response, err_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    return [4 /*yield*/, fetch("https://mspwintercycle-server-production.up.railway.app/mapcreate/heartbeat", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ timestamp: Date.now(), adminId: serverAdminId })
                        })];
                case 1:
                    response = _a.sent();
                    if (!response.ok) {
                        console.error("Session expired or server unreachable");
                    }
                    return [3 /*break*/, 3];
                case 2:
                    err_1 = _a.sent();
                    console.error("Network error during heartbeat:", err_1);
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    });
}, 5000);
// Display a new map
var mapbutton = document.getElementById(NEWMAP_ID);
mapbutton.addEventListener("click", function (event) {
    return __awaiter(this, void 0, void 0, function () {
        var iframelist, response, data, defaultview, routetype, hazardtype, _i, _a, type, routeWithId, viewWithId, mapiframe, mapdiv;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    iframelist = document.getElementsByTagName("iframe");
                    if (mapCreated || iframelist.length != 0) {
                        return [2 /*return*/];
                    }
                    return [4 /*yield*/, fetch("https://mspwintercycle-server-production.up.railway.app/mapcreate")];
                case 1:
                    response = _b.sent();
                    if (!response.ok) {
                        throw new Error("HTTP error! Status: ".concat(response.status));
                    }
                    return [4 /*yield*/, response.json()];
                case 2:
                    data = _b.sent();
                    // console.log(data);
                    serverReadId = data.readMapId;
                    serverWriteId = data.writeMapId;
                    serverAdminId = data.adminMapId;
                    return [4 /*yield*/, client.createPad({ id: serverReadId, writeId: serverWriteId, adminId: serverAdminId })];
                case 3:
                    _b.sent();
                    defaultview = {
                        baseLayer: "OCyc", bottom: 44.900269, filter: null,
                        id: 0, idx: 0, layers: [], left: -93.393913, name: "default",
                        padId: serverReadId, right: -93.064323, top: 45.012268
                    };
                    routetype = {
                        "fields": [
                            {
                                "name": "Description",
                                "type": "textarea"
                            }
                        ],
                        "id": 0,
                        "name": "Route",
                        "type": "line",
                        "idx": 0,
                        "defaultColour": "0000ff",
                        "colourFixed": false,
                        "defaultSize": 30,
                        "sizeFixed": false,
                        "defaultShape": "",
                        "shapeFixed": false,
                        "defaultWidth": 4,
                        "widthFixed": false,
                        "defaultStroke": "",
                        "strokeFixed": false,
                        "defaultMode": "bicycle",
                        "modeFixed": false,
                        "showInLegend": false,
                        "defaultSymbol": "",
                        "symbolFixed": false,
                        "padId": serverReadId
                    };
                    hazardtype = {
                        "fields": [
                            {
                                "name": "Description",
                                "type": "textarea"
                            }
                        ],
                        "id": 0,
                        "name": "Hazard",
                        "type": "marker",
                        "idx": 1,
                        "defaultColour": "ff0000",
                        "colourFixed": false,
                        "defaultSize": 30,
                        "sizeFixed": false,
                        "defaultShape": "",
                        "shapeFixed": false,
                        "defaultWidth": 4,
                        "widthFixed": false,
                        "defaultStroke": "",
                        "strokeFixed": false,
                        "defaultMode": "",
                        "modeFixed": false,
                        "showInLegend": false,
                        "defaultSymbol": "",
                        "symbolFixed": false,
                        "padId": serverReadId
                    };
                    _i = 0, _a = Object.values(client.types);
                    _b.label = 4;
                case 4:
                    if (!(_i < _a.length)) return [3 /*break*/, 7];
                    type = _a[_i];
                    // console.log("Deleting type");
                    return [4 /*yield*/, client.deleteType({ id: type.id })];
                case 5:
                    // console.log("Deleting type");
                    _b.sent();
                    _b.label = 6;
                case 6:
                    _i++;
                    return [3 /*break*/, 4];
                case 7: return [4 /*yield*/, client.addType(routetype)];
                case 8:
                    routeWithId = _b.sent();
                    // TODO: Add form for hazards.
                    // const hazardWithId = await client.addType(hazardtype);
                    // idMap.set(hazardWithId.id, 37632);
                    idMap.set(routeWithId.id, 37631);
                    return [4 /*yield*/, client.addView(defaultview)];
                case 9:
                    viewWithId = _b.sent();
                    // update the default view
                    return [4 /*yield*/, client.editPad({ adminId: serverAdminId, id: serverReadId, defaultViewId: viewWithId.id })];
                case 10:
                    // update the default view
                    _b.sent();
                    mapiframe = document.createElement("iframe");
                    mapiframe.style = "height: 500px; width: 100%; border: none;";
                    mapiframe.src = "https://facilmap.org/".concat(serverAdminId);
                    mapiframe.setAttribute("interactive", "true");
                    mapdiv = document.getElementById(NEWMAPDIV_ID);
                    mapdiv === null || mapdiv === void 0 ? void 0 : mapdiv.appendChild(mapiframe);
                    // start heartbeat timer so when the user leaves, we can delete the map from facilmap server
                    timerId = heartbeatTimer();
                    return [2 /*return*/];
            }
        });
    });
});
// function to see if new line intersects with any others
function checkLine(line) {
    console.log("line we passed in:", line);
    var allOverlaps = [];
    // TODO this is probably an expensive call
    var coords = line.trackPoints.sort(function (tp1, tp2) { return tp1.idx - tp2.idx; });
    console.log("coords", coords);
    // convert to turf js format
    var latLongArray = coords.map(function (id) { return [id.lon, id.lat]; });
    var geoLine = turf.lineString(latLongArray);
    // Loop through the lines in the bbox we got earlier from the event.
    for (var _i = 0, nearbyMasterLines_1 = nearbyMasterLines; _i < nearbyMasterLines_1.length; _i++) {
        var masterLine = nearbyMasterLines_1[_i];
        var masterCoords = masterLine.trackPoints.sort(function (tp1, tp2) { return tp1.idx - tp2.idx; });
        console.log("mastercoords", masterCoords);
        var masterArray = masterCoords.map(function (id) { return [id.lon, id.lat]; });
        var masterGeoLine = turf.lineString(masterArray);
        var overlaps = turf.lineOverlap(geoLine, masterGeoLine, { tolerance: 0 });
        allOverlaps.push(overlaps);
    }
    console.log("all overlaps:", allOverlaps);
}
// Submit event for line form
var lineform = document.getElementById(FORM_ID);
lineform.addEventListener("submit", function (event) {
    return __awaiter(this, void 0, void 0, function () {
        var lineForms, _i, lineForms_1, form, matches, formid, descriptionNode, selectNode, description, selectedCond, lineClient, gpxString, response;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    // there are no lines
                    if (lineNum == 0) {
                        return [2 /*return*/];
                    }
                    event.preventDefault(); // Prevent page reload
                    lineForms = document.querySelectorAll("[id^=\"".concat(LINE_DIV_ID, "\"]"));
                    _i = 0, lineForms_1 = lineForms;
                    _a.label = 1;
                case 1:
                    if (!(_i < lineForms_1.length)) return [3 /*break*/, 5];
                    form = lineForms_1[_i];
                    matches = form.id.match(/(\d+)/);
                    if (matches === null) {
                        console.error("Programming error: form ID does not contain a number.");
                        return [2 /*return*/];
                    }
                    formid = Number(matches[0]);
                    descriptionNode = document.getElementById(COND_TEXT_ID + formid);
                    selectNode = document.getElementById(COND_DROP_ID + formid);
                    description = descriptionNode.value;
                    selectedCond = selectNode.options[selectNode.selectedIndex].text;
                    lineClient = client.lines[formid];
                    return [4 /*yield*/, client.exportLine({ id: formid, format: "gpx-trk" })];
                case 2:
                    gpxString = _a.sent();
                    return [4 /*yield*/, fetch("https://mspwintercycle-server-production.up.railway.app/submitroute", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ gpx: gpxString, desc: description, condition: selectedCond })
                        })];
                case 3:
                    response = _a.sent();
                    if (!response.ok) {
                        console.error("Failed to submit");
                    }
                    // update the bbox, this should fire a bunch of events for linedata in the area.
                    // Delete this line from the sandbox map since it was successfully added to the master.
                    client.deleteLine({ id: lineClient.id });
                    _a.label = 4;
                case 4:
                    _i++;
                    return [3 /*break*/, 1];
                case 5:
                    clearInterval(timerId);
                    return [2 /*return*/];
            }
        });
    });
});
function createForm(lineId) {
    var _a;
    var newDiv = document.createElement("div");
    newDiv.id = LINE_DIV_ID + lineId;
    // Create label for line number
    var lineNumText = document.createElement("strong");
    lineNumText.textContent = "Line " + lineNum;
    // Create description field
    var conditionLabel = document.createElement("label");
    conditionLabel.textContent = "Description of trail conditions";
    var conditionInput = document.createElement("textarea");
    conditionInput.name = "condition";
    conditionInput.required = true;
    conditionInput.id = COND_TEXT_ID + lineId;
    // Create condition dropdown
    var dropLabel = document.createElement("label");
    dropLabel.textContent = "Plowing status";
    var conditions = [
        { value: FULL_VAL, text: "Fully plowed" },
        { value: PARTIAL_VAL, text: "Partially plowed" },
        { value: UNPLOWED_VAL, text: "Unplowed" }
    ];
    var dropDown = document.createElement("select");
    conditions.forEach(function (condition) {
        var option = document.createElement("option");
        option.value = condition.value;
        option.textContent = condition.text;
        dropDown.appendChild(option);
    });
    dropDown.id = COND_DROP_ID + lineId;
    // Attach to form
    newDiv.append(lineNumText, document.createElement("br"), conditionLabel, document.createElement("br"), conditionInput, document.createElement("br"), dropLabel, document.createElement("br"), dropDown, document.createElement("br"));
    var dynamicform = document.getElementById(FORM_ID);
    (_a = dynamicform === null || dynamicform === void 0 ? void 0 : dynamicform.lastElementChild) === null || _a === void 0 ? void 0 : _a.before(newDiv);
}
;
client.on("line", function (lineData) {
    lineNum = lineNum + 1;
    // console.log("Line just changed.", lineData, lineNum, client.lines);
    client.updateBbox({ top: lineData.top, bottom: lineData.bottom, left: lineData.left, right: lineData.right, zoom: 1 });
    createForm(lineData.id);
});
client.on("deleteLine", function (lineData) {
    // console.log("Line just deleted.", lineData);
    // we now want to hide the form we just created.
    var formdiv = document.getElementById(FORM_ID);
    var lineform = document.getElementById(LINE_DIV_ID + lineData.id);
    if (lineform === null) {
        console.error("Line that was just deleted has no associated form. Move on.");
        return;
    }
    formdiv === null || formdiv === void 0 ? void 0 : formdiv.removeChild(lineform);
});
// masterClient.on("linePoints", (lineData) => {
//     nearbyMasterLines.push(lineData);
// });
// client.on("linePoints", (lineData) => {
//     nearbyUserLines.push(lineData);
// });
