/**
 * Custom globe configuration for war-involvement visualization
 */

// Override the initGlobe function specifically for war-involvement
function initGlobe(containerId) {
  const globe = Globe(document.getElementById(containerId))
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-dark.jpg')
    .backgroundImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png');
  
  // Disable automatic rotation for this visualization
  const controls = globe.controls();
  controls.autoRotate = false;
  
  return globe;
}
