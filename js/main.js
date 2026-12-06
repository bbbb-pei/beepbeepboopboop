document.getElementById("year").textContent = new Date().getFullYear();

// Draw a new mirrored 5×5 bit glyph on every page load.
(function () {
  var glyph = document.getElementById("glyph");
  if (!glyph) return;
  var cells = glyph.children;
  var bits;

  // keep it from coming out nearly empty or nearly full
  do {
    bits = [];
    var count = 0;
    for (var row = 0; row < 5; row++) {
      for (var col = 0; col < 3; col++) {
        var on = Math.random() < 0.5;
        bits[row * 5 + col] = on;
        bits[row * 5 + (4 - col)] = on;
        count += on ? (col === 2 ? 1 : 2) : 0;
      }
    }
  } while (count < 9 || count > 17);

  for (var i = 0; i < cells.length; i++) {
    cells[i].classList.toggle("on", bits[i]);
  }
})();
