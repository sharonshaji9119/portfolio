(function () {
  var root = document.documentElement;
  var buttons = document.querySelectorAll('.switch button');
  var line = document.getElementById('modeLine');
  var lines = {
    offense: 'I learn how systems break.',
    defense: 'I learn how breaches get noticed.'
  };

  function setMode(mode) {
    root.setAttribute('data-mode', mode);
    line.textContent = lines[mode];
    buttons.forEach(function (b) {
      b.setAttribute('aria-checked', String(b.dataset.set === mode));
      b.tabIndex = b.dataset.set === mode ? 0 : -1;
    });
    try { localStorage.setItem('mode', mode); } catch (e) {}
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.set); });
    b.addEventListener('keydown', function (e) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) === -1) return;
      e.preventDefault();
      var next = b.dataset.set === 'offense' ? 'defense' : 'offense';
      setMode(next);
      document.querySelector('[data-set="' + next + '"]').focus();
    });
  });

  var saved = null;
  try { saved = localStorage.getItem('mode'); } catch (e) {}
  setMode(saved === 'defense' ? 'defense' : 'offense');

  document.getElementById('year').textContent = new Date().getFullYear();
})();
