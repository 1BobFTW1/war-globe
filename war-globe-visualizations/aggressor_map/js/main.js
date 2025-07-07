// Main JavaScript for Aggressor Map Visualization

// Load data as needed
Promise.all([
  d3.json('../shared/data/ne_110m_admin_0_countries.geojson'),
  d3.json('../shared/data/MasterList_v9.json')
]).then(([countriesData, warData]) => {
  // Initialize the globe with a custom dark earth texture
  const globe = new Globe(document.getElementById('globeViz'))
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-dark.jpg')
    .backgroundImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png');
  
  // Calculate total deaths caused by each country
  const deathsByCountry = {};
  
  warData.forEach(entry => {
    const country = normalizeCountryName(entry.ActorCountry);
    if (!deathsByCountry[country]) {
      deathsByCountry[country] = 0;
    }
    deathsByCountry[country] += parseInt(entry.DeathsCausedOrSuffered) || 0;
  });
  
  // Log top 10 countries by death count for debugging
  const sortedCountries = Object.entries(deathsByCountry)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  
  console.log('Top 10 countries by deaths caused:');
  sortedCountries.forEach(([country, deaths]) => {
    console.log(`${country}: ${deaths.toLocaleString()}`);
  });
  
  // Find the maximum deaths for scaling
  const maxDeaths = Math.max(...Object.values(deathsByCountry));
  console.log('Maximum deaths:', maxDeaths.toLocaleString());
  
  // Add country ISO codes to the deathsByCountry object
  countriesData.features.forEach(feature => {
    const countryName = feature.properties.NAME;
    const normalizedName = normalizeCountryName(countryName);
    if (deathsByCountry[normalizedName] !== undefined) {
      feature.properties.DEATHS = deathsByCountry[normalizedName];
    } else {
      feature.properties.DEATHS = 0;
    }
  });
  
  // Configure visualization-specific settings
  globe
    .pointOfView({ altitude: 4 }, 5000)
    .polygonCapColor(feat => {
      const deaths = feat.properties.DEATHS || 0;
      // Red color with opacity based on deaths
      return deaths > 0 ? `rgba(200, 0, 0, ${Math.min(0.9, Math.max(0.1, deaths / maxDeaths))})` : 'rgba(200, 200, 200, 0.1)';
    })
    .polygonSideColor(() => 'rgba(150, 0, 0, 0.1)')
    .polygonStrokeColor(() => 'rgba(255, 255, 255, 0.3)')
    .polygonLabel(({ properties: d }) => `
      <b>${d.NAME || d.ADMIN}</b> <br />
      Deaths Caused: <i>${d.DEATHS ? d.DEATHS.toLocaleString() : 0}</i>
    `);
  
  // Auto-rotate
  globe.controls().autoRotate = true;
  globe.controls().autoRotateSpeed = 1.8;
  
  // Start with flat countries
  globe.polygonsData(countriesData.features)
    .polygonAltitude(0.01);
  
  // After a delay, animate countries to heights based on deaths
  setTimeout(() => {
    globe
      .polygonsTransitionDuration(4000)
      .polygonAltitude(feat => {
        const deaths = feat.properties.DEATHS || 0;
        // Calculate height based on deaths, using a square root scale for better visualization
        // Increased scaling factor to make differences more visible
        return Math.max(0.01, Math.sqrt(deaths) * 8e-4);
      });
  }, 3000);
});
