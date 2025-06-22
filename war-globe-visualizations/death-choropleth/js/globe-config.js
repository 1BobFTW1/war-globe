/**
 * Custom globe configuration for death-choropleth visualization
 */

// Override the initGlobe function specifically for death-choropleth
function initGlobe(containerId) {
  const globe = new Globe(document.getElementById(containerId))
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg')
    .backgroundImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png');
  
  // Disable automatic rotation for this visualization
  const controls = globe.controls();
  controls.autoRotate = false;
  
  return globe;
}
