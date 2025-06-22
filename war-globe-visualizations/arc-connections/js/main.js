// Main JavaScript for War Globe Arc Connections visualization

// Load country data for coordinates and conflict data
Promise.all([
  d3.json('../shared/data/ne_110m_admin_0_countries.geojson'),
  d3.json('../shared/data/MasterList_v9.json')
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
  
  // Create the globe visualization using the shared utility function
  const globe = initGlobe('globeViz');
  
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
