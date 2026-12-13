document.getElementById("year").textContent = new Date().getFullYear();

// Play the Sublittoral animation once, then reveal the marks and text
// (fade timings are in css/sublittoral.css). Reduced motion skips the animation.
(function () {
  var video = document.querySelector(".series-animation");
  if (!video) return;

  var marks = document.querySelector(".series-marks");
  var stage = document.querySelector(".series-stage");

  function reveal() {
    if (marks) marks.classList.remove("is-waiting");
    if (stage) stage.classList.remove("is-waiting");
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    video.pause();
    reveal();
    return;
  }

  video.addEventListener("ended", reveal);
  // Reveal anyway if the video fails to load or autoplay is blocked.
  video.addEventListener("error", reveal);
  var playing = video.play();
  if (playing && playing.catch) playing.catch(reveal);
})();
