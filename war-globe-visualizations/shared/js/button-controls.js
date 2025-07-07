window.addEventListener('DOMContentLoaded', () => {
  const buttons = document.querySelectorAll('.multi-button button');
  const container = document.getElementById('visualization-frame');

  // Funktion zum Laden der Visualisierung als iframe
  function loadVisualization(vizName) {
    container.innerHTML = '';
    const iframe = document.createElement('iframe');
    iframe.src = `${vizName}/index.html`;
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';
    iframe.allow = 'fullscreen';
    container.appendChild(iframe);
    updateActiveButton(vizName);
    window.currentVisualization = vizName;
  }

  // Funktion für aktiven Button
  function updateActiveButton(vizName) {
    buttons.forEach(button => {
      if (button.getAttribute('data-viz') === vizName) {
        button.classList.add('active');
      } else {
        button.classList.remove('active');
      }
    });
  }

  // Button-Handler
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const vizName = button.getAttribute('data-viz');
      if (vizName) {
        loadVisualization(vizName);
      }
    });
  });

  // Standardvisualisierung laden
  loadVisualization('arc-connections');
});
