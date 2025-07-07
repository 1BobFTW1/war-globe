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
  let hoveredArc = null; // To store the currently hovered arc

  // Arc styling constants
  const OPACITY = 0.5; // Default opacity for all arcs
  const ARC_THICKNESS = 0.3; // Line thickness
  
  // --- Data Validation and Logging ---
  let processedCount = 0;
  const skippedConflicts = [];

  // Process each conflict record
  conflictData.forEach((conflict, index) => {
    // Only process if we have both countries and role information
    if (conflict['StateA Name'] && conflict['StateB Name'] && conflict.warolea) {
      // Based on the codebook:
      // warolea=1: StateA is initiator
      // warolea=2: StateA joined on initiator's side
      // warolea=3: StateA is target
      // warolea=4: StateA is target of a joining state
      const isStateAInitiator = conflict.warolea === 1 || conflict.warolea === 2;
      const isStateATarget = conflict.warolea === 3 || conflict.warolea === 4;
      
      // Only proceed if we have a clear initiator-target relationship
      if (isStateAInitiator || isStateATarget) {
        // Determine initiator and target countries based on warolea
        const initiatorCountry = normalizeCountryName(isStateAInitiator ? conflict['StateA Name'] : conflict['StateB Name']);
        const targetCountry = normalizeCountryName(isStateAInitiator ? conflict['StateB Name'] : conflict['StateA Name']);
        
        // For compatibility with existing code, create an array with the single target
        const targetCountries = [targetCountry];
        
        // Check if this is a major world war
        const isWorldWar = conflict.WarName && 
          (conflict.WarName.includes('World War') || 
           conflict.WarName.includes('WW1') || 
           conflict.WarName.includes('WW2') || 
           conflict.WarName.includes('WWII'));
        
        // Show arcs from initiator countries to their targets
        // Always show initiator->target arcs regardless of world war status
        targetCountries.forEach(targetCountry => {
          // Create a unique ID for this conflict pair to avoid duplicates
          const conflictPairId = `${initiatorCountry}-${targetCountry}`;
          
          let reason = '';
          if (processedConflicts.has(conflictPairId)) {
            reason = 'Duplicate conflict pair';
          } else if (!countryCoordinates[initiatorCountry]) {
            reason = `Unrecognized initiator country: ${initiatorCountry}`;
          } else if (!countryCoordinates[targetCountry]) {
            reason = `Unrecognized target country: ${targetCountry}`;
          }

          if (reason) {
            skippedConflicts.push({ ...conflict, reason });
          } else {
            
            // Mark as processed
            processedConflicts.add(conflictPairId);
            processedCount++;
            
            // Get coordinates
            const startCoord = countryCoordinates[initiatorCountry];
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
            
            // Use consistent green-to-red gradient for all arcs
            // This matches the example in airline-routes/us-international-outbound.html
            
            // Create arc data
            arcsData.push({
              startLat: startCoord.lat,
              startLng: startCoord.lng,
              endLat: endCoord.lat,
              endLng: endCoord.lng,
              // Store conflict information for labels
              conflictName: conflict.WarName || 'Unnamed Conflict',
              initiatorCountry: initiatorCountry,
              targetCountry: targetCountry,
              deaths: deaths,
              years: conflict.warstrtyr && conflict.warendyr ? 
                `${conflict.warstrtyr}-${conflict.warendyr}` : 
                'Unknown',
              label: `${initiatorCountry} → ${targetCountry} (${conflict.WarName || 'Conflict'})`
            });
          }
        });
      } else {
        skippedConflicts.push({ ...conflict, reason: 'Role is not initiator/target (warolea not 1, 2, 3, or 4)' });
      }
    } else {
      skippedConflicts.push({ ...conflict, reason: 'Missing StateA Name, StateB Name, or warolea field' });
    }
  });

  // --- Data Validation Report ---
  console.log('--- Data Processing Report ---');
  console.log(`Total conflicts in source file: ${conflictData.length}`);
  console.log(`Successfully processed into arcs: ${processedCount}`);
  console.log(`Skipped conflicts: ${skippedConflicts.length}`);
  if (skippedConflicts.length > 0) {
    console.warn('--- Skipped Conflicts Details ---');
    skippedConflicts.forEach(c => {
      console.log(
        `War: "${c.WarName || 'N/A'}", ` + 
        `StateA: "${c['StateA Name']}", ` + 
        `StateB: "${c['StateB Name']}", ` + 
        `Reason: ${c.reason}`
      );
    });
    console.warn('--- End of Report ---');
  }
  
  // Create the globe visualization with dark skin - EXACTLY like aggressor_map
  const globe = new Globe(document.getElementById('globeViz'))
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-dark.jpg')
    .backgroundImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png');

  // Set initial camera position to focus on Europe
  globe.pointOfView({ lat: 48.8566, lng: 2.3522, altitude: 2.5 }); // Paris, France (zoomed out)

  // Disable automatic rotation for this visualization
  const controls = globe.controls();
  controls.autoRotate = false;
  
  // Configure arc visualization with green-to-red gradient and consistent thin lines
  globe
    .arcsData(arcsData)
    .onArcHover(arc => {
      hoveredArc = arc;
      globe.arcColor(globe.arcColor()); // Re-trigger color calculation
    })
    .arcColor(arc => {
      const isHovered = arc === hoveredArc;
      // Use default opacity, but fade out non-hovered arcs
      const opacity = hoveredArc ? (isHovered ? 0.8 : 0.15) : OPACITY;
      // Initiator is red, target is green
      return [`rgba(255, 0, 0, ${opacity})`, `rgba(0, 255, 0, ${opacity})`];
    })
    .arcDashLength(0.9) // Make the solid part of the dash longer
    .arcDashGap(0.15) // Reduce the gap between dashes
    .arcDashInitialGap(() => Math.random()) // Randomize dash start position
    .arcDashAnimateTime(4000)
    .arcStroke(ARC_THICKNESS) // Consistent thin line thickness for all arcs
    .arcLabel(d => `${d.conflictName}<br>${d.initiatorCountry} → ${d.targetCountry}<br>Deaths: ${d.deaths.toLocaleString()}<br>Years: ${d.years}`)
    .arcAltitude(d => calculateArcAltitude(d.startLat, d.startLng, d.endLat, d.endLng))
    .arcAltitudeAutoScale(0.6); // Increased scale for better arc height adjustment
  
  // Add countries polygons with low altitude for reference
  globe.polygonsData(countriesData.features)
    .polygonCapColor(() => 'rgba(200, 200, 200, 0.1)')
    .polygonSideColor(() => 'rgba(150, 150, 150, 0.1)')
    .polygonStrokeColor(() => 'rgba(255, 255, 255, 0.3)')
    .polygonAltitude(0.01);
});
