function createYearSlider(options) {
  const { container, label, resetButton, data, onUpdate } = options;

  const years = data.map(d => d.startYear).filter(y => y !== undefined && y !== null);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);

  const slider = document.querySelector(container);
  const rangeLabel = document.querySelector(label);

  if (!slider || !rangeLabel) {
    console.error('Slider container or label not found');
    return null;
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
    rangeLabel.innerHTML = `${startYear} - ${endYear}`;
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
