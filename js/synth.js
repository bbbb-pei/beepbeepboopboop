// Hover synth: once sound is switched on, each lit square in the glyph plays a note.
// Pitch rises from bottom-left to top-right; stereo position follows the column.
(function () {
  var glyph = document.getElementById("glyph");
  var toggle = document.getElementById("sound-toggle");
  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!glyph || !toggle || !AudioCtx) return;

  toggle.hidden = false;

  var ctx = null;
  var master = null;
  var enabled = false;
  var lastCell = null;

  // A minor pentatonic: any combination of notes sounds fine together.
  var ROOT = 110; // A2
  var SCALE = [0, 3, 5, 7, 10];

  function freqFor(step) {
    var semis = SCALE[step % 5] + 12 * Math.floor(step / 5);
    return ROOT * Math.pow(2, semis / 12);
  }

  function setup() {
    ctx = new AudioCtx();

    // master volume and a limiter so fast hovering can't get loud
    master = ctx.createGain();
    master.gain.value = 0.5;
    var limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 12;
    master.connect(limiter);
    limiter.connect(ctx.destination);

    // echo with darkening repeats, for the spacey tail
    var send = ctx.createGain();
    send.gain.value = 0.35;
    var delay = ctx.createDelay(1);
    delay.delayTime.value = 0.375;
    var feedback = ctx.createGain();
    feedback.gain.value = 0.45;
    var tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 1800;

    send.connect(delay);
    delay.connect(tone);
    tone.connect(feedback);
    feedback.connect(delay);
    tone.connect(master);

    master.echo = send;
  }

  function play(step, pan) {
    var t = ctx.currentTime;
    var f = freqFor(step);

    var voice = ctx.createGain();
    voice.gain.setValueAtTime(0.0001, t);
    voice.gain.exponentialRampToValueAtTime(0.22, t + 0.005);
    voice.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);

    // resonant filter that snaps open and closes: the "blip"
    var filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 9;
    filter.frequency.setValueAtTime(180, t);
    filter.frequency.exponentialRampToValueAtTime(3200, t + 0.012);
    filter.frequency.exponentialRampToValueAtTime(260, t + 0.3);

    var out = voice;
    if (ctx.createStereoPanner) {
      var panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      voice.connect(panner);
      out = panner;
    }
    filter.connect(voice);
    out.connect(master);
    out.connect(master.echo);

    // two slightly detuned saws plus a square an octave down
    [
      { type: "sawtooth", mult: 1, detune: -9 },
      { type: "sawtooth", mult: 1, detune: 9 },
      { type: "square", mult: 0.5, detune: 0 }
    ].forEach(function (o) {
      var osc = ctx.createOscillator();
      osc.type = o.type;
      osc.frequency.value = f * o.mult;
      osc.detune.value = o.detune;
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  function flash(cell) {
    cell.classList.add("hit");
    setTimeout(function () {
      cell.classList.remove("hit");
    }, 90);
  }

  function handle(e) {
    if (!enabled) return;
    var el = document.elementFromPoint(e.clientX, e.clientY);
    var cell = el && el.parentNode === glyph ? el : null;
    if (cell === lastCell) return;
    lastCell = cell;
    if (!cell || !cell.classList.contains("on")) return;

    var i = Array.prototype.indexOf.call(glyph.children, cell);
    var row = Math.floor(i / 5);
    var col = i % 5;
    play(4 - row + col, (col - 2) / 2.5);
    flash(cell);
  }

  glyph.addEventListener("pointerdown", handle);
  glyph.addEventListener("pointermove", handle);
  function reset() {
    lastCell = null;
  }
  glyph.addEventListener("pointerleave", reset);
  glyph.addEventListener("pointerup", reset); // so tapping the same square again replays it

  toggle.addEventListener("click", function () {
    enabled = !enabled;
    if (enabled && !ctx) setup();
    if (enabled) ctx.resume();
    else ctx.suspend();

    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.textContent = enabled ? "sound on" : "sound off";
    document.body.classList.toggle("sound-on", enabled);
  });
})();
