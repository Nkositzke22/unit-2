// 1. Create a global variable for the map
var map; 

// And a variable to hold values (for the legend)
var dataStats = {};

// Create global variables for the data chart and statewide data
var fireChart; 
var stateTotals = []; 

// 2. Function to calculate the proportional radius
function calcPropRadius(attributeValue) {
    // Adjusted scaleFactor so circles are visible 
    var scaleFactor = 25; 
    var area = attributeValue * scaleFactor;
    var radius = Math.sqrt(area/Math.PI) * 2; 

    // Make sure that even a 0-numbered circle shows up
    return radius > 0 ? radius : 2;
}

// 3. Refactored popup function to build the popup content string
function createPopupContent(props, attribute) {
    var content = "<p><b>County:</b> " + props.County + "</p>";
    content += "<p><b>Fires in " + attribute + ":</b> " + props[attribute] + "</p>";
    return content;
}

// 4. Function to set the map
function createMap(){ 
    map = L.map('map', {
        center: [44.8, -89.7], // Centered on Wisconsin
        zoom: 6.5
    });

    // Add the tileset (Alidade Smooth Dark)
    L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; Stadia Maps, &copy; OpenMapTiles, &copy; OpenStreetMap'
    }).addTo(map);

    // Load the data
    getData();
}

// 5. Build an attributes array from the data
function processData(data){
    //Empty array to hold attributes
    var attributes = [];

    //Properties of the first feature in the dataset
    var properties = data.features[0].properties;

    //Push each attribute name into attributes array
    for (var attribute in properties){
        // Only take attributes that are months (filter out county and coordinates)
        if (attribute !== "County" && attribute !== "INTPTLAT" && attribute !== "INTPTLONG"){
            attributes.push(attribute);
        };
    };

    return attributes;
};

// 6. Resize proportional symbols according to new attribute values
function updatePropSymbols(attribute) {

        // Make the temporal legend work
        document.querySelector('span.year').innerHTML = attribute;   

    map.eachLayer(function(layer) {
        // Check for the attribute (internet said to use !== undefined so '0' fires still show up)
        if (layer.feature && layer.feature.properties[attribute] !== undefined) {
            // Access feature properties
            var props = layer.feature.properties;
            
            // Update each feature's radius based on new attribute values
            var radius = calcPropRadius(props[attribute]);
            layer.setRadius(radius);

            // Update the popup content 
            var popupContent = createPopupContent(props, attribute);
            
            // Update popup content and offset
            var popup = layer.getPopup();            
            popup.setContent(popupContent).update();
            popup.options.offset = new L.Point(0, -radius);
        } 
    });
}

// 7. Create new sequence controls
function createSequenceControls(attributes) {   
    var SequenceControl = L.Control.extend({
        options: {
            position: 'bottomleft'
        },

        onAdd: function () {
            // Create the control container div object
            var container = L.DomUtil.create('div', 'sequence-control-container');

            // Add the slider, buttons, and label to the container 
            container.insertAdjacentHTML('beforeend', "<input class='range-slider' type='range'></input>");
            container.insertAdjacentHTML('beforeend', '<button class="step" id="reverse">Reverse</button>');
            container.insertAdjacentHTML('beforeend', '<button class="step" id="forward">Forward</button>');

            //Stop the map from zooming in when the mouse is clicked repeatedly on the slider buttons
            L.DomEvent.disableClickPropagation(container);

            // Set the slider settings
            var slider = container.querySelector(".range-slider");
            slider.max = attributes.length -1; 
            slider.min = 0;
            slider.value = 0;
            slider.step = 1;

            // Add click listeners for buttons
            container.querySelectorAll('.step').forEach(function(step){
                step.addEventListener("click", function(){
                    var index = slider.value; // use our slider variable

                    if (step.id == 'forward'){
                        index++;
                        index = index > attributes.length -1 ? 0 : index;
                    } else if (step.id == 'reverse'){
                        index--;
                        index = index < 0 ? attributes.length - 1 : index;
                    };

                    slider.value = index;
                    updatePropSymbols(attributes[index]);
                });
            });

            // Add input listener for slider
            slider.addEventListener('input', function() {
                var index = this.value;
                updatePropSymbols(attributes[index]);
            });

            // Return the container to Leaflet
            return container;
        }
    });

    // Add the new control to the map
    map.addControl(new SequenceControl());
}

//8. Create the dynamic legend
function createLegend(attributes) {
    var LegendControl = L.Control.extend({
        options: {
            position: 'bottomright'
        },

        onAdd: function() {
            var container = L.DomUtil.create('div', 'legend-control-container');

            // Create a title for the legend
            container.insertAdjacentHTML('beforeend', '<p class="temporalLegend">Fires in <span class="year">' + attributes[0] + '</span></p>');

            // Build the SVG code string
            var svg = '<svg id="attribute-legend" width="160px" height="80px">';

            // Create 3 circles using the min, max, and mean data
            var circles = ["max", "mean", "min"];

            // Here we grab the values for the circles calculation
            for (var i = 0; i < circles.length; i++) {
                var radius = calcPropRadius(dataStats[circles[i]]);
                var cy = 70 - radius; // Makes sure that the circles are all nested and link at the bottom

                // Now we add the colored and sized circle to the SVG string
                svg += '<circle class="legend-circle" id="' + circles[i] + 
                       '" r="' + radius + '" cy="' + cy + 
                       '" fill="#ff7800" fill-opacity="0.8" stroke="#000" cx="40"/>';

                // Create a vertical position for the labels
                var textY = i * 20 + 20;            
                svg += '<text id="' + circles[i] + '-text" x="75" y="' + textY + '">' + 
                       Math.round(dataStats[circles[i]] * 100) / 100 + " fires" + '</text>';
            }

            svg += "</svg>";
            container.insertAdjacentHTML('beforeend', svg);

            return container;
        }
    });
    map.addControl(new LegendControl());
}

// 9. Function to convert markers to circle markers 
function pointToLayer(feature, latlng, attributes){
    //Assign the current attribute based on the first index of the attributes array (# of fires)
    var attribute = attributes[0];
    var attValue = Number(feature.properties[attribute]);

    var marker = L.circleMarker(latlng, {
        radius: calcPropRadius(attValue),
        fillColor: "#ff7800",
        color: "#000",
        weight: 1,
        fillOpacity: 0.8
    });

    // Bind the popup with initial offset 
    var popupContent = createPopupContent(feature.properties, attribute);
    marker.bindPopup(popupContent, {
        offset: new L.Point(0, -marker.options.radius)
    });

    // Add a click listener to update the data chart chart for a specific county
    marker.on('click', function() {
        var props = feature.properties;
        var countyData = [];

        // Extract the 11 month values for this specific county
        attributes.forEach(function(month) {
            countyData.push(props[month]);
        });

        // Swap the data in the chart and update it after click
        fireChart.data.datasets[0].data = countyData;
        fireChart.data.datasets[0].label = 'Fires in ' + props.County + ' County';
        fireChart.update();
    });

    return marker;
}

// 10. Function to calculate data that I can use for the dynamic legend
function calcStats(data) {
    var allValues = [];
    // Create container to store monthly wildfire sums
    var monthlySums = {}; 

    for (var county of data.features) {
        for (var attribute in county.properties) {
            //  Filter out non-month attributes to prevent excess data from crashing the script
            if (attribute !== "County" && attribute !== "INTPTLAT" && attribute !== "INTPTLONG") {
                var value = Number(county.properties[attribute]); // Gemini: Ensure it is a number
                
                // Only push if the value is a number
                if (!isNaN(value)) { 
                    allValues.push(value);

                    // Sum up wildfire totals for each month across all counties
                    if (!monthlySums[attribute]) { monthlySums[attribute] = 0; }
                    monthlySums[attribute] += value;
                } 
            }
        }
    }

    // Store statewide fire totals in the global array for the data chart
    stateTotals = Object.values(monthlySums);

    // Store stats in our global object
    dataStats.min = Math.min(...allValues);
    dataStats.max = Math.max(...allValues);
    var sum = allValues.reduce(function(a, b) { return a + b; });
    dataStats.mean = sum / allValues.length;
}

// Function to initialize the Chart.js (data chart) visualization
function createChart(attributes) {
    var ctx = document.getElementById('fireChart').getContext('2d');
    
    fireChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: attributes, 
            datasets: [{
                label: 'Total Fires in Wisconsin',
                data: stateTotals,
                borderColor: '#ff7800', 
                backgroundColor: 'rgba(255, 120, 0, 0.2)',
                fill: true,
                tension: 0.3 
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });

    // Create click listener for the chart's reset button to return to the statewide view
    document.getElementById('reset-chart').addEventListener('click', function() {
        fireChart.data.datasets[0].data = stateTotals;
        fireChart.data.datasets[0].label = 'Total Fires in Wisconsin';
        fireChart.update();
    });
}

// 11. Function to grab Wildfires_by_Month.geojson and add it to the map
function getData() {
    fetch("data/Wildfires_by_Month.geojson")
        .then(function(response) {
            return response.json();
        })
        .then(function(json) {
            //Create an attributes array
            var attributes = processData(json);

            //Grab fire count numbers for the legend
            calcStats(json);
            
            //Call function to create proportional symbols
            L.geoJSON(json, {
                pointToLayer: function (feature, latlng) {
                    return pointToLayer(feature, latlng, attributes);
                }
            }).addTo(map);

            //Pass attributes to controls
            createSequenceControls(attributes);
            createLegend(attributes);
            updatePropSymbols(attributes[0]);

            // Call the data chart creation function after data is processed
            createChart(attributes);
        });
}

//Start the map when the page loads
document.addEventListener('DOMContentLoaded', createMap);