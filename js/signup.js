// Send the Buttondown sign-up in the background and show a message on the page
// instead of opening Buttondown's popup window.
(function () {
  var form = document.getElementById("signup-form");
  var status = document.getElementById("signup-status");
  if (!form || !status || !window.fetch) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var button = form.querySelector('input[type="submit"]');
    button.disabled = true;
    status.textContent = "";

    // Buttondown doesn't allow its reply to be read from another site ("no-cors"),
    // so success here means the request was delivered.
    fetch(form.action, { method: "POST", body: new FormData(form), mode: "no-cors" })
      .then(function () {
        form.hidden = true;
        status.textContent = "almost done — check your inbox to confirm.";
      })
      .catch(function () {
        button.disabled = false;
        status.textContent = "something went wrong. please try again.";
      });
  });
})();
