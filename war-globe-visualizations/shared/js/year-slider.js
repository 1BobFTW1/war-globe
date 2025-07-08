function createYearSlider(options) {
  const { container, startLabel, endLabel, resetButton, data, onUpdate } = options;

  const years = data.map(d => d.startYear).filter(y => y !== undefined && y !== null);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);

  const slider = document.querySelector(container);
  const startYearLabel = document.querySelector(startLabel);
  const endYearLabel = document.querySelector(endLabel);

  if (!slider || !startYearLabel || !endYearLabel) {
    console.error('Slider container or year labels not found');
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
    startYearLabel.textContent = startYear;
    endYearLabel.textContent = endYear;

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
