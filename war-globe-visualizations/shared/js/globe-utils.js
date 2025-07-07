/**
 * Utility functions for War Globe visualizations
 */

// Common globe initialization with default settings
function initGlobe(containerId) {
  const globe = new Globe(document.getElementById(containerId))
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg')
    .backgroundImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png');
  
  // Add automatic rotation
  const controls = globe.controls();
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.5;
  
  return globe;
}

// Country name normalization map
const countryNameMap = {
  // Modern / Common Aliases
  'USA': 'United States of America',
  'US': 'United States of America',
  'United States': 'United States of America',
  'UK': 'United Kingdom',
  'Great Britain': 'United Kingdom',
  'Russia': 'Russian Federation',
  'Korea': 'Korea, Republic of',
  'North Korea': 'Korea, Democratic People\'s Republic of',
  'South Korea': 'Korea, Republic of',
  'Vietnam': 'Viet Nam',
  'North Vietnam': 'Viet Nam',
  'South Vietnam': 'Viet Nam',

  // Historical German States
  'Germany': 'Germany',
  'Prussia': 'Germany',
  'Nazi Germany': 'Germany',
  'Third Reich': 'Germany',
  'German Democratic Republic': 'Germany',
  'East Germany': 'Germany',
  'Federal Republic of Germany': 'Germany',
  'West Germany': 'Germany',
  'Bavaria': 'Germany',
  'Saxony': 'Germany',
  'Hanover': 'Germany',
  'Wuerttemburg': 'Germany',
  'Baden': 'Germany',
  'Hesse Electoral': 'Germany',
  'Hesse Grand Ducal': 'Germany',
  'Mecklenburg Schwerin': 'Germany',

  // Historical Italian States
  'Sardinia-Piedmont': 'Italy',
  'Papal States': 'Italy',
  'Two Sicilies': 'Italy',
  'Tuscany': 'Italy',
  'Modena': 'Italy',

  // Historical Russian Entities
  'USSR': 'Russian Federation',
  'Soviet Union': 'Russian Federation',
  'Russian Empire': 'Russian Federation',

  // Austro-Hungarian Empire
  'Austria-Hungary': 'Austria',

  // Ottoman Empire
  'Ottoman Empire': 'Turkey',

  // Former Yugoslavia & Czechoslovakia
  'Yugoslavia': 'Serbia',
  'Czechoslovakia': 'Czechia',

  // Other Historical/Alternative Names
  'Persia': 'Iran',
  'Siam': 'Thailand',
  'Ceylon': 'Sri Lanka',
  'Burma': 'Myanmar',
  'Zaire': 'Congo, The Democratic Republic of the',
  'Yemen Arab Republic': 'Yemen',
  'Empire of Japan': 'Japan',
  'China': 'China',
  'PRC': 'China',
  'People\'s Republic of China': 'China',
  'Republic of China': 'China' // Note: This could be ambiguous (PRC vs Taiwan)
};

// Function to normalize country names
function normalizeCountryName(name) {
  if (!name) return name;
  name = name.trim();
  return countryNameMap[name] || name;
}

// Function to extract country coordinates from GeoJSON
function extractCountryCoordinates(countriesData) {
  const countryCoordinates = {};
  
  // Process country data to get centroids
  countriesData.features.forEach(country => {
    const properties = country.properties;
    // Store both formal and common names for better matching
    const countryNames = [
      properties.NAME,
      properties.NAME_LONG,
      properties.FORMAL_EN,
      properties.BRK_NAME
    ].filter(Boolean); // Remove any undefined values
    
    // Calculate centroid from geometry
    if (country.geometry) {
      // For MultiPolygon, use the largest polygon's centroid
      if (country.geometry.type === 'MultiPolygon') {
        // Find the largest polygon by area (approximated by number of coordinates)
        let largestPolygon = country.geometry.coordinates[0];
        for (let i = 1; i < country.geometry.coordinates.length; i++) {
          if (country.geometry.coordinates[i][0].length > largestPolygon[0].length) {
            largestPolygon = country.geometry.coordinates[i];
          }
        }
        
        // Calculate centroid of largest polygon
        let centroidLng = 0, centroidLat = 0, totalPoints = 0;
        largestPolygon[0].forEach(coord => {
          centroidLng += coord[0];
          centroidLat += coord[1];
          totalPoints++;
        });
        
        if (totalPoints > 0) {
          const centroid = {
            lat: centroidLat / totalPoints,
            lng: centroidLng / totalPoints
          };
          
          // Store centroid for all country name variations
          countryNames.forEach(name => {
            if (name) countryCoordinates[name] = centroid;
          });
          
          // Also store by ISO code for alternative matching
          if (properties.ISO_A2 && properties.ISO_A2 !== '-99') {
            countryCoordinates[properties.ISO_A2] = centroid;
          }
          if (properties.ISO_A3 && properties.ISO_A3 !== '-99') {
            countryCoordinates[properties.ISO_A3] = centroid;
          }
        }
      } 
      // For Polygon, calculate centroid directly
      else if (country.geometry.type === 'Polygon') {
        let centroidLng = 0, centroidLat = 0, totalPoints = 0;
        country.geometry.coordinates[0].forEach(coord => {
          centroidLng += coord[0];
          centroidLat += coord[1];
          totalPoints++;
        });
        
        if (totalPoints > 0) {
          const centroid = {
            lat: centroidLat / totalPoints,
            lng: centroidLng / totalPoints
          };
          
          // Store centroid for all country name variations
          countryNames.forEach(name => {
            if (name) countryCoordinates[name] = centroid;
          });
          
          // Also store by ISO code for alternative matching
          if (properties.ISO_A2 && properties.ISO_A2 !== '-99') {
            countryCoordinates[properties.ISO_A2] = centroid;
          }
          if (properties.ISO_A3 && properties.ISO_A3 !== '-99') {
            countryCoordinates[properties.ISO_A3] = centroid;
          }
        }
      }
    }
  });
  
  return countryCoordinates;
}

// Function to calculate arc altitude based on distance
function calculateArcAltitude(startLat, startLng, endLat, endLng) {
  // Calculate the distance between points (approximate)
  const startLatRad = startLat * Math.PI / 180;
  const startLngRad = startLng * Math.PI / 180;
  const endLatRad = endLat * Math.PI / 180;
  const endLngRad = endLng * Math.PI / 180;
  
  // Haversine formula for distance on a sphere
  const dLng = endLngRad - startLngRad;
  const dLat = endLatRad - startLatRad;
  const a = Math.sin(dLat/2)**2 + Math.cos(startLatRad) * Math.cos(endLatRad) * Math.sin(dLng/2)**2;
  const distance = 2 * Math.asin(Math.sqrt(a));
  
  // Scale altitude based on distance - longer distances get higher arcs
  // This prevents arcs from going through the globe
  return Math.min(0.8, Math.max(0.2, distance / 2));
}
