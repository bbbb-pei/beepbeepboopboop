// "play animation" on the layout mockups. With ?animate in the address, add the
// Sublittoral animation to the page and hide the logos and text until it has
// played. Loaded before /js/main.js, which plays it and fades everything in,
// the same as on the real page.
(function () {
  var link = document.querySelector(".mockup-play a");
  var animate = /(^|[?&])animate(=|&|$)/.test(location.search);
  if (!animate) return;

  if (link) {
    link.textContent = "without animation";
    link.href = location.pathname;
  }

  var marks = document.querySelector(".series-marks");
  var stage = document.querySelector(".series-stage");
  var root = document.documentElement;
  if (!marks || !stage) {
    root.classList.remove("mockup-animate");
    return;
  }

  var video = document.createElement("video");
  video.className = "series-animation";
  video.muted = true; // as a property and an attribute, or some browsers won't autoplay it
  video.setAttribute("muted", "");
  video.setAttribute("autoplay", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("preload", "auto");
  video.setAttribute("aria-hidden", "true");
  video.src = "/sublittoral/assets/sublittoral-animation.mp4";
  stage.appendChild(video);

  // Hand the hiding over from the early class in the head to is-waiting, which
  // main.js removes when the animation ends. Both hide the same things, so
  // nothing changes on screen and nothing fades out.
  marks.classList.add("is-waiting");
  stage.classList.add("is-waiting");
  root.classList.remove("mockup-animate");
})();
