// 1. Create a global variable for the map
var map; 

// 2. Function to calculate the proportional radius
// This ensures that the area of the circle is proportional to the number of fires in a given year
function calcPropRadius(attributeValue) {
    var scaleFactor = 0.01; 
    var area = attributeValue * scaleFactor;
    return Math.sqrt(area/Math.PI) * 2; 
}

// 3. Function to set the map
function createMap(){ 
    map = L.map('map', {
        center: [39.5, -98.35],
        zoom: 4
    });

    // Add the tileset (Alidade Smooth Dark)
    L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; Stadia Maps, &copy; OpenMapTiles, &copy; OpenStreetMap'
    }).addTo(map);

    // Load the data
    getData();
}

// 4. Function to update symbols when the slider moves
function updatePropSymbols(attribute) {
    map.eachLayer(function(layer) {
        // Check if the layer is a circle marker with the data we need
        if (layer.feature && layer.feature.properties[attribute]) {
            var props = layer.feature.properties;
            
            // Calculate and set the new radius
            var radius = calcPropRadius(props[attribute]);
            layer.setRadius(radius);

            // Update the popup with the new year's specific data
            var popupContent = "<p><b>State:</b> " + props.State + "</p>";
            // Splits the yearly column label and returns only the year number (2017_Fires -> "2017"; I realized too late that I made extra work for myself)
            var year = attribute.split("_")[0]; 
            popupContent += "<p><b>Fires in " + year + ":</b> " + props[attribute] + "</p>";
            layer.bindPopup(popupContent);
        }
    });
}

// 5. Function to create the slider/sequence controls
function createSequenceControls() {
    // Create the range slider container
    var slider = document.getElementById('slider');
    
    // Listen for slider movement
    slider.addEventListener('input', function() {
        var year = this.value; // Registers slider movement as input
        var attribute = year + "_Fires"; // Finds the corresponding column in the GeoJSON file
       
        
        // Update the symbols on the map
        updatePropSymbols(attribute);
        
        // Update the display label in the HTML
        document.getElementById('year-label').innerHTML = year;
    });
}

// 6. Function to grab Wildfires.geojson and add it to the map
function getData() {
    fetch("data/Wildfires.geojson")
        .then(function(response) {
            return response.json();
        })
        .then(function(json) {
            L.geoJSON(json, {
                pointToLayer: function (feature, latlng) {
                    var initialAttribute = "2017_Fires";
                    var attValue = Number(feature.properties[initialAttribute]);

                    // Create fire-colored markers
                    var marker = L.circleMarker(latlng, {
                        radius: calcPropRadius(attValue),
                        fillColor: "#ff7800",
                        color: "#000",
                        weight: 1,
                        fillOpacity: 0.8
                    });

                    // Bind the popup when the map loads for instant interactivity
                    var popupContent = "<p><b>State:</b> " + feature.properties.State + "</p>";
                    popupContent += "<p><b>Fires in 2017:</b> " + attValue + "</p>";
                    marker.bindPopup(popupContent);

                    return marker;
                }
            }).addTo(map);

            createSequenceControls();
        });
}


// Start the map when the page loads
document.addEventListener('DOMContentLoaded', createMap);