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
  let hoveredConflict = null; // To store the currently hovered conflict

  // Arc styling constants
  const OPACITY = 0.5; // Default opacity for all arcs
  const ARC_THICKNESS = 0.5; // Line thickness
  
  // --- Data Grouping --- 
  const conflictsByName = {};
  
  // Track processed country-war combinations to avoid double-counting
  const processedCombinations = new Map();
  
  conflictData.forEach(conflict => {
    let warName = conflict.war_name || 'Unnamed Conflict';
    const warNum = conflict.warnum; // Use warnum for unique identification
    const conflictKeywords = ['war', 'invasion', 'rebellion', 'revolution', 'uprising', 'conflict', 'insurgency', 'coup', 'unification', 'liberation'];
    const hasKeyword = conflictKeywords.some(keyword => warName.toLowerCase().includes(keyword));

    if (!hasKeyword) {
      warName += ' War';
    }
    
    if (!conflictsByName[warName]) {
      // First time seeing this war: initialize it.
      conflictsByName[warName] = {
        initiators: new Set(),
        targets: new Set(),
        startYear: +conflict.warstrtyr,
        endYear: +conflict.warendyr,
        deaths: 0,
        records: [],
        countryDeaths: {} // Track deaths by country
      };
    }

    // Get the war object and update its data for every record.
    const war = conflictsByName[warName];
    war.records.push(conflict);

    // Process deaths for statea
    const stateA = conflict.statea_name;
    const stateADeaths = +conflict.batdtha || 0;
    const stateAKey = `${warNum}-${stateA}-${stateADeaths}`;
    
    if (stateADeaths > 0 && !processedCombinations.has(stateAKey)) {
      processedCombinations.set(stateAKey, true);
      war.deaths += stateADeaths;
      
      // Track deaths by country
      if (!war.countryDeaths[stateA]) war.countryDeaths[stateA] = 0;
      war.countryDeaths[stateA] += stateADeaths;
    }
    
    // Process deaths for stateb
    const stateB = conflict.stateb_name;
    const stateBDeaths = +conflict.batdthb || 0;
    const stateBKey = `${warNum}-${stateB}-${stateBDeaths}`;
    
    if (stateBDeaths > 0 && !processedCombinations.has(stateBKey)) {
      processedCombinations.set(stateBKey, true);
      war.deaths += stateBDeaths;
      
      // Track deaths by country
      if (!war.countryDeaths[stateB]) war.countryDeaths[stateB] = 0;
      war.countryDeaths[stateB] += stateBDeaths;
    }
    
    // Expand the date range to cover the entire conflict.
    war.startYear = Math.min(war.startYear, +conflict.warstrtyr);
    war.endYear = Math.max(war.endYear, +conflict.warendyr);

    // Add participants for the current record.
    const isStateAInitiator = conflict.warolea === '1' || conflict.warolea === '2';
    const initiator = isStateAInitiator ? stateA : stateB;
    const target = isStateAInitiator ? stateB : stateA;

    if (countryCoordinates[initiator]) war.initiators.add(initiator);
    if (countryCoordinates[target]) war.targets.add(target);
  });

  // --- Data Cleaning ---
  // Correct obvious data errors post-aggregation.
  Object.values(conflictsByName).forEach(war => {
    if (war.endYear === 19118) { // Fix for WWI end date typo
      war.endYear = 1918;
    }
  });

  // --- Arc Creation from Grouped Data ---
  Object.keys(conflictsByName).forEach(warName => {
    const war = conflictsByName[warName];
    if (war.initiators.size === 0 || war.targets.size === 0) return;

    // Find the most frequent initiator to be the primary one
    const initiatorCounts = {};
    war.records.forEach(r => {
      const initiator = (r.warolea === '1' || r.warolea === '2') ? r.statea_name : r.stateb_name;
      initiatorCounts[initiator] = (initiatorCounts[initiator] || 0) + 1;
    });
    let primaryInitiatorName = Object.keys(initiatorCounts).reduce((a, b) => initiatorCounts[a] > initiatorCounts[b] ? a : b);

    // For WWII, hardcode Germany as the primary initiator for accuracy
    if (warName.includes('World War II')) {
      primaryInitiatorName = 'Germany';
    }

    let primaryInitiatorCoord = countryCoordinates[primaryInitiatorName];

    if (!primaryInitiatorCoord) return; // Skip if primary initiator has no coords

    // Create arcs from the primary initiator to all targets
    war.targets.forEach(targetName => {
      const targetCoord = countryCoordinates[targetName];
      if (targetCoord) {
        allArcsData.push({
          startLat: primaryInitiatorCoord.lat,
          startLng: primaryInitiatorCoord.lng,
          endLat: targetCoord.lat,
          endLng: targetCoord.lng,
          startYear: war.startYear,
          conflictName: warName,
          deaths: war.deaths,
          years: `${war.startYear}-${war.endYear}`,
          initiator: primaryInitiatorName,
          target: targetName
        });
      }
    });
  });

  // --- Globe and Slider Setup ---
  // Use the shared initGlobe function for consistency across visualizations
  const globe = initGlobe('globeViz');
  
  // Override default settings for this visualization
  globe
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-dark.jpg')
    .pointOfView({ lat: 48.8566, lng: 2.3522, altitude: 5 }); // Paris, France (zoomed out)

  // Disable automatic rotation for this visualization
  const controls = globe.controls();
  controls.autoRotate = false;
  
  // Keep track of current filtered arcs to avoid unnecessary updates
  let currentFilteredArcs = [];
  let currentStartYear = 0;
  let currentEndYear = 0;
  let updateTimeout = null;
  
  function updateArcs(startYear, endYear) {
    // Clear any pending update
    if (updateTimeout) {
      clearTimeout(updateTimeout);
    }
    
    // Debounce the update to avoid excessive rendering during slider dragging
    updateTimeout = setTimeout(() => {
      // Only update if the year range has actually changed
      if (startYear === currentStartYear && endYear === currentEndYear) {
        return; // Skip update if years haven't changed
      }
      
      // Update current years
      currentStartYear = startYear;
      currentEndYear = endYear;
      
      // Filter arcs based on year range
      const filteredArcs = allArcsData.filter(arc =>
        arc.startYear >= startYear && arc.startYear <= endYear
      );
      
      // Check if the filtered data is different from current data
      // Compare array lengths first (quick check)
      let needsUpdate = filteredArcs.length !== currentFilteredArcs.length;
      
      // If lengths are the same, check if the actual data has changed
      // by comparing the conflict names (which uniquely identify the arcs)
      if (!needsUpdate && filteredArcs.length > 0) {
        // Create sets of conflict identifiers for quick comparison
        const currentConflicts = new Set(
          currentFilteredArcs.map(arc => `${arc.conflictName}-${arc.initiator}-${arc.target}`)
        );
        
        const newConflicts = new Set(
          filteredArcs.map(arc => `${arc.conflictName}-${arc.initiator}-${arc.target}`)
        );
        
        // Check if sets have different sizes or different elements
        needsUpdate = currentConflicts.size !== newConflicts.size || 
          filteredArcs.some(arc => 
            !currentConflicts.has(`${arc.conflictName}-${arc.initiator}-${arc.target}`)
          );
      }
      
      if (needsUpdate) {
        currentFilteredArcs = filteredArcs;
        
        // Only set new data if it's different from current
        globe.arcsData(filteredArcs);
        
        // Only reset animation if we're adding new arcs
        if (filteredArcs.length > 0) {
          globe.arcDashLength(0);
          setTimeout(() => {
            globe.arcDashLength(0.9);
          }, 10);
        }
      }
    }, 50); // 50ms debounce delay - adjust as needed for performance
  }

  // Initialize the slider component
  const slider = createYearSlider({
    container: '#year-slider',
    startLabel: '#start-year-label',
    endLabel: '#end-year-label',
    resetButton: '#reset-slider-button',
    data: allArcsData,
    onUpdate: (startYear, endYear) => {
      updateArcs(startYear, endYear);
    }
  });

  // Initial update
  const [startYear, endYear] = slider.get();
  updateArcs(startYear, endYear);

  // Configure arc visualization
  globe
    .onArcHover(arc => {
      hoveredConflict = arc ? arc.conflictName : null;
      globe.arcColor(globe.arcColor()); // Trigger redraw for opacity change
    })
    .arcColor(arc => {
      const opacity = hoveredConflict ? 
        (arc.conflictName === hoveredConflict ? 0.9 : 0.15) : 
        OPACITY;
      return [`rgba(255, 0, 0, ${opacity})`, `rgba(150, 150, 150, ${opacity})`];
    })
    .arcDashGap(0.5) // Modify this value to change the gap between dashes
    .arcDashInitialGap(() => Math.random())
    .arcDashAnimateTime(4000) // Speed of dashes moving along arc
    .arcStroke(ARC_THICKNESS)
    .arcLabel(arc => {
      if (!arc) return ''; // Return empty string if not hovering over an arc
      return `
        <div class="tooltip-content">
          <strong>${arc.conflictName}</strong><br/>
          ${arc.initiator} → ${arc.target}
          <hr>
          Total Deaths per War: ${arc.deaths.toLocaleString()}<br/>
          Years of Conflict: ${arc.years}
        </div>
      `;
    })
    .arcAltitude(d => calculateArcAltitude(d.startLat, d.startLng, d.endLat, d.endLng))
    .arcAltitudeAutoScale(0.6);

  // Add country polygons
  globe
    .polygonsData(countriesData.features)
    .polygonCapColor(() => 'rgba(200, 200, 200, 0.1)') // Main visibility
    .polygonSideColor(() => 'rgba(150, 150, 150, 0.1)') // Side visibility
    .polygonStrokeColor(() => 'rgba(200, 200, 200, 0.5)') // Solid white borders
    .polygonAltitude(0.01); // Elevation
    
  // Set transition duration for all elements
  globe.transitionDuration(1000);

  // Add a helper function for arc altitude calculation
  function calculateArcAltitude(startLat, startLng, endLat, endLng) {
    // simple great-circle distance approximation
    const R = 6371; // Earth's radius in km
    const p1 = startLat * Math.PI / 180;
    const p2 = endLat * Math.PI / 180;
    const deltaP = (endLat - startLat) * Math.PI / 180;
    const deltaL = (endLng - startLng) * Math.PI / 180;
    const a = Math.sin(deltaP / 2) * Math.sin(deltaP / 2) +
              Math.cos(p1) * Math.cos(p2) *
              Math.sin(deltaL / 2) * Math.sin(deltaL / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    // Adjust altitude based on distance
    return distance / 10000;
  }
});
