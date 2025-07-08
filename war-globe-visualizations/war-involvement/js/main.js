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
        .polygonsTransitionDuration(300)
        .pointOfView({ lat: 38.8566, lng: 12.3522, altitude: 2.5 });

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
        Object.values(processedData).forEach(data => {
            if (data.count > maxInvolvement) maxInvolvement = data.count;
        });
        
        colorScale.domain([0, maxInvolvement]);

        // Update the legend gradient with the current color scale
        updateLegendGradient(colorScale);

        world.polygonsData(countries)
            .polygonLabel(({ properties: d }) => {
                const countryData = processedData[d.ADMIN];
                if (!countryData || countryData.count === 0) {
                    return `<b>${d.ADMIN}</b><br />War Involvements: 0`;
                }

                const involvementText = `<b>${d.ADMIN}</b><br />War Involvements: ${countryData.count}`;
                const hr = '<hr style="margin: 4px 0;">';
                const relatedCountriesList = Array.from(countryData.relatedCountries).join('<br>');
                
                let relatedText = '';
                if (role === 'initiator') {
                    relatedText = `<b>Attacked:</b><br>${relatedCountriesList}`;
                } else {
                    relatedText = `<b>Attacked by:</b><br>${relatedCountriesList}`;
                }

                return `${involvementText}${hr}${relatedText}`;
            })
            .polygonCapColor(({ properties: d }) => {
                const countryData = processedData[d.ADMIN];
                const involvement = countryData ? countryData.count : 0;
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
        const warStats = {}; // Holds separate stats for initiator and target roles

        if (!data) return {};

        const ensureCountryData = (countryName) => {
            if (!warStats[countryName]) {
                warStats[countryName] = {
                    initiator: { count: 0, relatedCountries: new Set() },
                    target: { count: 0, relatedCountries: new Set() }
                };
            }
        };

        const geoJsonCountryNames = {};
        if (countries) {
            countries.forEach(c => {
                const adminName = c.properties.ADMIN;
                geoJsonCountryNames[adminName.toLowerCase()] = adminName;
            });
        }

        function getGeoJsonName(csvCountryName) {
            if (!csvCountryName) return null;
            const directMatch = geoJsonCountryNames[csvCountryName.toLowerCase()];
            if (directMatch) return directMatch;
            const mappedName = countryNameMap[csvCountryName];
            if (mappedName) {
                const mappedMatch = geoJsonCountryNames[mappedName.toLowerCase()];
                if (mappedMatch) return mappedMatch;
            }
            return null;
        }

        data.forEach(d => {
            const year = +d.start_year || +d.warstrtyr;
            if (year < startYear || year > endYear) {
                return;
            }

            const countryA = getGeoJsonName(d.statea_name);
            const countryB = getGeoJsonName(d.stateb_name);

            if (!countryA || !countryB) return;

            const roleA = +d.warolea;
            const roleB = +d.waroleb;

            ensureCountryData(countryA);
            ensureCountryData(countryB);

            // Handle A's role
            if (roleA === 1 || roleA === 2) { // A is initiator
                warStats[countryA].initiator.count++;
                warStats[countryA].initiator.relatedCountries.add(countryB);
            } else if (roleA === 3 || roleA === 4) { // A is target
                warStats[countryA].target.count++;
                warStats[countryA].target.relatedCountries.add(countryB);
            }

            // Handle B's role
            if (roleB === 1 || roleB === 2) { // B is initiator
                warStats[countryB].initiator.count++;
                warStats[countryB].initiator.relatedCountries.add(countryA);
            } else if (roleB === 3 || roleB === 4) { // B is target
                warStats[countryB].target.count++;
                warStats[countryB].target.relatedCountries.add(countryA);
            }
        });

        // Select and return the data for the currently active role
        const finalInvolvementData = {};
        Object.keys(warStats).forEach(country => {
            const roleData = warStats[country][selectedRole];
            if (roleData && roleData.count > 0) {
                finalInvolvementData[country] = {
                    ...roleData,
                    count: Math.ceil(roleData.count / 2) // Divide by 2 and round up
                };
            }
        });

        return finalInvolvementData;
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
