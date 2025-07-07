// Main JavaScript for War Globe Arc Connections visualization

// Load country data for coordinates and conflict data
Promise.all([
  d3.json('../shared/data/ne_110m_admin_0_countries.geojson'),
  d3.csv('../shared/data/MasterList.csv') // Switched to CSV
]).then(([countriesData, conflictData]) => {
  // Extract country coordinates using the shared utility function
  const countryCoordinates = extractCountryCoordinates(countriesData);
  
  // Store all processed arcs here
  const allArcsData = [];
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
    // d3.csv loads all columns as strings, so we need to convert numbers
    Object.keys(conflict).forEach(key => {
      if (!isNaN(conflict[key]) && conflict[key] !== '') {
        conflict[key] = +conflict[key];
      }
    });

    // Only process if we have both countries and role information
    if (conflict.statea_name && conflict.stateb_name && conflict.warolea) {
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
        const initiatorCountry = (isStateAInitiator ? conflict.statea_name : conflict.stateb_name).trim();
        const targetCountry = (isStateAInitiator ? conflict.stateb_name : conflict.statea_name).trim();
        
        // For compatibility with existing code, create an array with the single target
        const targetCountries = [targetCountry];
        
        // Check if this is a major world war
        const isWorldWar = conflict.war_name && 
          (conflict.war_name.includes('World War') || 
           conflict.war_name.includes('WW1') || 
           conflict.war_name.includes('WW2') || 
           conflict.war_name.includes('WWII'));
        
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
            allArcsData.push({
              startLat: startCoord.lat,
              startLng: startCoord.lng,
              endLat: endCoord.lat,
              endLng: endCoord.lng,
              startYear: conflict.warstrtyr, // Add start year for filtering
              conflictName: conflict.war_name || 'Unnamed Conflict',
              initiatorCountry: initiatorCountry,
              targetCountry: targetCountry,
              deaths: deaths,
              years: conflict.warstrtyr && conflict.warendyr ? 
                `${conflict.warstrtyr}-${conflict.warendyr}` : 
                'Unknown',
              label: `${initiatorCountry} → ${targetCountry} (${conflict.war_name || 'Conflict'})`
            });
          }
        });
      } else {
        skippedConflicts.push({ ...conflict, reason: 'Role is not initiator/target (warolea not 1, 2, 3, or 4)' });
      }
    } else {
      skippedConflicts.push({ ...conflict, reason: 'Missing statea_name, stateb_name, or warolea field' });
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
        `War: "${c.war_name || 'N/A'}", ` + 
        `StateA: "${c.statea_name}", ` + 
        `StateB: "${c.stateb_name}", ` + 
        `Reason: ${c.reason}`
      );
    });
    console.warn('--- End of Report ---');
  }
  
  // --- Globe and Slider Setup ---
  const globe = new Globe(document.getElementById('globeViz'))
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-dark.jpg')
    .backgroundImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png');

  globe.pointOfView({ lat: 48.8566, lng: 2.3522, altitude: 2.5 }); // Paris, France (zoomed out)

  // Disable automatic rotation for this visualization
  const controls = globe.controls();
  controls.autoRotate = false;
  
  // Determine year range from data
  const years = allArcsData.map(arc => arc.startYear).filter(y => y !== undefined && y !== null);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);

  // Setup slider
  const yearSlider = document.getElementById('year-slider');
  const yearRangeLabel = document.getElementById('year-range-label');

  noUiSlider.create(yearSlider, {
    start: [minYear, maxYear],
    connect: true,
    step: 1,
    range: {
      'min': minYear,
      'max': maxYear
    },
    format: {
      to: value => Math.round(value),
      from: value => Number(value)
    }
  });

  function updateArcs() {
    const [startYear, endYear] = yearSlider.noUiSlider.get();
    yearRangeLabel.innerHTML = `${startYear} - ${endYear}`;

    const filteredArcs = allArcsData.filter(arc =>
      arc.startYear >= startYear && arc.startYear <= endYear
    );

    // Set data with initial dash length 0, then transition to 0.9 for the animation
    globe.arcsData(filteredArcs).arcDashLength(0);
    setTimeout(() => {
        globe.arcDashLength(0.9);
    }, 10);
  }

  yearSlider.noUiSlider.on('update', updateArcs);

  // Configure arc visualization
  globe
    .onArcHover(arc => {
      hoveredArc = arc;
      globe.arcColor(globe.arcColor());
    })
    .arcColor(arc => {
      const isHovered = arc === hoveredArc;
      const opacity = hoveredArc ? (isHovered ? 0.9 : 0.15) : OPACITY;
      return [`rgba(255, 0, 0, ${opacity})`, `rgba(0, 128, 0, ${opacity})`];
    })
    .arcDashGap(0.15)
    .arcDashInitialGap(() => Math.random())
    .arcDashAnimateTime(4000) // Speed of dashes moving along arc
    .arcStroke(ARC_THICKNESS)
    .arcLabel(d => `${d.conflictName}<br>${d.initiatorCountry} → ${d.targetCountry}<br>Deaths: ${d.deaths.toLocaleString()}<br>Years: ${d.years}`)
    .arcAltitude(d => calculateArcAltitude(d.startLat, d.startLng, d.endLat, d.endLng))
    .arcAltitudeAutoScale(0.6)
    .transitionDuration(1000); // 1s for drawing and hover animations

  // Add countries polygons
  globe.polygonsData(countriesData.features)
    .polygonCapColor(() => 'rgba(200, 200, 200, 0.1)')
    .polygonSideColor(() => 'rgba(150, 150, 150, 0.1)')
    .polygonStrokeColor(() => 'rgba(255, 255, 255, 0.3)')
    .polygonAltitude(0.01);

  // Initial update
  updateArcs();
});
