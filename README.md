# War Globe Project

## Overview

War Globe is an interactive 3D globe visualization of historical conflicts showing aggressor-victim relationships as animated arcs. The project visualizes historical conflict data from the MasterList dataset, displaying arcs representing "bombs" thrown from aggressor countries to victim countries. The thickness of each arc represents the intensity of the conflict based on casualty counts.

<p align="center">
   <img width="70%" src="./war-globe-visualizations/arc-connections/preview.png" alt="War Globe Preview">
</p>

## Features

- Interactive 3D globe visualization using Globe.GL
- Animated arcs showing conflict relationships between countries
- Color-coded arcs based on conflict type:
  - Red: Standard aggressor-initiated conflicts
  - Orange: High-casualty conflicts (>10,000 deaths)
  - Purple: World Wars
- Dynamic arc heights based on distance to prevent visual issues with long-distance connections
- Hover labels showing detailed conflict information
- Automatic globe rotation for better exploration

## Project Structure

The project is organized in a modular way to support multiple visualizations:

```
war-globe/
├── package.json            # Project dependencies and scripts
├── war-globe-visualizations/  # Main visualizations directory
│   ├── index.html          # Entry point with visualization selector
│   ├── arc-connections/    # Arc connections visualization
│   │   ├── index.html      # Visualization HTML
│   │   ├── css/           # Visualization-specific styles
│   │   └── js/            # Visualization-specific scripts
│   ├── shared/            # Shared resources
│   │   ├── css/           # Common CSS styles
│   │   ├── js/            # Shared JavaScript utilities
│   │   └── data/          # Shared datasets
│   └── _template/         # Template for creating new visualizations
```

## Available Visualizations

* **Arc Connections** - Visualizes historical conflicts with arcs connecting countries involved in conflicts. The color and height of arcs represent different characteristics of the conflicts.

## Data Sources

The visualization uses two main datasets:
1. **MasterList_v9.json** - Contains historical conflict data with fields for aggressor countries, victim countries, death counts, and other metadata
2. **ne_110m_admin_0_countries.geojson** - Contains country boundaries with properties including names, ISO codes, and coordinates

## Adding New Visualizations

To add a new visualization:

1. Copy the `_template` directory and rename it to your visualization name
2. Implement your visualization using the shared resources
3. Update the main `index.html` file to include your visualization in the dropdown menu

## Development

### Prerequisites

- Node.js and npm

### Setup

```bash
npm install
```

### Running the project

The project can be run using the development server:

```bash
npm run dev
```

Or served using a static file server:

```bash
npx http-server
```

Then open your browser and navigate to:
```
http://127.0.0.1:8080/war-globe-visualizations/
```

## Technologies Used

- [Globe.GL](https://github.com/vasturiano/globe.gl) - WebGL-powered 3D globe visualization
- [D3.js](https://d3js.org/) - Data loading and processing
- [Three.js](https://threejs.org/) - 3D rendering (via Globe.GL)

## Acknowledgments

- Natural Earth for the country boundary data
- Globe.GL library by Vasco Asturiano for the 3D globe visualization framework
- MasterList dataset for historical conflict data

## License

This project is open source and available under the MIT License.
