# War Globe Visualizations

This directory contains various visualizations for the War Globe project. Each visualization is contained in its own subdirectory and can be accessed through the main index.html file.

## Available Visualizations

1. **Arc Connections** - Shows historical conflicts with arcs representing connections between countries.

## Project Structure

- `shared/` - Contains shared resources used by multiple visualizations
  - `css/` - Shared CSS styles
  - `js/` - Shared JavaScript utilities
  - `data/` - Shared data files
  - `assets/` - Shared images and other assets

## Adding New Visualizations

To add a new visualization:

1. Create a new directory for your visualization
2. Implement your visualization using the shared resources when possible
3. Update the main `index.html` file to include your visualization in the dropdown menu

## Development

Each visualization should be self-contained but use shared resources when appropriate. This allows for consistent styling and functionality across visualizations while maintaining modularity.
