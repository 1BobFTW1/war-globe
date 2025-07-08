document.addEventListener('DOMContentLoaded', () => {
    const globeContainer = document.getElementById('globeViz');

    let countries, allWarData;
    let role = 'initiator'; // 'initiator' or 'target'
    let yearRange = [1816, 2010];

    const colorScale = d3.scaleSequentialPow(d3.interpolateYlOrRd).exponent(0.3);

    const world = Globe()
        (globeContainer)
        .globeImageUrl('//unpkg.com/three-globe/example/img/earth-night.jpg')
        .backgroundImageUrl('//unpkg.com/three-globe/example/img/night-sky.png')
        .polygonCapColor(() => 'rgba(200, 200, 200, 0.7)')
        .polygonSideColor(() => 'rgba(0, 100, 0, 0.15)')
        .polygonStrokeColor(() => '#111');

    // Fetch data
    Promise.all([
        fetch('https://raw.githubusercontent.com/vasturiano/globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson').then(res => res.json()),
        fetch('../../shared/data/MasterList.csv').then(res => res.text()).then(d3.csvParse)
    ]).then(([countriesGeo, warData]) => {
        countries = countriesGeo.features;
        allWarData = warData;

        setupControls();
        updateVisualization();
    });

    function updateVisualization() {
        const processedData = processWarData(allWarData, role, yearRange);
        const maxInvolvement = Math.max(...Object.values(processedData));
        colorScale.domain([0, maxInvolvement]);

        world.polygonsData(countries)
            .polygonLabel(({ properties: d }) => {
                const involvement = processedData[d.ADMIN] || 0;
                return `<b>${d.ADMIN}</b><br />Involvements: ${involvement}`;
            })
            .polygonCapColor(({ properties: d }) => {
                const involvement = processedData[d.ADMIN] || 0;
                return involvement > 0 ? colorScale(involvement) : 'rgba(100, 100, 100, 0.5)';
            })
            .polygonAltitude(({ properties: d }) => {
                const involvement = processedData[d.ADMIN] || 0;
                return involvement > 0 ? Math.max(0.01, Math.sqrt(involvement) / Math.sqrt(maxInvolvement) * 0.5) : 0.01;
            })
            .polygonsTransitionDuration(300);
    }

    function processWarData(data, selectedRole, [startYear, endYear]) {
        const involvementCounts = {};

        data.forEach(d => {
            const year = +d.start_year;
            if (year >= startYear && year <= endYear) {
                const roleA = +d.warolea;
                const roleB = +d.waroleb;

                const isInitiatorA = roleA === 1 || roleA === 2;
                const isTargetA = roleA === 3 || roleA === 4;
                const isInitiatorB = roleB === 1 || roleB === 2;
                const isTargetB = roleB === 3 || roleB === 4;

                if (selectedRole === 'initiator') {
                    if (isInitiatorA) involvementCounts[d.statea_name] = (involvementCounts[d.statea_name] || 0) + 1;
                    if (isInitiatorB) involvementCounts[d.stateb_name] = (involvementCounts[d.stateb_name] || 0) + 1;
                } else { // target
                    if (isTargetA) involvementCounts[d.statea_name] = (involvementCounts[d.statea_name] || 0) + 1;
                    if (isTargetB) involvementCounts[d.stateb_name] = (involvementCounts[d.stateb_name] || 0) + 1;
                }
            }
        });
        return involvementCounts;
    }

    function setupControls() {
        // Tabs
        document.getElementById('initiatorBtn').addEventListener('click', () => switchRole('initiator'));
        document.getElementById('targetBtn').addEventListener('click', () => switchRole('target'));

        // Slider
        const slider = document.getElementById('year-slider');
        const startYearLabel = document.getElementById('start-year');
        const endYearLabel = document.getElementById('end-year');

        noUiSlider.create(slider, {
            start: [1816, 2010],
            connect: true,
            range: {
                'min': 1816,
                'max': 2010
            },
            step: 1,
            tooltips: [true, true],
            format: {
                to: value => Math.round(value),
                from: value => Number(value)
            }
        });

        slider.noUiSlider.on('update', (values, handle) => {
            const [start, end] = values;
            startYearLabel.textContent = start;
            endYearLabel.textContent = end;
        });

        slider.noUiSlider.on('set', (values) => {
            yearRange = values.map(Math.round);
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
