/**
 * Datenverarbeitung für die Kriegsbeteiligung-Choropleth-Visualisierung
 * Verarbeitet die Kriegsdaten und zählt Beteiligungen nach Ländern
 */

class WarDataProcessor {
  constructor() {
    this.countryInvolvementData = {
      asInitiator: {},  // Land -> Anzahl der Beteiligungen als Initiator
      asTarget: {}      // Land -> Anzahl der Beteiligungen als Target
    };
  }

  /**
   * Verarbeitet die Kriegsdaten und zählt die Beteiligungen pro Land
   * @param {Array} warData - Die Kriegsdaten aus New-MasterList.json
   */
  processWarData(warData) {
    // Zurücksetzen der Zähler
    this.countryInvolvementData = {
      asInitiator: {},
      asTarget: {}
    };

    // Verarbeite jeden Kriegsdatensatz
    warData.forEach(war => {
      // Rollen der Länder: 1 & 2 = Initiator, 3 & 4 = Target
      
      // Land A verarbeiten
      const countryA = war["StateA Current Name"];
      
      if (countryA) {
        if (war.warolea === 1 || war.warolea === 2) {
          // Land A war Initiator
          this.countryInvolvementData.asInitiator[countryA] = 
            (this.countryInvolvementData.asInitiator[countryA] || 0) + 1;
        } else if (war.warolea === 3 || war.warolea === 4) {
          // Land A war Target
          this.countryInvolvementData.asTarget[countryA] = 
            (this.countryInvolvementData.asTarget[countryA] || 0) + 1;
        }
      }

      // Land B verarbeiten
      const countryB = war["StateB Current Name"];
      
      if (countryB) {
        if (war.waroleb === 1 || war.waroleb === 2) {
          // Land B war Initiator
          this.countryInvolvementData.asInitiator[countryB] = 
            (this.countryInvolvementData.asInitiator[countryB] || 0) + 1;
        } else if (war.waroleb === 3 || war.waroleb === 4) {
          // Land B war Target
          this.countryInvolvementData.asTarget[countryB] = 
            (this.countryInvolvementData.asTarget[countryB] || 0) + 1;
        }
      }
    });

    return this.countryInvolvementData;
  }

  /**
   * Bereitet die Daten für die Choropleth-Visualisierung vor
   * @param {Object} geoJsonData - GeoJSON-Daten der Länder
   * @param {string} roleType - "asInitiator" oder "asTarget"
   * @returns {Object} - Aktualisierte GeoJSON-Daten mit Beteiligungszählung
   */
  prepareChoroplethData(geoJsonData, roleType = "asInitiator") {
    // Kopie der GeoJSON-Daten erstellen
    const enrichedGeoJson = JSON.parse(JSON.stringify(geoJsonData));
    const involvementData = this.countryInvolvementData[roleType];
    
    // Beteiligungsdaten zu den GeoJSON-Features hinzufügen
    enrichedGeoJson.features.forEach(feature => {
      const countryName = feature.properties.ADMIN || feature.properties.NAME;
      
      if (countryName) {
        // Prüfe auf Namensunterschiede zwischen den Datensätzen
        let involvement = involvementData[countryName] || 0;
        
        // Wenn kein direkter Treffer, versuche alternativen Namen zu finden
        if (involvement === 0) {
          // Finde das Land mit dem ähnlichsten Namen
          const matchedCountry = this.findClosestCountryName(countryName, Object.keys(involvementData));
          if (matchedCountry) {
            involvement = involvementData[matchedCountry];
          }
        }
        
        feature.properties.warInvolvement = involvement;
      } else {
        feature.properties.warInvolvement = 0;
      }
    });

    return enrichedGeoJson;
  }

  /**
   * Findet den ähnlichsten Ländernamen aus einer Liste
   * @param {string} name - Der zu suchende Ländername
   * @param {Array} countryNames - Liste der verfügbaren Ländernamen
   * @returns {string|null} - Der ähnlichste Ländername oder null
   */
  findClosestCountryName(name, countryNames) {
    // Einfache Namensanpassungen für häufige Unterschiede
    const countryMappings = {
      "United States of America": "United States",
      "USA": "United States",
      "UK": "United Kingdom",
      "Great Britain": "United Kingdom",
      "Russia": "Russian Federation",
      "North Korea": "Korea, Democratic People's Republic of",
      "South Korea": "Korea, Republic of",
      // Weitere Mappings können nach Bedarf hinzugefügt werden
    };

    // Prüfe, ob es eine direkte Zuordnung gibt
    if (countryMappings[name] && countryNames.includes(countryMappings[name])) {
      return countryMappings[name];
    }
    
    // Prüfe, ob der Name in der umgekehrten Zuordnung vorkommt
    const reverseMappingMatch = Object.keys(countryMappings).find(key => 
      countryMappings[key] === name && countryNames.includes(key)
    );
    
    if (reverseMappingMatch) {
      return reverseMappingMatch;
    }
    
    // Keine Übereinstimmung gefunden
    return null;
  }

  /**
   * Berechnet den maximalen Beteiligungswert
   * @param {string} roleType - "asInitiator" oder "asTarget"
   * @returns {number} - Der maximale Wert
   */
  getMaxInvolvementValue(roleType = "asInitiator") {
    const involvementData = this.countryInvolvementData[roleType];
    return Math.max(...Object.values(involvementData), 0);
  }
}

// Globale Instanz erstellen
const warDataProcessor = new WarDataProcessor();
