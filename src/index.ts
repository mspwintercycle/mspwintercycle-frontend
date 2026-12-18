import Client from "facilmap-client";
import { LineWithTrackPoints } from "facilmap-client";
import { View } from "facilmap-types";
import { Type } from "facilmap-types";
import * as turf from "@turf/turf";
import { LinePointsEvent } from "facilmap-types";

// Facilmap stuff

// User sandbox map
const client = new Client("https://facilmap.org/");

// TOOD: marker events dont work without setting the bbox. See github issue I submitted
client.on("marker", (markerData) => {
    console.log("Marker just changed.");
    console.log(markerData.id, markerData.name);
    console.log("Printing client markers now: ");
    console.log(client.markers);
});

// this is kind of bad coding practice, but fuck it. the type IDs will 
// probably never change. Just change the type id manually, everything else
// is the same between the sandbox map and the master map. This map is populated
// when the "Get started" button is pressed.
let idMap = new Map<number, number>();
const COND_TEXT_ID = "condText";
const COND_DROP_ID = "condDrop";
const LINE_DIV_ID = "lineformdiv";
const FORM_ID = "lineform";
const FULL_VAL = "full";
const PARTIAL_VAL = "partial";
const UNPLOWED_VAL = "noplow";
const NEWMAP_ID = "createmap";
const NEWMAPDIV_ID = "usermap";
const SUCCESS_ID = "submitsuccess";

// TODO!!!! ADD A LEGEND ON THIS PAGE
const FULLYPLOWED_COLOR = "0af907";
const PARTPLOWED_COLOR = "fb8056";
const UNPLOWED_COLOR = "fdfd0b";

const colorMap = new Map<string, string>([[FULL_VAL, FULLYPLOWED_COLOR], [PARTIAL_VAL, PARTPLOWED_COLOR], [UNPLOWED_VAL, UNPLOWED_COLOR]]);

// How many lines have the user has added
let lineNum = 0;

// heartbeat timer id
let timerId: number = -1;

// Has the user already created a map
let mapCreated = false;

// map IDs
let serverReadId = "";
let serverWriteId = "";
let serverAdminId = "";

// lines inside of the bbox of the master client
let nearbyMasterLines: LinePointsEvent[] = [];

// The line of the bbox for the user's map. Since the route could be made 
// of multiple lines, make this an array.
let nearbyUserLines: LinePointsEvent[] = [];

const createTimer = (callback: Function, delay: number) => {
    return () => setInterval(callback, delay);
};

const heartbeatTimer = createTimer(async function heartbeat() {
    // console.log("Heartbeat");
    try {
        const response = await fetch("https://mspwintercycle-server-production.up.railway.app/mapcreate/heartbeat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ timestamp: Date.now(), adminId: serverAdminId }),
        });

        if (!response.ok) {
            console.error("Session expired or server unreachable");
        }
    } catch (err) {
        console.error("Network error during heartbeat:", err);
    }
}, 5000);

// Display a new map
const mapbutton = document.getElementById(NEWMAP_ID) as HTMLButtonElement;
const lineform = document.getElementById(FORM_ID) as HTMLFormElement;
// Get the button that opens the modal
const instructionsBtn = document.getElementById("myBtn") as HTMLButtonElement;
// Hide the submit button until a map is created.
lineform.hidden = true;
mapbutton.addEventListener("click", async function (event) {
    // Don't make a new map if we already did
    const iframelist = document.getElementsByTagName("iframe");
    if (mapCreated || iframelist.length != 0) {
        return;
    }

    const response = await fetch("https://mspwintercycle-server-production.up.railway.app/mapcreate");
    if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
    }
    const data = await response.json();
    // console.log(data);

    serverReadId = data.readMapId;
    serverWriteId = data.writeMapId;
    serverAdminId = data.adminMapId;

    await client.createPad({ id: serverReadId, writeId: serverWriteId, adminId: serverAdminId });
    // TODO: Markers
    // update bbox so we get events for new markers.
    // await client.updateBbox({bottom: 44.902454, left: -93.388428, right: -93.05883, top: 45.014454, zoom: 20});

    // Make default view for this map
    const defaultview: View = {
        baseLayer: "OCyc", bottom: 44.900269, filter: null,
        id: 0, idx: 0, layers: [], left: -93.393913, name: "default",
        padId: serverReadId, right: -93.064323, top: 45.012268
    };
    const routetype: Type = {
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

    const hazardtype: Type = {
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

    // delete existing types
    for (const type of Object.values(client.types)) {
        // console.log("Deleting type");
        await client.deleteType({ id: type.id });
    }

    const routeWithId = await client.addType(routetype);
    // TODO: Add form for hazards.
    // const hazardWithId = await client.addType(hazardtype);
    // idMap.set(hazardWithId.id, 37632);
    idMap.set(routeWithId.id, 37631);
    const viewWithId = await client.addView(defaultview);

    // update the default view
    await client.editPad({ adminId: serverAdminId, id: serverReadId, defaultViewId: viewWithId.id });

    // create iframe
    const mapiframe = document.createElement("iframe");
    mapiframe.style = "height: 95%; width: 95%; border: none; margin: 0 auto; display: block;";
    mapiframe.src = `https://facilmap.org/${serverAdminId}`;
    mapiframe.setAttribute("interactive", "true");

    const mapdiv = document.getElementById(NEWMAPDIV_ID);
    mapdiv?.appendChild(mapiframe);

    // start heartbeat timer so when the user leaves, we can delete the map from facilmap server
    timerId = heartbeatTimer();

    // show the submit button now because the user made the map.
    lineform.hidden = false;
});

// function to see if new line intersects with any others
function checkLine(line: LinePointsEvent) {
    console.log("line we passed in:", line);
    let allOverlaps = [];

    // TODO this is probably an expensive call
    const coords = line.trackPoints.sort((tp1, tp2) => tp1.idx - tp2.idx);
    console.log("coords", coords);
    // convert to turf js format
    const latLongArray = coords.map((id) => [id.lon, id.lat]);
    const geoLine = turf.lineString(latLongArray);
    // Loop through the lines in the bbox we got earlier from the event.
    for (const masterLine of nearbyMasterLines) {
        const masterCoords = masterLine.trackPoints.sort((tp1, tp2) => tp1.idx - tp2.idx);
        console.log("mastercoords", masterCoords);
        const masterArray = masterCoords.map((id) => [id.lon, id.lat]);
        const masterGeoLine = turf.lineString(masterArray);
        const overlaps = turf.lineOverlap(geoLine, masterGeoLine, { tolerance: 0 });
        allOverlaps.push(overlaps);
    }

    console.log("all overlaps:", allOverlaps);
}

// Submit event for line form
lineform.addEventListener("submit", async function (event) {
    // there are no lines
    if (lineNum == 0) {
        return;
    }
    event.preventDefault(); // Prevent page reload

    let success: boolean = true;

    // Loop through all the forms that currently exist
    const lineForms = document.querySelectorAll(`[id^="${LINE_DIV_ID}"]`);
    for (const form of lineForms) {
        // extract the num at the end            
        const matches = form.id.match(/(\d+)/);
        if (matches === null) {
            console.error("Programming error: form ID does not contain a number.");
            return;
        }
        const formid = Number(matches[0]);
        const descriptionNode = document.getElementById(COND_TEXT_ID + formid) as HTMLTextAreaElement;
        const selectNode = document.getElementById(COND_DROP_ID + formid) as HTMLSelectElement;

        const description = descriptionNode.value;
        const selectedCond = selectNode.options[selectNode.selectedIndex].text;

        // Make a line object without the trackpoints because addLine breaks when you include them.
        const lineClient: LineWithTrackPoints = client.lines[formid];
        // Update user map bbox with the bbox of the line we just created so we can get its trackpoints.
        // await client.updateBbox({ bottom: lineClient.bottom, top: lineClient.top, left: lineClient.left, right: lineClient.right, zoom: 20 });
        // const { trackPoints, ...line } = lineClient;

        // Add the line, with a hard coded typeId between the two maps.
        // const newId = idMap.get(line.typeId) as number;
        // line.typeId = newId;
        // line.data = { Description: description };
        // line.colour = colorMap.get(selectedCond) as string;
        const gpxString = await client.exportLine({ id: formid, format: "gpx-trk" });
        const response = await fetch("https://mspwintercycle-server-production.up.railway.app/submitroute", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ gpx: gpxString, desc: description, condition: selectedCond }),
        });

        if (!response.ok) {
            console.error("Failed to submit");
            success = false;
        }
        // update the bbox, this should fire a bunch of events for linedata in the area.
        // Delete this line from the sandbox map since it was successfully added to the master.
        client.deleteLine({ id: lineClient.id });
    }

    const successdiv = document.getElementById(SUCCESS_ID);
    instructionsBtn?.scrollIntoView();
    const successtext = document.createElement("h2");
    if (success) {
        successtext.textContent = "Success!";
    } else {
        successtext.textContent = "FAIL! Please contact mspwintercycle@gmail.com";
    }

    successdiv?.appendChild(successtext);

    clearInterval(timerId);

});

function createForm(lineId: number) {
    const newDiv = document.createElement("div");
    newDiv.id = LINE_DIV_ID + lineId;

    // Create label for line number
    const lineNumText = document.createElement("strong");
    lineNumText.textContent = "Line " + lineNum;

    // Create description field
    const conditionLabel = document.createElement("label");
    conditionLabel.textContent = "Description of trail conditions";
    const conditionInput = document.createElement("textarea");
    conditionInput.name = "condition";
    conditionInput.required = true;
    conditionInput.id = COND_TEXT_ID + lineId;

    // Create condition dropdown
    const dropLabel = document.createElement("label");
    dropLabel.textContent = "Plowing status";
    const conditions = [
        { value: FULL_VAL, text: "Fully plowed" },
        { value: PARTIAL_VAL, text: "Partially plowed" },
        { value: UNPLOWED_VAL, text: "Unplowed" }
    ];
    const dropDown = document.createElement("select");
    conditions.forEach(condition => {
        const option = document.createElement("option");
        option.value = condition.value;
        option.textContent = condition.text;
        dropDown.appendChild(option);
    });
    dropDown.id = COND_DROP_ID + lineId;

    // Attach to form
    newDiv.append(
        lineNumText, document.createElement("br"),
        conditionLabel, document.createElement("br"),
        conditionInput, document.createElement("br"),
        dropLabel, document.createElement("br"),
        dropDown, document.createElement("br")
    );

    const dynamicform = document.getElementById(FORM_ID);
    dynamicform?.lastElementChild?.before(newDiv);
};


client.on("line", (lineData) => {
    // Loop through all the forms that currently exist
    const lineForms = document.querySelectorAll(`[id^="${LINE_DIV_ID}"]`);
    for (const form of lineForms) {
        const matches = form.id.match(/(\d+)/);
        if (matches === null) {
            console.error("Programming error: form ID does not contain a number.");
            return;
        }
        const existingid = Number(matches[0]);
        if (lineData.id === existingid) {
            console.log("Identical line was just added. Do nothing.");
            return;
        }
    }
    lineNum = lineNum + 1;
    // console.log("Line just changed.", lineData, lineNum, client.lines);
    client.updateBbox({ top: lineData.top, bottom: lineData.bottom, left: lineData.left, right: lineData.right, zoom: 1 });
    createForm(lineData.id);
});

client.on("deleteLine", (lineData) => {
    // console.log("Line just deleted.", lineData);
    // we now want to hide the form we just created.
    const formdiv = document.getElementById(FORM_ID);
    const lineform = document.getElementById(LINE_DIV_ID + lineData.id);
    if (lineform === null) {
        console.error("Line that was just deleted has no associated form. Move on.");
        return;
    }
    formdiv?.removeChild(lineform);
});

// masterClient.on("linePoints", (lineData) => {
//     nearbyMasterLines.push(lineData);
// });

// client.on("linePoints", (lineData) => {
//     nearbyUserLines.push(lineData);
// });

// MODAL WINDOW
const modal = document.getElementById("myModal") as HTMLDivElement;

// Get the <span> element that closes the modal
const close = document.getElementsByClassName("close")[0] as HTMLSpanElement;

const desktop = document.getElementsByClassName("desktop")[0] as HTMLSpanElement;
const mobile = document.getElementsByClassName("mobile")[0] as HTMLSpanElement;
const video = document.getElementsByClassName("sample-webm")[0] as HTMLVideoElement;

// When the user clicks the button, open the modal 
instructionsBtn.onclick = function () {
    modal.style.display = "block";
}

// When the user clicks on <span> (x), close the modal
close.onclick = function () {
    modal.style.display = "none";
}

// When the user clicks anywhere outside of the modal, close it
window.onclick = function (event) {
    if (event.target == modal) {
        modal.style.display = "none";
    }
}

let desktopShowing = true;
desktop.classList.toggle("clicked");

desktop.onclick = function () {
    video.src = "images/desktop.webm";
    if (!desktopShowing) {
        desktop.classList.toggle("clicked");
        mobile.classList.toggle("clicked");
        desktopShowing = true;
    }
};

mobile.onclick = function () {
    video.src = "images/mobile.webm";
    if (desktopShowing) {
        desktop.classList.toggle("clicked");
        mobile.classList.toggle("clicked");
        desktopShowing = false;
    }    
};