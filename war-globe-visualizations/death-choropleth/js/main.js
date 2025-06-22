// Main JavaScript for War Globe Death Choropleth visualization

// Load country data and conflict data
Promise.all([
  d3.json('../shared/data/ne_110m_admin_0_countries.geojson'),
  d3.json('../shared/data/MasterList_v9.json')
]).then(([countriesData, conflictData]) => {
  // Process conflict data to calculate deaths per country
  const countryDeaths = {};
  
  // Process each conflict record to count deaths by country
  conflictData.forEach(conflict => {
    // Process deaths for actor countries
    if (conflict.ActorCountry) {
      const actorCountry = normalizeCountryName(conflict.ActorCountry);
      const deaths = parseDeathCount(conflict.DeathsCausedOrSuffered);
      
      if (!countryDeaths[actorCountry]) {
        countryDeaths[actorCountry] = 0;
      }
      countryDeaths[actorCountry] += deaths;
    }
    
    // Process deaths for target countries
    if (conflict.TargetCountries) {
      const targetCountries = conflict.TargetCountries.split(',').map(c => normalizeCountryName(c.trim()));
      const deaths = parseDeathCount(conflict.DeathsCausedOrSuffered);
      
      targetCountries.forEach(country => {
        if (!countryDeaths[country]) {
          countryDeaths[country] = 0;
        }
        countryDeaths[country] += deaths;
      });
    }
  });
  
  // Find min and max death counts for scaling
  const deathValues = Object.values(countryDeaths).filter(val => val > 0);
  const minDeaths = Math.min(...deathValues);
  const maxDeaths = Math.max(...deathValues);
  
  console.log(`Death count range: ${minDeaths} to ${maxDeaths}`);
  
  // Create color scale from green to red
  const colorScale = d3.scaleSequential()
    .domain([Math.log(minDeaths || 1), Math.log(maxDeaths)])
    .interpolator(d3.interpolate("green", "red"));
  
  // Function to get color for a country based on death count
  const getCountryColor = (feature) => {
    const countryName = feature.properties.NAME;
    const normalizedName = normalizeCountryName(countryName);
    const deaths = countryDeaths[normalizedName] || 0;
    
    if (deaths === 0) {
      return 'rgba(100, 100, 100, 0.6)'; // More visible gray for countries with unknown data
    }
    
    return colorScale(Math.log(deaths));
  };
  
  // Create the globe visualization
  const globe = initGlobe('globeViz');
  
  // Configure choropleth visualization
  globe
    .polygonsData(countriesData.features.filter(d => d.properties.ISO_A2 !== 'AQ')) // Filter out Antarctica
    .polygonAltitude(0.06)
    .polygonCapColor(getCountryColor)
    .polygonSideColor(() => 'rgba(0, 50, 0, 0.15)')
    .polygonStrokeColor(() => '#111')
    .polygonLabel(({ properties: d }) => {
      const countryName = normalizeCountryName(d.NAME);
      const deaths = countryDeaths[countryName] || 0;
      
      return `
        <div class="country-tooltip">
          <b>${d.NAME}</b><br />
          Total War Deaths: <b>${deaths.toLocaleString()}</b>
        </div>
      `;
    })
    .onPolygonHover(hoverD => globe
      .polygonAltitude(d => d === hoverD ? 0.12 : 0.06)
      .polygonCapColor(d => d === hoverD ? 'steelblue' : getCountryColor(d))
    )
    .polygonsTransitionDuration(300);
  
  // Check if we're in an iframe
  if (window !== window.parent) {
    document.body.classList.add('in-iframe');
  }
});

// Helper function to parse death counts from various formats
function parseDeathCount(deathValue) {
  if (!deathValue) return 0;
  
  // If it's already a number, return it
  if (typeof deathValue === 'number') {
    return deathValue;
  }
  
  // Try to parse as number, removing any non-numeric characters
  const parsed = parseInt(deathValue.toString().replace(/[^0-9]/g, ''));
  return isNaN(parsed) ? 0 : parsed;
}
