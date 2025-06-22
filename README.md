# War Globe

An interactive 3D globe visualization of historical conflicts showing aggressor-victim relationships as animated arcs.

## Overview

War Globe visualizes historical conflict data from the MasterList dataset, displaying arcs representing "bombs" thrown from aggressor countries to victim countries. The thickness of each arc represents the intensity of the conflict based on casualty counts.

## Features

- Interactive 3D globe visualization using Globe.gl
- Animated arcs showing conflict relationships between countries
- Color-coded arcs based on conflict type:
  - Red: Standard aggressor-initiated conflicts
  - Orange: High-casualty conflicts (>10,000 deaths)
  - Purple: World Wars
- Dynamic arc heights based on distance to prevent visual issues with long-distance connections
- Hover labels showing detailed conflict information
- Automatic globe rotation for better exploration

## Data Sources

The visualization uses two main datasets:
1. **MasterList_v9.json** - Contains historical conflict data with fields for aggressor countries, victim countries, death counts, and other metadata
2. **ne_110m_admin_0_countries.geojson** - Contains country boundaries with properties including names, ISO codes, and coordinates

## Technologies Used

- [Globe.gl](https://github.com/vasturiano/globe.gl) - 3D globe visualization library
- [D3.js](https://d3js.org/) - For data processing and loading
- Three.js (via Globe.gl) - For 3D rendering

## Setup and Usage

1. Clone the repository:
   ```
   git clone https://github.com/1BobFTW1/war-globe.git
   ```

2. Navigate to the project directory:
   ```
   cd war-globe
   ```

3. Serve the files using a local web server:
   ```
   python -m http.server
   ```
   or
   ```
   python3 -m http.server
   ```

4. Open your browser and navigate to:
   ```
   http://localhost:8000
   ```

## License

This project is open source and available under the MIT License.

## Acknowledgments

- Natural Earth for the country boundary data
- Globe.gl library for the 3D globe visualization framework
- MasterList dataset for historical conflict data
