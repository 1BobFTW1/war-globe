// Main JavaScript for War Globe visualization

// Load country data for coordinates and conflict data
Promise.all([
  d3.json('data/ne_110m_admin_0_countries.geojson'),
  d3.json('data/MasterList_v9.json')
]).then(([countriesData, conflictData]) => {
  // Create a map of country names to coordinates (using centroids of country polygons)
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
  
  // Process conflict data to create arcs
  const arcsData = [];
  const processedConflicts = new Set(); // To avoid duplicates
  
  // Colors for different types of conflicts
  const aggressorColor = 'rgba(255,0,0,0.7)'; // Red for aggressor
  const highCasualtyColor = 'rgba(255,165,0,0.7)'; // Orange for high casualty
  const wwColor = 'rgba(255,0,255,0.7)'; // Purple for world wars
  
  // Debug: Log some stats
  console.log(`Total conflicts in dataset: ${conflictData.length}`);
  
  // Create a map for country name normalization
  const countryNameMap = {
    'USA': 'United States of America',
    'US': 'United States of America',
    'United States': 'United States of America',
    'UK': 'United Kingdom',
    'Great Britain': 'United Kingdom',
    'Russia': 'Russian Federation',
    'USSR': 'Russian Federation',
    'Soviet Union': 'Russian Federation',
    'Germany': 'Germany',
    'Nazi Germany': 'Germany',
    'Third Reich': 'Germany',
    'Japan': 'Japan',
    'Empire of Japan': 'Japan',
    'China': 'China',
    'PRC': 'China',
    'People\'s Republic of China': 'China',
    'Republic of China': 'China',
    'Korea': 'Korea, Republic of',
    'North Korea': 'Korea, Democratic People\'s Republic of',
    'South Korea': 'Korea, Republic of',
    'Vietnam': 'Viet Nam',
    'North Vietnam': 'Viet Nam',
    'South Vietnam': 'Viet Nam'
  };
  
  // Function to normalize country names
  function normalizeCountryName(name) {
    if (!name) return name;
    name = name.trim();
    return countryNameMap[name] || name;
  }
  
  // Process each conflict record
  conflictData.forEach(conflict => {
    // Only process if we have both actor and target countries
    if (conflict.ActorCountry && conflict.TargetCountries) {
      const actorCountry = normalizeCountryName(conflict.ActorCountry);
      
      // Target countries might be a comma-separated list
      const targetCountries = conflict.TargetCountries.split(',').map(c => normalizeCountryName(c));
      
      // Check if this is an aggressor (initiator) country
      const isAggressor = 
        conflict.RoleInConflict === 'Aggressor' || 
        conflict.RoleInConflict === 'Side A' || 
        conflict.RoleType === 'Initiator' || 
        conflict.IsInitiator === 'Yes' || 
        (conflict.InitiatorCountries && conflict.InitiatorCountries.includes(actorCountry));
      
      // Check if this is a major world war
      const isWorldWar = conflict.ConflictName && 
        (conflict.ConflictName.includes('World War') || 
         conflict.ConflictName.includes('WW1') || 
         conflict.ConflictName.includes('WW2') || 
         conflict.ConflictName.includes('WWII'));
      
      // Show arcs from aggressor countries to their targets
      if (isAggressor || isWorldWar) {
        targetCountries.forEach(targetCountry => {
          // Create a unique ID for this conflict pair to avoid duplicates
          const conflictPairId = `${actorCountry}-${targetCountry}`;
          
          if (!processedConflicts.has(conflictPairId) && 
              countryCoordinates[actorCountry] && 
              countryCoordinates[targetCountry]) {
            
            // Mark as processed
            processedConflicts.add(conflictPairId);
            
            // Get coordinates
            const startCoord = countryCoordinates[actorCountry];
            const endCoord = countryCoordinates[targetCountry];
            
            // Calculate conflict intensity using DeathsCausedOrSuffered field
            let deaths = 1000; // Default value
            if (conflict.DeathsCausedOrSuffered) {
              // Handle both numeric and string formats
              if (typeof conflict.DeathsCausedOrSuffered === 'number') {
                deaths = conflict.DeathsCausedOrSuffered;
              } else {
                // Try to parse as number, removing any non-numeric characters
                const parsed = parseInt(conflict.DeathsCausedOrSuffered.toString().replace(/[^0-9]/g, ''));
                if (!isNaN(parsed)) deaths = parsed;
              }
            }
            
            // Calculate intensity with reduced scale for thinner arcs
            const intensity = Math.log(deaths + 1) / 12; // Reduced logarithmic scale for thinner arcs
            
            // Determine color based on conflict characteristics
            let color;
            const isWorldWar = conflict.ConflictName && 
              (conflict.ConflictName.includes('World War') || 
               conflict.ConflictName.includes('WW1') || 
               conflict.ConflictName.includes('WW2') || 
               conflict.ConflictName.includes('WWII'));
            
            if (isWorldWar) {
              color = wwColor; // Purple for world wars
            } else if (deaths > 10000) {
              color = highCasualtyColor; // Orange for high casualties
            } else {
              color = aggressorColor; // Red for standard aggressors
            }
            
            // Create arc data
            arcsData.push({
              startLat: startCoord.lat,
              startLng: startCoord.lng,
              endLat: endCoord.lat,
              endLng: endCoord.lng,
              color: color,
              intensity: intensity,
              // Store conflict information for labels
              conflictName: conflict.ConflictName || 'Unnamed Conflict',
              actorCountry: actorCountry,
              targetCountry: targetCountry,
              deaths: deaths,
              years: conflict.StartYear && conflict.EndYear ? 
                `${conflict.StartYear}-${conflict.EndYear}` : 
                conflict.Years || 'Unknown',
              label: `${actorCountry} → ${targetCountry} (${conflict.ConflictName || 'Conflict'})`
            });
          }
        });
      }
    }
  });
  
  // Create the globe visualization
  const globe = new Globe(document.getElementById('globeViz'))
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg')
    .backgroundImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png')
    .arcsData(arcsData)
    .arcColor('color')
    .arcDashLength(() => Math.random() * 0.4 + 0.1)
    .arcDashGap(() => Math.random() * 0.4 + 0.1)
    .arcDashAnimateTime(d => Math.random() * 4000 + 500)
    .arcStroke(d => Math.max(0.3, d.intensity)) // Reduced arc thickness based on conflict intensity
    .arcLabel(d => `${d.conflictName}<br>${d.actorCountry} → ${d.targetCountry}<br>Deaths: ${d.deaths.toLocaleString()}<br>Years: ${d.years}`)
    .arcAltitude(d => {
      // Calculate the distance between points (approximate)
      const startLat = d.startLat * Math.PI / 180;
      const startLng = d.startLng * Math.PI / 180;
      const endLat = d.endLat * Math.PI / 180;
      const endLng = d.endLng * Math.PI / 180;
      
      // Haversine formula for distance on a sphere
      const dLng = endLng - startLng;
      const dLat = endLat - startLat;
      const a = Math.sin(dLat/2)**2 + Math.cos(startLat) * Math.cos(endLat) * Math.sin(dLng/2)**2;
      const distance = 2 * Math.asin(Math.sqrt(a));
      
      // Scale altitude based on distance - longer distances get higher arcs
      // This prevents arcs from going through the globe
      return Math.min(0.8, Math.max(0.2, distance / 2));
    })
    .arcAltitudeAutoScale(0.6); // Increased scale for better arc height adjustment
  
  // Add automatic rotation
  const controls = globe.controls();
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.5;
  
  // Add countries polygons with low altitude for reference
  globe.polygonsData(countriesData.features)
    .polygonCapColor(() => 'rgba(200, 200, 200, 0.1)')
    .polygonSideColor(() => 'rgba(150, 150, 150, 0.1)')
    .polygonStrokeColor(() => 'rgba(255, 255, 255, 0.3)')
    .polygonAltitude(0.01);
});
