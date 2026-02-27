// 1. Create a global variable for the map
var map; 

// 2. Function to calculate the proportional radius
function calcPropRadius(attributeValue) {
    // Adjusted scaleFactor so circles are visible 
    var scaleFactor = 25; 
    var area = attributeValue * scaleFactor;
    return Math.sqrt(area/Math.PI) * 2; 
}

// 3. Function to set the map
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

// 4. build an attributes array from the data
function processData(data){
    //empty array to hold attributes
    var attributes = [];

    //properties of the first feature in the dataset
    var properties = data.features[0].properties;

    //push each attribute name into attributes array
    for (var attribute in properties){
        // Only take attributes that are months (filter out County and coordinates)
        if (attribute !== "County" && attribute !== "INTPTLAT" && attribute !== "INTPTLONG"){
            attributes.push(attribute);
        };
    };

    return attributes;
};

// 5. Resize proportional symbols according to new attribute values
function updatePropSymbols(attribute) {
    map.eachLayer(function(layer) {
        // Check for the attribute; use !== undefined so '0' fires still show up
        if (layer.feature && layer.feature.properties[attribute] !== undefined) {
            // access feature properties
            var props = layer.feature.properties;
            
            // update each feature's radius based on new attribute values
            var radius = calcPropRadius(props[attribute]);
            layer.setRadius(radius);

            // Update the popup content (Example 3.19)
            var popupContent = "<p><b>County:</b> " + props.County + "</p>";
            popupContent += "<p><b>Fires in " + attribute + ":</b> " + props[attribute] + "</p>";
            
            // update popup content and offset
            var popup = layer.getPopup();            
            popup.setContent(popupContent).update();
            popup.options.offset = new L.Point(0, -radius);
        } 
    });
}

// 6. Create new sequence controls
function createSequenceControls(attributes) {
    //Create the slider string
    var sliderHTML = "<input class='range-slider' type='range'></input>";
    //Insert it into the webpage
    document.querySelector("#panel").insertAdjacentHTML('beforeend', sliderHTML);

    //Add step buttons w/ text labels
    document.querySelector('#panel').insertAdjacentHTML('beforeend','<button class="step" id="reverse">Reverse</button>');
    document.querySelector('#panel').insertAdjacentHTML('beforeend','<button class="step" id="forward">Forward</button>');

    document.querySelector('#panel').insertAdjacentHTML('beforeend','<div id="year-label">January</div>');
    
    //Set attributes of the slider I just made
    var slider = document.querySelector(".range-slider");
    slider.max = 10; 
    slider.min = 0;
    slider.value = 0;
    slider.step = 1;

    // 7. click listener for buttons
    document.querySelectorAll('.step').forEach(function(step){
        step.addEventListener("click", function(){
            var index = document.querySelector('.range-slider').value;

            //make slider increment or decrement depending on button clicked
            if (step.id == 'forward'){
                index++;
                //if past the LAST attribute, wrap around to FIRST attribute
                index = index > 10 ? 0 : index;
            } else if (step.id == 'reverse'){
                index--;
                //if past the FIRST attribute, wrap around to LAST attribute
                index = index < 0 ? 10 : index;
            };

            //update slider
            document.querySelector('.range-slider').value = index;
            
            //update symbols
            updatePropSymbols(attributes[index]);
            document.getElementById('year-label').innerHTML = attributes[index];
        });
    });

    //8. input listener for slider
    slider.addEventListener('input', function() {
        var index = this.value;
        
        //update symbols
        updatePropSymbols(attributes[index]);
        document.getElementById('year-label').innerHTML = attributes[index];
    });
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
    var popupContent = "<p><b>County:</b> " + feature.properties.County + "</p>";
    popupContent += "<p><b>Fires in " + attribute + ":</b> " + attValue + "</p>";
    marker.bindPopup(popupContent, {
        offset: new L.Point(0, -marker.options.radius)
    });

    return marker;
}

// 10. Function to grab Wildfires_by_Month.geojson and add it to the map
function getData() {
    fetch("data/Wildfires_by_Month.geojson")
        .then(function(response) {
            return response.json();
        })
        .then(function(json) {
            //create an attributes array
            var attributes = processData(json);
            
            //call function to create proportional symbols
            L.geoJSON(json, {
                pointToLayer: function (feature, latlng) {
                    return pointToLayer(feature, latlng, attributes);
                }
            }).addTo(map);

            //pass attributes to controls
            createSequenceControls(attributes);
        });
}

//start the map when the page loads
document.addEventListener('DOMContentLoaded', createMap);