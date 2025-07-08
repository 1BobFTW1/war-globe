function createYearSlider(options) {
  // Support both old and new label formats
  const { container, label, startLabel, endLabel, resetButton, data, onUpdate, onReset } = options;

  const years = data.map(d => d.startYear || d.year).filter(y => y !== undefined && y !== null);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);

  const slider = document.querySelector(container);
  
  // Support both old single label and new separate labels
  const rangeLabel = label ? document.querySelector(label) : null;
  const startYearLabel = startLabel ? document.querySelector(startLabel) : null;
  const endYearLabel = endLabel ? document.querySelector(endLabel) : null;

  if (!slider) {
    console.error('Slider container not found');
    return null;
  }
  
  // Check if we have at least one type of label
  if (!rangeLabel && (!startYearLabel || !endYearLabel)) {
    console.warn('No valid year labels found, visualization may not display years correctly');
  }

  noUiSlider.create(slider, {
    start: [minYear, maxYear],
    connect: true,
    step: 1,
    range: {
      'min': minYear,
      'max': maxYear
    },
    format: {
      to: value => Math.round(value),
      from: value => Number(value)
    }
  });

  slider.noUiSlider.on('update', (values, handle) => {
    const [startYear, endYear] = values;
    
    // Update labels based on which format is being used
    if (rangeLabel) {
      rangeLabel.innerHTML = `${startYear} - ${endYear}`;
    }
    
    if (startYearLabel) {
      startYearLabel.textContent = startYear;
    }
    
    if (endYearLabel) {
      endYearLabel.textContent = endYear;
    }

    if (onUpdate) {
      onUpdate(startYear, endYear);
    }
  });

  const resetBtn = document.querySelector(resetButton);
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      slider.noUiSlider.set([minYear, maxYear]);
    });
  }

  return slider.noUiSlider;
}
