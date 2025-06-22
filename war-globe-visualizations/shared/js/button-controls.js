window.onload = () => {
  // Set up the visualization buttons
  const buttons = document.querySelectorAll(".multi-button button");
  
  // Add click handlers to buttons
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const vizName = button.getAttribute("data-viz");
      if (vizName) {
        loadVisualization(vizName);
      }
    });
  });
  
  // Load default visualization
  loadVisualization('arc-connections');
  
  // Highlight the active button
  updateActiveButton('arc-connections');
}

// Function to load a visualization
function loadVisualization(vizName) {
  // Clear any existing iframe
  const container = document.getElementById('visualization-frame');
  container.innerHTML = '';
  
  // Create iframe to load the visualization
  const iframe = document.createElement('iframe');
  iframe.src = `${vizName}/index.html`;
  iframe.allow = "fullscreen";
  container.appendChild(iframe);
  
  // Store current visualization
  currentVisualization = vizName;
  
  // Update active button
  updateActiveButton(vizName);
}

// Function to update active button styling
function updateActiveButton(vizName) {
  const buttons = document.querySelectorAll(".multi-button button");
  buttons.forEach(button => {
    if (button.getAttribute("data-viz") === vizName) {
      button.classList.add("active");
    } else {
      button.classList.remove("active");
    }
  });
}
