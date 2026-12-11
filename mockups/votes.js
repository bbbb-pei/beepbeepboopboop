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
// Abacus allows 30 requests per 10 seconds per visitor. The index has 30
// mockups, so it asks for all the vote counters first, then the taken-back
// ones; any turned away wait and try again. The last counts seen are kept in
// localStorage and shown straight away while the fresh ones load.
(function () {
  var API = "https://abacus.jasoncameron.dev";
  var NS = "bbbb-mockups-88c82a36"; // random suffix so the counters aren't easy to guess
  var RETRY = 2000; // ms to wait after being rate limited
  var TRIES = 8; // enough to outlast a full 10-second rate-limit window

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

  function request(path, onValue, tries) {
    tries = tries || 1;
    fetch(API + path)
      .then(function (res) {
        if (res.status === 429) { // rate limited: try again shortly
          if (tries < TRIES) setTimeout(function () { request(path, onValue, tries + 1); }, RETRY);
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

    function showCount() {
      if (seen) count.textContent = Math.max(0, votes - takenBack);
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

    function isVoted() {
      return load("voted:" + key) === "1";
    }

    function showVoted() {
      var on = isVoted();
      heart.textContent = on ? "♥" : "♡";
      button.classList.toggle("is-voted", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.setAttribute("aria-label", (on ? "Take back your vote for " : "Vote for ") + label);
    }

    button.addEventListener("click", function () {
      if (isVoted()) {
        save("voted:" + key, null);
        // only count it as taken back if there's a vote showing to take back
        // (if the vote never reached the counter, there's nothing to undo)
        if (votes - takenBack > 0) {
          takenBack += 1; // show it straight away; the reply confirms it
          showCount();
          request("/hit/" + NS + "/" + key + "-un", setTakenBack);
        }
      } else {
        save("voted:" + key, "1");
        votes += 1;
        seen = true;
        showCount();
        request("/hit/" + NS + "/" + key, setVotes);
      }
      showVoted();
    });

    showVoted();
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
