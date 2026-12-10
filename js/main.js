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

// Sublittoral animation plays once and stops on its last frame (no loop attribute).
// When it finishes, the logo and full lockup fade in and the video fades out
// (timing is in css/sublittoral.css).
// With reduced motion, skip straight to the last frame and show them at once.
(function () {
  var video = document.querySelector(".series-animation");
  var marks = document.querySelector(".series-marks");
  if (!video) return;

  var stage = document.querySelector(".series-stage");

  // fade the marks in, and the video out to show the layer underneath
  function reveal() {
    if (marks) marks.classList.remove("is-waiting");
    if (stage) stage.classList.remove("is-waiting");
  }

  function showLastFrame() {
    video.pause();
    video.currentTime = Math.max(0, video.duration - 0.05); // a hair before the very end, which some browsers show blank
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (video.readyState >= 1) showLastFrame();
    else video.addEventListener("loadedmetadata", showLastFrame);
    reveal();
    return;
  }

  video.addEventListener("ended", reveal);
  // if the video can't play (load error, or autoplay blocked e.g. in low power mode), don't leave the marks hidden
  video.addEventListener("error", reveal);
  var playing = video.play();
  if (playing && playing.catch) playing.catch(reveal);
})();
