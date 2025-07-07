// Main JavaScript for War Death Count Visualization

Promise.all([
  d3.json('../shared/data/ne_110m_admin_0_countries.geojson'),
  d3.csv('../shared/data/MasterList.csv')
]).then(([countriesData, masterListData]) => {
  // --- Initialize the globe using the shared utility function ---
  const globe = initGlobe('globeViz');
  
  // Override default globe settings to match Aggressor Map style
  globe
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-dark.jpg')
    .pointOfView({ altitude: 4 }, 5000);
  
  // --- 1. Corrected Data Processing ---
  const countryStats = {};
  const processedEntries = new Set(); // Tracks unique warnum-country-deaths combinations
  let totalProcessedRows = 0;
  let skippedRows = 0;
  let totalDeathsTracked = 0;

  // Default: no year filter (all years)
  const filterStartYear = null; // Set this to a number to filter by start year
  const filterEndYear = null;   // Set this to a number to filter by end year

  masterListData.forEach(row => {
    totalProcessedRows++;
    const warnum = row.warnum;
    if (!warnum) {
      skippedRows++;
      return;
    }
    
    const warName = row.warname;
    const warStartYear = parseInt(row.warstrtyr) || 0;
    const warEndYear = parseInt(row.warendyr) || 0;
    
    // Apply year filter if specified
    if (filterStartYear !== null && filterEndYear !== null) {
      // Skip if war ends before filter start or starts after filter end
      if (warEndYear < filterStartYear || warStartYear > filterEndYear) {
        skippedRows++;
        return;
      }
    }

    // Process country A
    const countryA = row.statea_name;
    const deathsA = parseInt(row.batdtha) || 0;
    if (countryA && deathsA > 0) {
      // Create a unique identifier that includes warnum, country, and death count
      const entryIdA = `${warnum}-${countryA}-${deathsA}`;
      if (!processedEntries.has(entryIdA)) {
        processedEntries.add(entryIdA);
        updateCountryStats(countryA, deathsA, warName, warStartYear, warEndYear);
      }
    }

    // Process country B
    const countryB = row.stateb_name;
    const deathsB = parseInt(row.batdthb) || 0;
    if (countryB && deathsB > 0) {
      // Create a unique identifier that includes warnum, country, and death count
      const entryIdB = `${warnum}-${countryB}-${deathsB}`;
      if (!processedEntries.has(entryIdB)) {
        processedEntries.add(entryIdB);
        updateCountryStats(countryB, deathsB, warName, warStartYear, warEndYear);
      }
    }
  });

  // Function to update stats for a country
  function updateCountryStats(countryName, deaths, warName, startYear, endYear) {
    if (!countryStats[countryName]) {
      countryStats[countryName] = { 
        totalDeaths: 0, 
        wars: new Set(), 
        yearlyData: {} 
      };
    }
    
    countryStats[countryName].totalDeaths += deaths;
    countryStats[countryName].wars.add(warName);
    totalDeathsTracked += deaths;
    
    // Store yearly data for future filtering
    // Distribute deaths evenly across war years for visualization purposes
    const warDuration = Math.max(1, (endYear - startYear + 1));
    const deathsPerYear = deaths / warDuration;
    
    for (let year = startYear; year <= endYear; year++) {
      if (!countryStats[countryName].yearlyData[year]) {
        countryStats[countryName].yearlyData[year] = 0;
      }
      countryStats[countryName].yearlyData[year] += deathsPerYear;
    }
  }
  
  // Log statistics for debugging
  console.log(`Total rows processed: ${totalProcessedRows}`);
  console.log(`Skipped rows: ${skippedRows}`);
  console.log(`Total deaths tracked: ${totalDeathsTracked.toLocaleString()}`);
  console.log(`Countries with death data: ${Object.keys(countryStats).length}`);
  console.log(`Unique entries (warnum-country-deaths): ${processedEntries.size}`);
  
  // Log top 10 countries by death count
  const top10Countries = Object.entries(countryStats)
    .sort((a, b) => b[1].totalDeaths - a[1].totalDeaths)
    .slice(0, 10);
  
  console.log('Top 10 countries by death count:');
  top10Countries.forEach(([country, data]) => {
    console.log(`${country}: ${data.totalDeaths.toLocaleString()} deaths across ${data.wars.size} wars`);
  });

  // --- 2. Map Data to GeoJSON Features ---
  countriesData.features.forEach(feature => {
    const countryName = feature.properties.ADMIN;
    if (countryStats[countryName]) {
      feature.properties.warData = {
        ...countryStats[countryName],
        wars: Array.from(countryStats[countryName].wars)
      };
    } else {
      // No data for this country
    }
  });

  // For debugging: find which countries in our data are not in the GeoJSON
  const geoJsonCountryNames = new Set(countriesData.features.map(f => f.properties.ADMIN));
  Object.keys(countryStats).forEach(countryName => {
    if (!geoJsonCountryNames.has(countryName)) {
      console.warn(`Data found for "${countryName}", but it's not in the GeoJSON file.`);
    }
  });

  // --- 3. Visualization Setup (Aggressor Map Style) ---
  const maxDeaths = Math.max(...Object.values(countryStats).map(d => d.totalDeaths));

  globe
    .pointOfView({ altitude: 4 }, 5000)
    .polygonsData(countriesData.features)
    .polygonCapColor(feat => {
      const d = feat.properties.warData;
      // Red color with opacity based on deaths, exactly matching Aggressor Map
      return d && d.totalDeaths > 0 ? 
        `rgba(200, 0, 0, ${Math.min(0.9, Math.max(0.1, d.totalDeaths / maxDeaths))})` : 
        'rgba(200, 200, 200, 0.1)';
    })
    .polygonSideColor(() => 'rgba(150, 0, 0, 0.1)')
    .polygonStrokeColor(() => 'rgba(255, 255, 255, 0.3)')
    .polygonLabel(feat => {
      const d = feat.properties.warData;
      const countryName = feat.properties.ADMIN;
      if (d && d.totalDeaths > 0) {
        return `
          <div class="tooltip-content">
            <strong>${countryName}</strong><br/>
            Total Deaths: ${d.totalDeaths.toLocaleString()}<br/>
            <hr>
            Wars: ${d.wars.join(', ')}
          </div>
        `;
      }
      return `<div class="tooltip-content"><strong>${countryName}</strong><br/>No recorded battle deaths.</div>`;
    })
    .onPolygonHover(hoverD => globe.controls().autoRotate = !hoverD)
    .polygonsTransitionDuration(300)
    .polygonAltitude(0.01); // Start flat

  // Animate to height
  setTimeout(() => {
    globe.polygonAltitude(feat => {
      const d = feat.properties.warData;
      return d && d.totalDeaths > 0 ? Math.max(0.01, Math.sqrt(d.totalDeaths) * 8e-4) : 0.01;
    });
  }, 3000);

  globe.controls().autoRotate = true;
  globe.controls().autoRotateSpeed = 0.9;

  // --- 4. Legend Setup ---
  const legend = d3.select('.legend');
  legend.selectAll('*').remove(); // Clear previous legend
  legend.append('h3').text('Total Battle Deaths');

  // Create legend with red color scale matching the visualization
  const legendData = [
    { color: `rgba(200, 0, 0, 0.9)`, label: `${(Math.round(maxDeaths / 1000) * 1000).toLocaleString()}+` },
    { color: `rgba(200, 0, 0, 0.6)`, label: (Math.round(maxDeaths * 0.5 / 1000) * 1000).toLocaleString() },
    { color: `rgba(200, 0, 0, 0.3)`, label: (Math.round(maxDeaths * 0.1 / 1000) * 1000).toLocaleString() },
    { color: `rgba(200, 0, 0, 0.1)`, label: '1+' },
  ];

  legendData.forEach(item => {
    const legendItem = legend.append('div').attr('class', 'legend-item');
    legendItem.append('div').attr('class', 'color-box').style('background-color', item.color);
    legendItem.append('span').text(item.label);
  });
});