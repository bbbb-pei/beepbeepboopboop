// Votes on the mockups: one ♡ per mockup, with a running count anyone can see.
// Counts are kept by Abacus (abacus.jasoncameron.dev), a free counter service:
// /get reads a count, /hit adds one (and creates the counter on the first vote).
// Counters expire after 6 months without use, which is fine for a review.
//
// On a mockup page the vote button goes next to "play animation"; on the index
// it goes after each mockup's link. Each browser can vote for each mockup once
// (remembered in localStorage), so a double tap doesn't count twice.
//
// Abacus allows about 30 requests per 10 seconds per visitor, and the index
// shows 35 counts, so requests go out one at a time, a little apart.
(function () {
  var API = "https://abacus.jasoncameron.dev";
  var NS = "bbbb-mockups-88c82a36"; // random suffix so the counters aren't easy to guess
  var GAP = 350; // ms between requests, to stay under the rate limit

  // the mockup a path points to, e.g. /mockups/s-pale/3/ -> "s-pale-3"
  function keyFor(path) {
    var m = path.match(/^\/mockups\/([a-z-]+)\/(\d+)\/$/);
    return m ? m[1] + "-" + m[2] : null;
  }

  function voted(key) {
    try { return localStorage.getItem("voted:" + key) === "1"; } catch (e) { return false; }
  }

  function remember(key) {
    try { localStorage.setItem("voted:" + key, "1"); } catch (e) {}
  }

  // one request at a time; votes jump the queue
  var queue = [];
  var busy = false;

  function request(path, onValue, urgent) {
    queue[urgent ? "unshift" : "push"]({ path: path, onValue: onValue });
    if (!busy) next();
  }

  function next() {
    var job = queue.shift();
    if (!job) { busy = false; return; }
    busy = true;
    fetch(API + job.path)
      .then(function (res) {
        if (res.status === 429) { // rate limited: try again shortly
          queue.unshift(job);
          return null;
        }
        if (res.status === 404) return { value: 0 }; // nobody has voted yet
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (data && typeof data.value === "number") job.onValue(data.value);
      })
      .catch(function () {}) // offline or service down: the count just stays blank
      .then(function () { setTimeout(next, GAP); });
  }

  function addButton(after, key, label) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "vote";
    button.setAttribute("aria-label", "Vote for " + label);
    var heart = document.createElement("span");
    var count = document.createElement("span");
    count.className = "vote-count";
    button.appendChild(heart);
    button.appendChild(count);

    function show(isVoted) {
      heart.textContent = isVoted ? "♥" : "♡";
      button.classList.toggle("is-voted", isVoted);
      button.disabled = isVoted;
    }
    show(voted(key));

    button.addEventListener("click", function () {
      if (voted(key)) return;
      remember(key);
      show(true);
      request("/hit/" + NS + "/" + key, function (value) { count.textContent = value; }, true);
    });

    after.insertAdjacentElement("afterend", button);
    request("/get/" + NS + "/" + key, function (value) { count.textContent = value; });
  }

  // mockup page: next to "play animation"
  var play = document.querySelector(".mockup-play a");
  var here = keyFor(location.pathname);
  if (play && here) {
    addButton(play, here, document.title.replace(/^Mockup: | · .*$/g, ""));
  }

  // index: after each mockup's link
  var links = document.querySelectorAll(".layout-group p a");
  for (var i = 0; i < links.length; i++) {
    var key = keyFor(links[i].getAttribute("href"));
    if (key) addButton(links[i], key, links[i].textContent + " " + key.replace(/^.*-/, ""));
  }
})();
