# War Globe Project

## Overview

War Globe is an interactive 3D globe visualization of historical conflicts from 1823 to 2003. The project visualizes historical conflict data in multiple ways, offering different perspectives on global conflicts throughout history. It features an engaging intro screen that leads to three distinct visualization modes.

## Features

- Engaging intro screen with interactive 3D globe and project information
- Interactive 3D globe visualization using Three-Globe and Globe.GL
- Three visualization types offering different perspectives on conflict data:
  - **Fatalities**: Geographic distribution of war deaths across the globe
  - **Connections**: Relationships between countries involved in conflicts
  - **Involvement**: Analysis of which countries initiated or were targets in wars
- Year slider for filtering conflicts by time period
- Hover interactions showing detailed information about countries and conflicts
- Color-coded visualizations to represent different data aspects (conflict types, death counts)
- Consistent styling and information panels across visualizations
- Responsive design that works across different screen sizes

## Quick Start Guide

### Prerequisites

- [Node.js](https://nodejs.org/) (v12 or higher)
- npm (comes with Node.js)

### Installation

1. Clone the repository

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
   npx http-server -p 8080 -c-1
   ```
   This will serve the project files on port 8080.

3. Open your browser and navigate to:
   ```
   http://127.0.0.1:8080/
   ```
   This will open the intro screen. Click "Enter Visualization" to access the main visualizations.

4. Use the buttons at the top of the page to switch between different visualizations.

## Available Visualizations

* **Fatalities** - Displays countries colored based on the total number of deaths from conflicts:
  - Green: Countries with fewer casualties
  - Red: Countries with the highest number of casualties
  - Gray: Countries with unknown death counts
  - Hover over countries to see detailed death statistics

* **Involvement** - Shows the frequency of countries' involvement in wars:
  - Toggle between initiator and target views
  - Color intensity indicates frequency of involvement
  - Hover over countries to see detailed involvement statistics

* **Connections** - Visualizes historical conflicts with arcs connecting countries involved in conflicts. The color and height of arcs represent different characteristics of the conflicts:
  - Red: Standard aggressor-initiated conflicts
  - Orange: High-casualty conflicts (>10,000 deaths)
  - Purple: World Wars
  - Dynamic arc heights based on distance to prevent visual issues with long-distance connections


## Data Sources

The visualization uses data from the Correlates of War (COW) project, specifically focusing on interstate conflicts from 1823 to 2003. The data is processed and stored in the following formats:

1. **Processed conflict data** - Contains historical conflict information with fields for:
   - Conflict names
   - Initiator and target countries
   - Death counts
   - Years of conflict
   - Geographic coordinates for visualization

2. **Country geographic data** - Used for rendering the globe and country boundaries:
   - Country names and codes
   - Geographic coordinates and shapes
   - Used for mapping historical country names to modern equivalents

## Technologies Used

- [Globe.GL](https://github.com/vasturiano/globe.gl) - WebGL-powered 3D globe visualization
- [D3.js](https://d3js.org/) - Data loading, processing, and color scales
- [Three.js](https://threejs.org/) - 3D rendering (used by Globe.GL)
- [ES6 JavaScript](https://www.ecma-international.org/ecma-262/6.0/) - Modern JavaScript features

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
- Correlates of War Interstate Wars dataset for historical conflict data

## License

This project is open source and available under the MIT License.
