// Main JavaScript for War Globe Arc Connections visualization

// Load country data for coordinates and conflict data
Promise.all([
  d3.json('../shared/data/ne_110m_admin_0_countries.geojson'),
  d3.json('../shared/data/New-MasterList.json')
]).then(([countriesData, conflictData]) => {
  // Extract country coordinates using the shared utility function
  const countryCoordinates = extractCountryCoordinates(countriesData);
  
  // Process conflict data to create arcs
  const arcsData = [];
  const processedConflicts = new Set(); // To avoid duplicates
  
  // Colors for different types of conflicts
  const aggressorColor = 'rgba(255,0,0,0.7)'; // Red for aggressor
  const highCasualtyColor = 'rgba(255,165,0,0.7)'; // Orange for high casualty
  const wwColor = 'rgba(255,0,255,0.7)'; // Purple for world wars
  
  // Debug: Log some stats
  console.log(`Total conflicts in dataset: ${conflictData.length}`);
  
  // Process each conflict record
  conflictData.forEach(conflict => {
    // Only process if we have both actor and target countries
    if (conflict['StateA Name'] && conflict['StateB Name']) {
      // Based on the codebook, warolea=1 means StateA is the initiator
      // warolea=3 means StateA is the target
      const isStateAInitiator = conflict.warolea === 1;
      
      // Determine actor (initiator) and target countries
      const actorCountry = normalizeCountryName(isStateAInitiator ? conflict['StateA Name'] : conflict['StateB Name']);
      const targetCountry = normalizeCountryName(isStateAInitiator ? conflict['StateB Name'] : conflict['StateA Name']);
      
      // For compatibility with existing code, create an array with the single target
      const targetCountries = [targetCountry];
      
      // Check if this is an aggressor (initiator) country
      const isAggressor = isStateAInitiator;
      
      // Check if this is a major world war
      const isWorldWar = conflict.WarName && 
        (conflict.WarName.includes('World War') || 
         conflict.WarName.includes('WW1') || 
         conflict.WarName.includes('WW2') || 
         conflict.WarName.includes('WWII'));
      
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
            
            // Calculate conflict intensity using battle deaths fields
            let deaths = 1000; // Default value
            if (conflict.batdths) {
              // Use total battle deaths if available
              deaths = conflict.batdths;
            } else if (conflict.batdtha && conflict.batdthb) {
              // Otherwise sum the deaths from both sides
              deaths = conflict.batdtha + conflict.batdthb;
            }
            
            // Calculate intensity with reduced scale for thinner arcs
            const intensity = Math.log(deaths + 1) / 12; // Reduced logarithmic scale for thinner arcs
            
            // Determine color based on conflict characteristics
            let color;
            const isWorldWar = conflict.WarName && 
              (conflict.WarName.includes('World War') || 
               conflict.WarName.includes('WW1') || 
               conflict.WarName.includes('WW2') || 
               conflict.WarName.includes('WWII'));
            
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
              conflictName: conflict.WarName || 'Unnamed Conflict',
              actorCountry: actorCountry,
              targetCountry: targetCountry,
              deaths: deaths,
              years: conflict.warstrtyr && conflict.warendyr ? 
                `${conflict.warstrtyr}-${conflict.warendyr}` : 
                'Unknown',
              label: `${actorCountry} → ${targetCountry} (${conflict.WarName || 'Conflict'})`
            });
          }
        });
      }
    }
  });
  
  // Create the globe visualization with dark skin - EXACTLY like aggressor_map
  const globe = new Globe(document.getElementById('globeViz'))
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-dark.jpg')
    .backgroundImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png');
    
  // Disable automatic rotation for this visualization
  const controls = globe.controls();
  controls.autoRotate = false;
  
  // Configure arc visualization
  globe
    .arcsData(arcsData)
    .arcColor('color')
    .arcDashLength(() => Math.random() * 0.4 + 0.1)
    .arcDashGap(() => Math.random() * 0.4 + 0.1)
    .arcDashAnimateTime(d => Math.random() * 4000 + 500)
    .arcStroke(d => Math.max(0.3, d.intensity)) // Reduced arc thickness based on conflict intensity
    .arcLabel(d => `${d.conflictName}<br>${d.actorCountry} → ${d.targetCountry}<br>Deaths: ${d.deaths.toLocaleString()}<br>Years: ${d.years}`)
    .arcAltitude(d => calculateArcAltitude(d.startLat, d.startLng, d.endLat, d.endLng))
    .arcAltitudeAutoScale(0.6); // Increased scale for better arc height adjustment
  
  // Add countries polygons with low altitude for reference
  globe.polygonsData(countriesData.features)
    .polygonCapColor(() => 'rgba(200, 200, 200, 0.1)')
    .polygonSideColor(() => 'rgba(150, 150, 150, 0.1)')
    .polygonStrokeColor(() => 'rgba(255, 255, 255, 0.3)')
    .polygonAltitude(0.01);
});
