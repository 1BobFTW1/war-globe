document.addEventListener('DOMContentLoaded', () => {
    const globeContainer = document.getElementById('globeViz');

    let countries, allWarData;
    let role = 'initiator'; // 'initiator' or 'target'
    let yearRange = [1816, 2010];

    const colorScale = d3.scaleSequentialPow(d3.interpolateYlOrRd).exponent(0.5);

    // Country name mapping to handle mismatches between CSV and GeoJSON
    const countryNameMap = {
        'United States of America': 'United States',
        'United Kingdom': 'United Kingdom of Great Britain and Northern Ireland',
        'Russia': 'Russian Federation',
        'Korea': 'South Korea',
        'Vietnam': 'Vietnam, Democratic Republic of',
        'Iran': 'Iran, Islamic Republic of',
        // Add more mappings as needed
    };

    const world = Globe()
        (globeContainer)
        .globeImageUrl('//unpkg.com/three-globe/example/img/earth-night.jpg')
        .backgroundImageUrl('//unpkg.com/three-globe/example/img/night-sky.png')
        .polygonCapColor(() => 'rgba(200, 200, 200, 0.7)')
        .polygonSideColor(() => 'rgba(0, 100, 0, 0.15)')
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

        // First pass: count involvements based on CSV data
        data.forEach(d => {
            // Check if we have valid year data
            const year = +d.start_year || +d.warstrtyr;
            if (year >= startYear && year <= endYear) {
                const roleA = +d.warolea;
                const roleB = +d.waroleb;

                const isInitiatorA = roleA === 1 || roleA === 2;
                const isTargetA = roleA === 3 || roleA === 4;
                const isInitiatorB = roleB === 1 || roleB === 2;
                const isTargetB = roleB === 3 || roleB === 4;
                
                // Get country names
                let countryA = d.statea_name;
                let countryB = d.stateb_name;
                
                // Map country names to match GeoJSON
                if (countryNameMap[countryA]) countryA = countryNameMap[countryA];
                if (countryNameMap[countryB]) countryB = countryNameMap[countryB];

                if (selectedRole === 'initiator') {
                    if (isInitiatorA) involvementCounts[countryA] = (involvementCounts[countryA] || 0) + 1;
                    if (isInitiatorB) involvementCounts[countryB] = (involvementCounts[countryB] || 0) + 1;
                } else { // target
                    if (isTargetA) involvementCounts[countryA] = (involvementCounts[countryA] || 0) + 1;
                    if (isTargetB) involvementCounts[countryB] = (involvementCounts[countryB] || 0) + 1;
                }
            }
        });

        // Second pass: map country names from CSV to GeoJSON and handle name differences
        const geoJSONCountryMap = {};
        if (countries) {
            countries.forEach(country => {
                const admin = country.properties.ADMIN;
                geoJSONCountryMap[admin.toLowerCase()] = admin;
            });
        
            // Try to map CSV country names to GeoJSON country names
            Object.keys(involvementCounts).forEach(csvCountry => {
                // Try exact match (case insensitive)
                const geoCountry = geoJSONCountryMap[csvCountry.toLowerCase()];
                if (geoCountry && geoCountry !== csvCountry) {
                    involvementCounts[geoCountry] = involvementCounts[csvCountry];
                    // Don't delete the original to avoid confusion
                }
            });
        }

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

        // Slider setup
        const slider = document.getElementById('year-slider');
        const rangeLabel = document.getElementById('year-range-label');
        const minYear = 1816;
        const maxYear = 2010;

        // Create slider
        noUiSlider.create(slider, {
            start: [minYear, maxYear],
            connect: true,
            range: {
                'min': minYear,
                'max': maxYear
            },
            step: 1,
            tooltips: true,
            format: {
                to: value => Math.round(value),
                from: value => Number(value)
            }
        });

        // Update label when slider changes
        slider.noUiSlider.on('update', (values) => {
            const [start, end] = values.map(Number);
            rangeLabel.textContent = `${Math.round(start)} - ${Math.round(end)}`;
        });

        // Update visualization when slider changes
        slider.noUiSlider.on('set', (values) => {
            yearRange = values.map(Number).map(Math.round);
            updateVisualization();
        });

        // Reset button functionality
        document.getElementById('reset-years').addEventListener('click', () => {
            slider.noUiSlider.set([minYear, maxYear]);
            yearRange = [minYear, maxYear];
            updateVisualization();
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
