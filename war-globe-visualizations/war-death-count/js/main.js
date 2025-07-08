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
    .pointOfView({ altitude: 3 }, 0); // Start with a closer view
  
  // --- 1. Corrected Data Processing ---
  const countryStats = {};
  const processedEntries = new Set(); // Tracks unique warnum-country-deaths combinations
  let totalProcessedRows = 0;
  let skippedRows = 0;
  let totalDeathsTracked = 0;
  let animationHasRun = false; // Track if the initial animation has run

  // Default: no year filter (all years)
  let filterStartYear = null; // Set this to a number to filter by start year
  let filterEndYear = null;   // Set this to a number to filter by end year

  // Process data and prepare for visualization
  function processData(resetAnimation = false) {
    // Clear previous data
    Object.keys(countryStats).forEach(key => delete countryStats[key]);
    processedEntries.clear();
    totalProcessedRows = 0;
    skippedRows = 0;
    totalDeathsTracked = 0;

    masterListData.forEach(row => {
      totalProcessedRows++;
      const warnum = row.warnum;
      if (!warnum) {
        skippedRows++;
        return;
      }
      
      // Use the correct war_name column from the CSV
      const warName = row.war_name || `War #${warnum}`;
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

    updateVisualization(resetAnimation);
  }

  // Function to update stats for a country
  function updateCountryStats(countryName, deaths, warName, startYear, endYear) {
    // Ensure war name is valid
    const validWarName = warName || 'Unknown War';
    
    if (!countryStats[countryName]) {
      countryStats[countryName] = { 
        totalDeaths: 0, 
        wars: new Set(), 
        yearlyData: {},
        warDeaths: {} // Track deaths by war name
      };
    }
    
    countryStats[countryName].totalDeaths += deaths;
    countryStats[countryName].wars.add(validWarName);
    totalDeathsTracked += deaths;
    
    // Initialize war deaths tracking if not already present
    if (!countryStats[countryName].warDeaths[validWarName]) {
      countryStats[countryName].warDeaths[validWarName] = 0;
    }
    countryStats[countryName].warDeaths[validWarName] += deaths;
    
    // Store yearly data for future filtering
    // Distribute deaths evenly across war years for visualization purposes
    const warDuration = Math.max(1, (endYear - startYear + 1));
    const deathsPerYear = deaths / warDuration;
    
    for (let year = startYear; year <= endYear; year++) {
      if (!countryStats[countryName].yearlyData[year]) {
        countryStats[countryName].yearlyData[year] = {
          total: 0,
          byWar: {}
        };
      }
      countryStats[countryName].yearlyData[year].total += deathsPerYear;
      
      // Track deaths by war for each year
      if (!countryStats[countryName].yearlyData[year].byWar[validWarName]) {
        countryStats[countryName].yearlyData[year].byWar[validWarName] = 0;
      }
      countryStats[countryName].yearlyData[year].byWar[validWarName] += deathsPerYear;
    }
  }

  // Function to update the visualization based on current data
  function updateVisualization(resetAnimation = false) {
    // --- 2. Map Data to GeoJSON Features ---
    countriesData.features.forEach(feature => {
      const countryName = feature.properties.ADMIN;
      if (countryStats[countryName]) {
        // Calculate filtered war deaths for the tooltip
        const filteredWarDeaths = {};
        let filteredTotal = 0;
        
        if (filterStartYear !== null && filterEndYear !== null) {
          // Track which wars have any presence in the filtered time period
          const warsInPeriod = new Set();
          
          // First pass: identify which wars appear in the filtered period
          for (let year = filterStartYear; year <= filterEndYear; year++) {
            if (countryStats[countryName].yearlyData[year]) {
              const yearData = countryStats[countryName].yearlyData[year];
              Object.keys(yearData.byWar).forEach(warName => {
                warsInPeriod.add(warName);
              });
            }
          }
          
          // Second pass: for any war that appears in the period, use its FULL death count
          warsInPeriod.forEach(warName => {
            filteredWarDeaths[warName] = countryStats[countryName].warDeaths[warName];
            filteredTotal += countryStats[countryName].warDeaths[warName];
          });
        } else {
          // No filter, use total war deaths
          filteredTotal = countryStats[countryName].totalDeaths;
          filteredWarDeaths = { ...countryStats[countryName].warDeaths };
        }
        
        feature.properties.warData = {
          ...countryStats[countryName],
          wars: Array.from(countryStats[countryName].wars),
          filteredTotal: filteredTotal,
          filteredWarDeaths: filteredWarDeaths
        };
      } else {
        // No data for this country
        feature.properties.warData = null;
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

    // Update polygon data and colors
    globe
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
          // Create war-specific death information for tooltip
          let warDeathsHtml = '';
          
          if (d.filteredWarDeaths) {
            // Sort wars by death count (highest first)
            const sortedWars = Object.entries(d.filteredWarDeaths)
              .sort((a, b) => b[1] - a[1])
              .map(([warName, deaths]) => {
                // Round to nearest integer for display
                const roundedDeaths = Math.round(deaths);
                if (roundedDeaths > 0) {
                  return { name: warName, deaths: roundedDeaths.toLocaleString() };
                }
                return null;
              })
              .filter(entry => entry !== null); // Remove empty entries
            
            if (sortedWars.length > 0) {
              warDeathsHtml = '<table class="tooltip-table">';
              sortedWars.forEach(war => {
                warDeathsHtml += `<tr><td class="war-name">${war.name}</td><td class="war-deaths">${war.deaths} deaths</td></tr>`;
              });
              warDeathsHtml += '</table>';
            }
          }
          
          // Simplified tooltip without period display
          return `
            <div class="tooltip-content">
              <strong>${countryName}</strong><br/>
              Total Deaths: ${d.totalDeaths.toLocaleString()}<br/>
              <hr>
              <strong>Wars:</strong><br/>
              ${warDeathsHtml}
            </div>
          `;
        }
        return `<div class="tooltip-content"><strong>${countryName}</strong><br/>No recorded battle deaths.</div>`;
      });
    
    // Handle animation based on state
    if (resetAnimation || !animationHasRun) {
      // Initial animation or reset requested
      globe
        .polygonsTransitionDuration(0) // Set initial transition duration to 0 for immediate flat state
        .polygonAltitude(0.01); // Start with all countries flat
      
      // Animate countries rising after a delay
      setTimeout(() => {
        // Zoom out while countries rise
        globe.pointOfView({ altitude: 6 }, 4000); // End with the original zoom level (altitude: 6)
        
        globe
          .polygonsTransitionDuration(4000) // Slow transition over 4 seconds
          .polygonAltitude(feat => {
            const d = feat.properties.warData;
            return d && d.totalDeaths > 0 ? Math.max(0.01, Math.sqrt(d.totalDeaths) * 8e-4) : 0.01;
          });
          
        animationHasRun = true;
      }, 1000); // Wait 3 seconds before starting the animation
    } else {
      // For slider updates, maintain heights but transition smoothly to new data
      globe
        .polygonsTransitionDuration(1000) // Smooth transition for updates
        .polygonAltitude(feat => {
          const d = feat.properties.warData;
          return d && d.totalDeaths > 0 ? Math.max(0.01, Math.sqrt(d.totalDeaths) * 8e-4) : 0.01;
        });
    }

    // --- 4. Legend Setup ---
    const legend = d3.select('.legend');
    legend.selectAll('*').remove(); // Clear previous legend
    legend.append('h3').text('Total Battle Deaths');

    // Create legend with red color scale showing ranges instead of individual numbers
    const legendData = [
      { color: `rgba(200, 0, 0, 0.9)`, label: `${(Math.round(maxDeaths * 0.75 / 1000) * 1000).toLocaleString()} - ${(Math.round(maxDeaths / 1000) * 1000).toLocaleString()}` },
      { color: `rgba(200, 0, 0, 0.6)`, label: `${(Math.round(maxDeaths * 0.25 / 1000) * 1000).toLocaleString()} - ${(Math.round(maxDeaths * 0.75 / 1000) * 1000).toLocaleString()}` },
      { color: `rgba(200, 0, 0, 0.3)`, label: `${(Math.round(maxDeaths * 0.05 / 1000) * 1000).toLocaleString()} - ${(Math.round(maxDeaths * 0.25 / 1000) * 1000).toLocaleString()}` },
      { color: `rgba(200, 0, 0, 0.1)`, label: `1 - ${(Math.round(maxDeaths * 0.05 / 1000) * 1000).toLocaleString()}` },
    ];

    legendData.forEach(item => {
      const legendItem = legend.append('div').attr('class', 'legend-item');
      legendItem.append('div').attr('class', 'color-box').style('background-color', item.color);
      legendItem.append('span').text(item.label);
    });
  }

  // Extract year range from data for the slider
  const years = masterListData
    .map(d => [parseInt(d.warstrtyr) || 0, parseInt(d.warendyr) || 0])
    .flat()
    .filter(y => y > 0);
  
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);

  // Initialize the year slider
  const yearSliderData = masterListData.map(d => ({
    startYear: parseInt(d.warstrtyr) || 0,
    endYear: parseInt(d.warendyr) || 0
  })).filter(d => d.startYear > 0 && d.endYear > 0);

  // Initialize the slider
  const slider = createYearSlider({
    container: '#year-slider',
    startLabel: '#start-year-label',
    endLabel: '#end-year-label',
    resetButton: '#reset-slider-button',
    data: yearSliderData,
    onUpdate: (startYear, endYear) => {
      filterStartYear = parseInt(startYear);
      filterEndYear = parseInt(endYear);
      processData(false); // Update without resetting animation
    },
    onReset: () => {
      filterStartYear = null;
      filterEndYear = null;
      processData(true); // Reset with animation
    }
  });

  // Initial data processing with animation
  processData(true);

  // Set up auto-rotation
  globe.controls().autoRotate = true;
  globe.controls().autoRotateSpeed = 0.9;
});