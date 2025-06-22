# War Globe Project

## Overview

War Globe is an interactive 3D globe visualization of historical conflicts. The project visualizes historical conflict data in multiple ways, offering different perspectives on global conflicts throughout history.

## Features

- Interactive 3D globe visualization using Globe.GL
- Multiple visualization types offering different perspectives on conflict data
- Easy switching between visualizations via an intuitive button interface
- Hover interactions showing detailed information about countries and conflicts
- Color-coded visualizations to represent different data aspects (conflict types, death counts)
- Responsive design that works across different screen sizes

## Quick Start Guide

### Prerequisites

- [Node.js](https://nodejs.org/) (v12 or higher)
- npm (comes with Node.js)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/war-globe.git
   cd war-globe
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Project

1. Start the development server:
   ```bash
   npm run dev
   ```
   This will start the build process in watch mode but does not serve the files.

2. In a separate terminal, start a static file server:
   ```bash
   npx http-server -p 8081
   ```
   This will serve the project files on port 8081.

3. Open your browser and navigate to:
   ```
   http://127.0.0.1:8081/war-globe-visualizations/
   ```

4. Use the buttons at the top of the page to switch between different visualizations.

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
│   ├── death-choropleth/  # Death count choropleth visualization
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

* **Arc Connections** - Visualizes historical conflicts with arcs connecting countries involved in conflicts. The color and height of arcs represent different characteristics of the conflicts:
  - Red: Standard aggressor-initiated conflicts
  - Orange: High-casualty conflicts (>10,000 deaths)
  - Purple: World Wars
  - Dynamic arc heights based on distance to prevent visual issues with long-distance connections

* **Death Map** - Displays countries colored based on the total number of deaths from conflicts:
  - Green: Countries with fewer casualties
  - Red: Countries with the highest number of casualties
  - Gray: Countries with unknown death counts
  - Hover over countries to see detailed death statistics

## Data Sources

The visualization uses two main datasets located in the `shared/data` directory:

1. **MasterList_v9.json** - Contains historical conflict data with fields for:
   - Conflict names and types
   - Actor and target countries
   - Death counts
   - Start and end years
   - Geographic regions
   - Data sources

2. **ne_110m_admin_0_countries.geojson** - Contains country boundaries with properties including:
   - Country names and ISO codes
   - Geographic coordinates
   - Population data
   - Regional classifications

## Technologies Used

- [Globe.GL](https://github.com/vasturiano/globe.gl) - WebGL-powered 3D globe visualization
- [D3.js](https://d3js.org/) - Data loading, processing, and color scales
- [Three.js](https://threejs.org/) - 3D rendering (used by Globe.GL)
- [ES6 JavaScript](https://www.ecma-international.org/ecma-262/6.0/) - Modern JavaScript features

## Browser Compatibility

The project works best in modern browsers that support WebGL:
- Chrome (recommended)
- Firefox
- Safari
- Edge

## Adding New Visualizations

To add a new visualization:

1. Copy the `_template` directory and rename it to your visualization name:
   ```bash
   cp -r war-globe-visualizations/_template war-globe-visualizations/your-visualization-name
   ```

2. Implement your visualization using the shared resources.

3. Update the main `index.html` file to include your visualization in the button selector:
   ```html
   <button data-viz="your-visualization-name">
     Your Visualization Name
   </button>
   ```

## License and Acknowledgments

### License

This project is open source and available under the [MIT License](LICENSE).

### Acknowledgments

- Natural Earth for the country boundary data
- Globe.GL library by Vasco Asturiano for the 3D globe visualization framework
- MasterList dataset for historical conflict data

## License

This project is open source and available under the MIT License.
