/**
 * Hauptlogik für die Kriegsbeteiligung-Choropleth-Visualisierung
 */

// Aktuelle Ansicht: "asInitiator" oder "asTarget"
let currentView = "asInitiator";

// DOM-Elemente
const initiatorTab = document.getElementById('initiatorTab');
const targetTab = document.getElementById('targetTab');
const maxValueElement = document.getElementById('maxValue');
const legendTitleElement = document.getElementById('legendTitle');

// Globus-Instanz
let globe;

// Farbskala für die Visualisierung
const colorScale = d3.scaleSequentialSqrt(d3.interpolateYlOrRd)
  .domain([0, 10]); // Standarddomäne, wird später aktualisiert

/**
 * Initialisiert die Tabs und fügt Event-Listener hinzu
 */
function initTabs() {
  // Event-Listener für die Tabs
  initiatorTab.addEventListener('click', () => {
    setActiveTab('asInitiator');
  });
  
  targetTab.addEventListener('click', () => {
    setActiveTab('asTarget');
  });
}

/**
 * Setzt den aktiven Tab und aktualisiert die Visualisierung
 * @param {string} viewType - Ansichtstyp: "asInitiator" oder "asTarget"
 */
function setActiveTab(viewType) {
  currentView = viewType;
  
  // UI-Aktualisierung
  if (viewType === "asInitiator") {
    initiatorTab.classList.add('active');
    targetTab.classList.remove('active');
    legendTitleElement.textContent = "Anzahl der Beteiligungen als Initiator";
  } else {
    initiatorTab.classList.remove('active');
    targetTab.classList.add('active');
    legendTitleElement.textContent = "Anzahl der Beteiligungen als Target";
  }
  
  // Visualisierung aktualisieren
  updateChoropleth();
}

/**
 * Aktualisiert die Choropleth-Visualisierung basierend auf der aktuellen Ansicht
 */
function updateChoropleth() {
  if (!enrichedGeoJson) return;
  
  // Daten für die aktuelle Ansicht aufbereiten
  const updatedGeoJson = warDataProcessor.prepareChoroplethData(countriesGeoJson, currentView);
  
  // Maximalen Wert ermitteln und Farbskala aktualisieren
  const maxValue = warDataProcessor.getMaxInvolvementValue(currentView);
  colorScale.domain([0, Math.max(1, maxValue)]);
  
  // Max-Wert in der Legende aktualisieren
  maxValueElement.textContent = maxValue;
  
  // Choropleth aktualisieren
  globe.polygonsData(updatedGeoJson.features)
    .polygonCapColor(feat => colorScale(feat.properties.warInvolvement || 0))
    .polygonLabel(({ properties: d }) => {
      const involvement = d.warInvolvement || 0;
      const roleType = currentView === "asInitiator" ? "Initiator" : "Target";
      return `
        <div class="country-tooltip">
          <b>${d.ADMIN || d.NAME}</b><br />
          Beteiligung als ${roleType}: <b>${involvement}</b>
        </div>
      `;
    });
}

// Halte globale Referenzen auf die Daten
let warData = null;
let countriesGeoJson = null;
let enrichedGeoJson = null;

/**
 * Lädt alle erforderlichen Daten und initialisiert die Visualisierung
 */
function init() {
  // Tabs initialisieren
  initTabs();
  
  // Globus initialisieren
  globe = Globe(document.getElementById('globeViz'))
    .globeImageUrl('//cdn.jsdelivr.net/npm/three-globe/example/img/earth-night.jpg')
    .backgroundImageUrl('//cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png')
    .polygonAltitude(0.06)
    .polygonSideColor(() => 'rgba(0, 100, 0, 0.15)')
    .polygonStrokeColor(() => '#111')
    .onPolygonHover(hoverD => {
      // Hover-Effekt: Hervorhebung des ausgewählten Landes
      globe.polygonAltitude(d => d === hoverD ? 0.12 : 0.06)
        .polygonCapColor(d => {
          if (d === hoverD) return 'steelblue';
          return d.properties ? colorScale(d.properties.warInvolvement || 0) : '#DDD';
        });
    })
    .polygonsTransitionDuration(300);
  
  // Daten laden
  Promise.all([
    d3.json('../shared/data/New-MasterList.json'),
    d3.json('../shared/data/ne_110m_admin_0_countries.geojson')
  ]).then(([warDataResult, geoJsonResult]) => {
    warData = warDataResult;
    countriesGeoJson = geoJsonResult;
    
    // Daten verarbeiten
    warDataProcessor.processWarData(warData);
    
    // Initiale Ansicht aktualisieren
    updateChoropleth();
  }).catch(error => {
    console.error('Fehler beim Laden der Daten:', error);
  });
}

// Initialisierung starten, sobald das Dokument geladen ist
window.addEventListener('DOMContentLoaded', init);
