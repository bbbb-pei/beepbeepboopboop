// Votes on the mockups: one ♡ per mockup, with a running count anyone can see.
// Counts are kept by Abacus (abacus.jasoncameron.dev), a free counter service:
// /get reads a count, /hit adds one (and creates the counter on the first vote).
// Counters expire after 6 months without use, which is fine for a review.
//
// On a mockup page the vote button goes centred under the text, large; on the
// index it goes under each mockup's link. Each browser can vote for each mockup once
// (remembered in localStorage), so a double tap doesn't count twice.
//
// Abacus allows 30 requests per 10 seconds per visitor. The index shows 30
// counts, so it asks for them all at once; any that are turned away (say, if
// the visitor has just come from a mockup page) wait and try again. The last
// counts seen are kept in localStorage and shown straight away while the
// fresh ones load.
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

  function voted(key) {
    try { return localStorage.getItem("voted:" + key) === "1"; } catch (e) { return false; }
  }

  function remember(key) {
    try { localStorage.setItem("voted:" + key, "1"); } catch (e) {}
  }

  // last counts seen, shown while the fresh ones load
  function cached(key) {
    try { return localStorage.getItem("votes:" + key); } catch (e) { return null; }
  }

  function cache(key, value) {
    try { localStorage.setItem("votes:" + key, String(value)); } catch (e) {}
  }

  function request(path, onValue, tries) {
    tries = tries || 1;
    fetch(API + path)
      .then(function (res) {
        if (res.status === 429) { // rate limited: try again shortly
          if (tries < TRIES) setTimeout(function () { request(path, onValue, tries + 1); }, RETRY);
          return null;
        }
        if (res.status === 404) return { value: 0 }; // nobody has voted yet
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (data && typeof data.value === "number") onValue(data.value);
      })
      .catch(function () {}); // offline or service down: the count stays as it was
  }

  function addButton(place, key, label) {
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

    function setCount(value) {
      count.textContent = value;
      cache(key, value);
    }
    var last = cached(key);
    if (last !== null) count.textContent = last;

    button.addEventListener("click", function () {
      if (voted(key)) return;
      remember(key);
      show(true);
      request("/hit/" + NS + "/" + key, setCount);
    });

    place(button);
    request("/get/" + NS + "/" + key, setCount);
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
})();
