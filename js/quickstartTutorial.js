// Add all scripts to the JS folder
var map = L.map('map').setView([51.505, -0.09], 13); 
//Creates a "map" variable. "L" is the leaflet object, and because of our leaflet-src js file is linked, thr browser know that anything starting with L. belongs to the leaflet library. 
//.map('map') initialized the map. The 'map' in the parentheses tells Leaflet to find the HTML element with the ID of map (inside <di>, in this case) and use that space for the map
//Leaflet defaults to WGS 1984 CRS (order is lat, long). Zoom levels are pre-calculated
//You can find a leaflet provider basemap list here https://leaflet-extras.github.io/leaflet-providers/preview/
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);
//This paints the world map onto the "map" item that we've initialized. We grab an openstreetmap tile, attribute it, and add it to "map"
//Maps are stored in OpenStreetMap as simple pngs. However, each png tile is georeferenced

//Now let's add a marker (point object)
var marker = L.marker([51.5, -0.09]).addTo(map);

//Now let's add a circle
var circle = L.circle([51.508, -0.11], {
    color: 'red',
    fillColor: '#f03',
    fillOpacity: 0.5,
    radius: 500
}).addTo(map);

//And a polygon
var polygon = L.polygon([
    [51.509, -0.08],
    [51.503, -0.06],
    [51.51, -0.047]
]).addTo(map);


//Now we add popups to our objects. The "bindPopup" method attaches a popup with teh specified HTML content to my marker, and the "openPopup" method (which only works for markers) immedaiately pens the attached popup
marker.bindPopup("<b>Hello world!</b><br>I am a popup.").openPopup();
circle.bindPopup("I am a circle.");
polygon.bindPopup("I am a polygon.");


//Can also use popups as standalone layers
// var popup = L.popup()
//     .setLatLng([51.513, -0.09])
//     .setContent("I am a standalone popup.")
//     .openOn(map);


//Now we start making things more interactive, with popups opening on map clicks
//See leaflet documentation for details (https://leafletjs.com/reference.html)
// function onMapClick(e) {
//     alert("You clicked the map at " + e.latlng);
// }

// map.on('click', onMapClick); 


//Alternatively, we can package it all into one function
var popup = L.popup();

function onMapClick(e) {
    popup
        .setLatLng(e.latlng)
        .setContent("You clicked the map at " + e.latlng.toString())
        .openOn(map);
}

map.on('click', onMapClick); //map.on is the event listener, 'click' is the action we look for, and onMapClick is the action taken when the click is registered
