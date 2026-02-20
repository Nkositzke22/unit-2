// 1. Create global map variable
var map; 

// Function to initialize the Leaflet map

function createMap(){ 
    // Initialize the map with center and zoom level
    map = L.map('map', {
        center: [20, 0],
        zoom: 2
    });

    // Add OpenStreetMap base tilelayer
    L.tileLayer('http://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);

    // Call getData to fetch and load GeoJSON features
    getData();
}

//Attach popups to each feature
function onEachFeature(feature, layer) {
    var popupContent = "";
    if (feature.properties) {
        // Loop through all properties in the GeoJSON attribute table
        for (var property in feature.properties) {
            popupContent += "<p>" + property + ": " + feature.properties[property] + "</p>";
        }
        layer.bindPopup(popupContent);
    }
}

//Function to retrieve GeoJSON data using fetch and add it to the map

function getData() {
    fetch("data/MegaCities.geojson")
        .then(function(response) {
            return response.json(); 
        })
        .then(function(json) {            
            // Define visual style for circle markers
            var geojsonMarkerOptions = {
                radius: 8,
                fillColor: "#ff7800",
                color: "#000",
                weight: 1,
                opacity: 1,
                fillOpacity: 0.8
            };

            // Create the GeoJSON layer using pointToLayer and onEachFeature
            L.geoJSON(json, {
                //Feature styling (circle markers)
                pointToLayer: function (feature, latlng) {
                    return L.circleMarker(latlng, geojsonMarkerOptions);
                },
                //Popups
                onEachFeature: onEachFeature
            }).addTo(map);
        });
}

//Wait for the DOM to fully load, then call the function
document.addEventListener('DOMContentLoaded', createMap);