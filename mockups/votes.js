// Votes on the mockups: one ♡ per mockup, with a running count anyone can see.
// Tap ♡ to vote, tap ♥ again to take the vote back.
//
// Counts are kept by Abacus (abacus.jasoncameron.dev), a free counter service:
// /get reads a counter, /hit adds one (and creates the counter the first time).
// Counters can only go up, so each mockup has two: votes ("s-pale-3") and
// votes taken back ("s-pale-3-un"). The count shown is votes minus taken back.
// Counters expire after 6 months without use, which is fine for a review.
//
// Because counters only go up, a reply that arrives late can't lower a count:
// the higher of the two numbers always wins.
//
// On a mockup page the vote button goes centred under the text, large; on the
// index it goes under each mockup's link. Each browser remembers which mockups
// it has voted for (localStorage), so a double tap doesn't count twice.
//
// Abacus allows 30 requests per 10 seconds per visitor (per internet
// connection, so devices on the same Wi-Fi share it). The index has 60
// counters, so requests are paced to stay under that: the vote counters go
// first, then the taken-back ones; votes cast jump the line. Any still turned
// away wait and try again. The last counts seen are kept in localStorage and
// shown straight away while the fresh ones load. Answers are never taken from
// the browser's cache, so every visit sees the latest counts.
//
// The heart is filled when the mockup has any votes: orange (accent) for your
// own vote, teal (primary) for other people's.
(function () {
  var API = "https://abacus.jasoncameron.dev";
  var NS = "bbbb-mockups-88c82a36"; // random suffix so the counters aren't easy to guess
  var LIMIT = 25; // requests per window: under Abacus's 30, leaving room for other tabs
  var WINDOW = 10500; // ms, a little over Abacus's 10-second window
  var RETRY = 3000; // ms to wait after being turned away anyway
  var TRIES = 6;

  // the mockup a path points to, e.g. /mockups/s-pale/3/ -> "s-pale-3"
  function keyFor(path) {
    var m = path.match(/^\/mockups\/([a-z-]+)\/(\d+)\/$/);
    return m ? m[1] + "-" + m[2] : null;
  }

  function load(name) {
    try { return localStorage.getItem(name); } catch (e) { return null; }
  }

  function save(name, value) {
    try {
      if (value === null) localStorage.removeItem(name);
      else localStorage.setItem(name, String(value));
    } catch (e) {}
  }

  // paced requests: at most LIMIT in any WINDOW
  var waiting = [];
  var sentAt = [];
  var timer = null;

  function pump() {
    timer = null;
    var now = Date.now();
    while (sentAt.length && now - sentAt[0] >= WINDOW) sentAt.shift();
    while (waiting.length && sentAt.length < LIMIT) {
      sentAt.push(now);
      waiting.shift()();
    }
    if (waiting.length) timer = setTimeout(pump, WINDOW - (now - sentAt[0]) + 50);
  }

  function request(path, onValue, urgent, tries) {
    waiting[urgent ? "unshift" : "push"](function () { send(path, onValue, tries || 1); });
    if (!timer) pump();
  }

  function send(path, onValue, tries) {
    fetch(API + path, { cache: "no-store" })
      .then(function (res) {
        if (res.status === 429) { // turned away anyway: try again shortly
          if (tries < TRIES) setTimeout(function () { request(path, onValue, true, tries + 1); }, RETRY);
          return null;
        }
        if (res.status === 404) return { value: 0 }; // counter not made yet
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (data && typeof data.value === "number") onValue(data.value);
      })
      .catch(function () {}); // offline or service down: the count stays as it was
  }

  // the taken-back counters are asked for after every vote counter on the page
  var later = [];

  function addButton(place, key, label) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "vote";
    var heart = document.createElement("span");
    var count = document.createElement("span");
    count.className = "vote-count";
    button.appendChild(heart);
    button.appendChild(count);

    // the two counters, starting from the last values this browser saw
    var votes = Number(load("votes:" + key)) || 0;
    var takenBack = Number(load("unvotes:" + key)) || 0;
    var seen = load("votes:" + key) !== null;

    function total() {
      return Math.max(0, votes - takenBack);
    }

    function isVoted() {
      return load("voted:" + key) === "1";
    }

    // filled heart when anyone has voted: orange if you have, teal if only others
    function showCount() {
      var mine = isVoted();
      var any = mine || total() > 0;
      if (seen) count.textContent = total();
      heart.textContent = any ? "♥" : "♡";
      button.classList.toggle("is-voted", mine);
      button.classList.toggle("has-votes", any && !mine);
      button.setAttribute("aria-pressed", mine ? "true" : "false");
      button.setAttribute("aria-label", (mine ? "Take back your vote for " : "Vote for ") + label);
    }

    function setVotes(value) {
      votes = Math.max(votes, value);
      seen = true;
      save("votes:" + key, votes);
      showCount();
    }

    function setTakenBack(value) {
      takenBack = Math.max(takenBack, value);
      save("unvotes:" + key, takenBack);
      showCount();
    }

    button.addEventListener("click", function () {
      if (isVoted()) {
        save("voted:" + key, null);
        // only count it as taken back if there's a vote showing to take back
        // (if the vote never reached the counter, there's nothing to undo)
        if (votes - takenBack > 0) {
          takenBack += 1; // show it straight away; the reply confirms it
          request("/hit/" + NS + "/" + key + "-un", setTakenBack, true);
        }
      } else {
        save("voted:" + key, "1");
        votes += 1;
        seen = true;
        request("/hit/" + NS + "/" + key, setVotes, true);
      }
      showCount();
    });

    showCount();
    place(button);
    request("/get/" + NS + "/" + key, setVotes);
    later.push(function () { request("/get/" + NS + "/" + key + "-un", setTakenBack); });
  }

  // mockup page: centred under the text, on its own line
  var under = document.querySelector(".series-under");
  var here = keyFor(location.pathname);
  if (under && here) {
    var row = document.createElement("p");
    row.className = "vote-row";
    under.appendChild(row);
    addButton(function (b) { row.appendChild(b); }, here, document.title.replace(/^Mockup: | · .*$/g, ""));
  }

  // index: under each mockup's link
  var links = document.querySelectorAll(".layout-options a");
  for (var i = 0; i < links.length; i++) {
    var key = keyFor(links[i].getAttribute("href"));
    if (key) {
      (function (link) {
        addButton(function (b) { link.insertAdjacentElement("afterend", b); }, key, link.textContent + " " + key.replace(/^.*-/, ""));
      })(links[i]);
    }
  }

  for (var j = 0; j < later.length; j++) later[j]();
})();
