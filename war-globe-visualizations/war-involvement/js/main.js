document.addEventListener('DOMContentLoaded', () => {
    let countries, allWarData;
    let role = 'initiator'; // 'initiator' or 'target'
    let yearRange = [1816, 2010];

    const colorScale = d3.scaleSequentialPow(d3.interpolateYlOrRd).exponent(0.5);

    // Country name mapping to handle mismatches between CSV and GeoJSON
    const countryNameMap = {
        'United States': 'United States of America',
        'UK': 'United Kingdom of Great Britain and Northern Ireland',
        'Russia': 'Russian Federation',
        'USSR': 'Russian Federation',
        'Korea': 'Korea, Republic of',
        'North Korea': 'Korea, Democratic People\'s Republic of',
        'Vietnam': 'Viet Nam',
        'Iran': 'Iran, Islamic Republic of',
        'Turkey': 'Türkiye',
        'Syria': 'Syrian Arab Republic',
        'Venezuela': 'Venezuela, Bolivarian Republic of',
        'Tanzania': 'Tanzania, United Republic of',
        'North Yemen': 'Yemen',
        'South Yemen': 'Yemen',
        'Yemen': 'Yemen',
        'Laos': 'Lao People\'s Democratic Republic',
        'Congo': 'Congo, Democratic Republic of the',
        'Macedonia': 'North Macedonia',
        'Czech Republic': 'Czechia',
        // Add more mappings as needed
    };

    // Initialize globe
    const world = Globe()
        (document.getElementById('globeViz'))
        .globeImageUrl('//unpkg.com/three-globe/example/img/earth-dark.jpg')
        .backgroundImageUrl('//unpkg.com/three-globe/example/img/night-sky.png')
        .polygonCapColor(() => 'rgba(200, 200, 200, 0.7)')
        .polygonSideColor(() => 'rgba(150, 150, 150, 0.1)')
        .polygonStrokeColor(() => '#111')
        .polygonsTransitionDuration(300);

    // Fetch data
    Promise.all([
        fetch('https://raw.githubusercontent.com/vasturiano/globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson').then(res => res.json()),
        fetch('/war-globe-visualizations/shared/data/MasterList.csv').then(res => res.text()).then(d3.csvParse)
    ]).then(([countriesGeo, warData]) => {
        countries = countriesGeo.features;
        allWarData = warData;

        setupControls();
        updateVisualization();
    });

    function updateVisualization() {
        const processedData = processWarData(allWarData, role, yearRange);
        
        // Find the maximum involvement for color scaling
        let maxInvolvement = 0;
        countries.forEach(country => {
            const countryName = country.properties.ADMIN;
            const involvement = processedData[countryName] || 0;
            if (involvement > maxInvolvement) maxInvolvement = involvement;
        });
        
        colorScale.domain([0, maxInvolvement]);

        // Update the legend gradient with the current color scale
        updateLegendGradient(colorScale);

        world.polygonsData(countries)
            .polygonLabel(({ properties: d }) => {
                const involvement = processedData[d.ADMIN] || 0;
                return `<b>${d.ADMIN}</b><br />War Involvements: ${involvement}`;
            })
            .polygonCapColor(({ properties: d }) => {
                const involvement = processedData[d.ADMIN] || 0;
                return involvement > 0 ? colorScale(involvement) : 'rgba(100, 100, 100, 0.3)';
            })
            // Use a fixed base altitude for all countries (no lifting on data change)
            .polygonAltitude(0.02)
            .onPolygonHover(hoverD => world
                // Only change altitude on hover, keep original color
                .polygonAltitude(d => d === hoverD ? 0.12 : 0.02)
            );
    }

    function processWarData(data, selectedRole, [startYear, endYear]) {
        const involvementCounts = {};

        if (!data) return involvementCounts;

        // Create a map for quick, case-insensitive lookup of GeoJSON country names
        const geoJsonCountryNames = {};
        if (countries) {
            countries.forEach(c => {
                const adminName = c.properties.ADMIN;
                geoJsonCountryNames[adminName.toLowerCase()] = adminName;
            });
        }

        // Helper to find the canonical GeoJSON name for a country from the CSV
        function getGeoJsonName(csvCountryName) {
            if (!csvCountryName) return null;

            // 1. Try direct match (case-insensitive)
            const directMatch = geoJsonCountryNames[csvCountryName.toLowerCase()];
            if (directMatch) return directMatch;

            // 2. Try the predefined name map
            const mappedName = countryNameMap[csvCountryName];
            if (mappedName) {
                const mappedMatch = geoJsonCountryNames[mappedName.toLowerCase()];
                if (mappedMatch) return mappedMatch;
            }
            
            // If no match is found, log it for debugging
            // console.log(`No match found for: ${csvCountryName}`);
            return null;
        }

        // Count involvements
        data.forEach(d => {
            const year = +d.start_year || +d.warstrtyr;
            if (year >= startYear && year <= endYear) {
                const roleA = +d.warolea;
                const roleB = +d.waroleb;

                const isInitiatorA = roleA === 1 || roleA === 2;
                const isTargetA = roleA === 3 || roleA === 4;
                const isInitiatorB = roleB === 1 || roleB === 2;
                const isTargetB = roleB === 3 || roleB === 4;

                const countryA = getGeoJsonName(d.statea_name);
                const countryB = getGeoJsonName(d.stateb_name);

                if (selectedRole === 'initiator') {
                    if (isInitiatorA && countryA) involvementCounts[countryA] = (involvementCounts[countryA] || 0) + 1;
                    if (isInitiatorB && countryB) involvementCounts[countryB] = (involvementCounts[countryB] || 0) + 1;
                } else { // target
                    if (isTargetA && countryA) involvementCounts[countryA] = (involvementCounts[countryA] || 0) + 1;
                    if (isTargetB && countryB) involvementCounts[countryB] = (involvementCounts[countryB] || 0) + 1;
                }
            }
        });

        return involvementCounts;
    }
    
    // Update legend gradient based on color scale
    function updateLegendGradient(colorScale) {
        const legendGradient = document.querySelector('.legend-gradient');
        
        // Create gradient from min to max color
        const gradientSteps = 10;
        let gradientCSS = 'linear-gradient(to right';
        
        for (let i = 0; i <= gradientSteps; i++) {
            const value = i / gradientSteps;
            const color = colorScale(colorScale.domain()[1] * value);
            gradientCSS += `, ${color} ${value * 100}%`;
        }
        gradientCSS += ')';
        
        legendGradient.style.background = gradientCSS;
    }

    function setupControls() {
        // Tabs
        document.getElementById('initiatorBtn').addEventListener('click', () => switchRole('initiator'));
        document.getElementById('targetBtn').addEventListener('click', () => switchRole('target'));

        // Create the year slider using the shared implementation
        const slider = createYearSlider({
            container: '#year-slider',
            startLabel: '#start-year-label',
            endLabel: '#end-year-label',
            resetButton: '#reset-slider-button',
            data: allWarData,
            onUpdate: (startYear, endYear) => {
                yearRange = [startYear, endYear];
                updateVisualization();
            }
        });
    }

    function switchRole(newRole) {
        role = newRole;
        document.getElementById('initiatorBtn').classList.toggle('active', newRole === 'initiator');
        document.getElementById('targetBtn').classList.toggle('active', newRole === 'target');
        updateVisualization();
    }

    window.addEventListener('resize', () => {
        world.width(window.innerWidth);
        world.height(window.innerHeight);
    });
});
