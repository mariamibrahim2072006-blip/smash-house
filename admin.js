/* Smash House owner panel */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var money = function (n) { return Number(n).toLocaleString("en-US") + " EGP"; };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  var ORDER_LABEL = { new: "New", confirmed: "Confirmed", preparing: "Preparing", ready: "Ready", completed: "Completed", cancelled: "Cancelled" };
  var BOOK_LABEL = { pending: "Pending", confirmed: "Confirmed", seated: "Seated", completed: "Completed", cancelled: "Cancelled", no_show: "No show" };

  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2400);
  }

  function api(path, opts) {
    opts = opts || {};
    opts.credentials = "same-origin";
    opts.headers = Object.assign({ Accept: "application/json" }, opts.headers || {});
    if (opts.body && typeof opts.body !== "string") {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.body);
    }
    return fetch(path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) {
          if (r.status === 401 && path.indexOf("/api/admin/") !== 0) { showLogin(); }
          throw new Error(data.error || "Request failed");
        }
        return data;
      });
    });
  }

  /* ---------- auth ---------- */
  var loginView = $("#loginView"), appView = $("#appView");

  function showLogin() {
    appView.hidden = true;
    loginView.hidden = false;
    var pw = $("#pw");
    if (pw) { pw.value = ""; pw.focus(); }
  }
  function showApp() {
    loginView.hidden = true;
    appView.hidden = false;
    var dot = $("#liveDot");
    if (dot) dot.classList.add("on");
    loadOrders();
    loadBookings();
    loadMenu();
  }

  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var btn = $("#loginBtn"), err = $("#loginErr");
    err.textContent = "";
    btn.disabled = true;
    btn.textContent = "Checking...";
    api("/api/admin/login", { method: "POST", body: { password: $("#pw").value } })
      .then(function () { showApp(); })
      .catch(function (e2) { err.textContent = e2.message; })
      .then(function () { btn.disabled = false; btn.textContent = "Sign in"; });
  });

  $("#logoutBtn").addEventListener("click", function () {
    api("/api/admin/logout", { method: "POST" }).then(showLogin).catch(showLogin);
  });

  /* ---------- tabs ---------- */
  var current = "orders";
  Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (tab) {
    tab.addEventListener("click", function () {
      current = tab.dataset.tab;
      Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (t) { t.classList.toggle("is-active", t === tab); });
      ["orders", "bookings", "menu"].forEach(function (name) {
        $("#pane-" + name).hidden = name !== current;
      });
      if (current === "orders") loadOrders();
      if (current === "bookings") loadBookings();
      if (current === "menu") loadMenu();
    });
  });

  /* ---------- orders ---------- */
  function orderCard(o) {
    var items = (o.items || []).map(function (l) {
      return "<li><span>" + esc(l.qty) + " × " + esc(l.name) + "</span><span>" + money(l.lineTotal) + "</span></li>";
    }).join("");
    var when = new Date(o.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    var opts = Object.keys(ORDER_LABEL).map(function (k) {
      return '<option value="' + k + '"' + (k === o.status ? " selected" : "") + ">" + ORDER_LABEL[k] + "</option>";
    }).join("");
    return '<article class="card status-' + esc(o.status) + (o.status === "new" ? " is-new" : "") + '">' +
      '<div class="card-top"><span class="card-ref">' + esc(o.ref) + '</span>' +
        '<span class="tag ' + (o.fulfilment === "delivery" ? "delivery" : "") + '">' + esc(o.fulfilment) + '</span>' +
        '<span class="card-when">' + esc(when) + "</span></div>" +
      '<div class="card-main"><div class="who"><strong>' + esc(o.name) + "</strong><br />" +
        '<a href="tel:' + esc(o.phone) + '">' + esc(o.phone) + "</a>" +
        (o.address ? "<br />" + esc(o.address) : "") +
        (o.note ? '<br /><em style="color:#9A9AA2">' + esc(o.note) + "</em>" : "") +
      '</div><div><ul class="items">' + items + "</ul>" +
        '<div class="totals">Subtotal ' + money(o.subtotal) + (o.deliveryFee ? " · delivery " + money(o.deliveryFee) : "") +
        '<br /><span class="grand">' + money(o.total) + "</span></div></div></div>" +
      '<div class="status-row"><span class="tag">Status</span>' +
        '<select data-order-id="' + o.id + '">' + opts + "</select></div>" +
      "</article>";
  }

  function loadOrders() {
    var filter = $("#orderFilter").value;
    return api("/api/orders?status=" + encodeURIComponent(filter))
      .then(function (data) {
        $("#ordersList").innerHTML = data.orders.map(orderCard).join("");
        $("#ordersEmpty").hidden = data.orders.length > 0;
        $("#ordersPill").textContent = data.orders.filter(function (o) { return o.status === "new"; }).length;
      })
      .catch(function (e) { toast(e.message); });
  }

  /* ---------- bookings ---------- */
  function bookingCard(b) {
    var opts = Object.keys(BOOK_LABEL).map(function (k) {
      return '<option value="' + k + '"' + (k === b.status ? " selected" : "") + ">" + BOOK_LABEL[k] + "</option>";
    }).join("");
    var d = new Date(b.date + "T12:00:00");
    var nice = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    return '<article class="card status-' + esc(b.status) + (b.status === "pending" ? " is-new" : "") + '">' +
      '<div class="card-top"><span class="card-ref">' + esc(b.ref) + "</span>" +
        '<span class="tag delivery">' + esc(nice) + " · " + esc(b.time) + "</span>" +
        '<span class="tag">' + esc(b.party) + " guests</span></div>" +
      '<div class="card-main"><div class="who"><strong>' + esc(b.name) + "</strong><br />" +
        '<a href="tel:' + esc(b.phone) + '">' + esc(b.phone) + "</a>" +
        (b.note ? '<br /><em style="color:#9A9AA2">' + esc(b.note) + "</em>" : "") +
      "</div><div></div></div>" +
      '<div class="status-row"><span class="tag">Status</span>' +
        '<select data-booking-id="' + b.id + '">' + opts + "</select></div>" +
      "</article>";
  }

  function loadBookings() {
    var filter = $("#bookingFilter").value;
    return api("/api/bookings?status=" + encodeURIComponent(filter))
      .then(function (data) {
        $("#bookingsList").innerHTML = data.bookings.map(bookingCard).join("");
        $("#bookingsEmpty").hidden = data.bookings.length > 0;
        $("#bookingsPill").textContent = data.bookings.filter(function (b) { return b.status === "pending"; }).length;
      })
      .catch(function (e) { toast(e.message); });
  }

  /* ---------- menu ---------- */
  function menuRow(item) {
    return '<div class="mrow" data-item-id="' + esc(item.id) + '">' +
      '<div><div class="mname">' + esc(item.name) + '</div><div class="mcat">' + esc(item.category) + " · " + esc(item.id) + "</div></div>" +
      '<label class="check"><input type="checkbox" data-avail="' + esc(item.id) + '"' + (item.available ? " checked" : "") + " /> shown</label>" +
      '<input type="number" min="0" step="1" value="' + esc(item.price) + '" data-price="' + esc(item.id) + '" aria-label="Price for ' + esc(item.name) + '" />' +
      '<span class="saved" data-saved="' + esc(item.id) + '"></span>' +
      '<button class="ghost small" type="button" data-save="' + esc(item.id) + '">Save</button>' +
      "</div>";
  }

  function loadMenu() {
    return api("/api/menu?all=1")
      .then(function (data) {
        $("#menuList").innerHTML = data.items.map(menuRow).join("");
        $("#menuPill").textContent = data.items.length;
      })
      .catch(function (e) { toast(e.message); });
  }

  function saveItem(id, patch, row) {
    return api("/api/menu/" + encodeURIComponent(id), { method: "PATCH", body: patch })
      .then(function (data) {
        var flag = $('[data-saved="' + id + '"]');
        if (flag) { flag.textContent = "saved"; setTimeout(function () { flag.textContent = ""; }, 1600); }
        toast(data.item.name + " updated · " + money(data.item.price));
        return data;
      })
      .catch(function (e) { toast(e.message); throw e; });
  }

  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.matches("[data-order-id]")) {
      var id = t.getAttribute("data-order-id");
      api("/api/orders/" + id, { method: "PATCH", body: { status: t.value } })
        .then(function () { toast("Order marked " + ORDER_LABEL[t.value].toLowerCase()); loadOrders(); })
        .catch(function (err) { toast(err.message); loadOrders(); });
    }
    if (t.matches("[data-booking-id]")) {
      var bid = t.getAttribute("data-booking-id");
      api("/api/bookings/" + bid, { method: "PATCH", body: { status: t.value } })
        .then(function () { toast("Booking marked " + BOOK_LABEL[t.value].toLowerCase()); loadBookings(); })
        .catch(function (err) { toast(err.message); loadBookings(); });
    }
    if (t.matches("[data-avail]")) {
      saveItem(t.getAttribute("data-avail"), { available: t.checked });
    }
  });

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-save]");
    if (btn) {
      var id = btn.getAttribute("data-save");
      var input = $('[data-price="' + id + '"]');
      saveItem(id, { price: Number(input.value) }).then(loadMenu).catch(function () {});
    }
  });

  $("#orderFilter").addEventListener("change", loadOrders);
  $("#bookingFilter").addEventListener("change", loadBookings);

  /* ---------- add item ---------- */
  $("#addItemBtn").addEventListener("click", function () {
    var f = $("#newItemForm");
    f.hidden = !f.hidden;
    if (!f.hidden) $("#niName").focus();
  });
  $("#cancelNewItem").addEventListener("click", function () {
    $("#newItemForm").hidden = true;
    $("#newItemForm").reset();
  });
  $("#newItemForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#niName").value.trim();
    api("/api/menu", {
      method: "POST",
      body: {
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""),
        name: name,
        category: $("#niCat").value,
        price: Number($("#niPrice").value),
        image: $("#niImage").value.trim(),
        description: $("#niDesc").value.trim()
      }
    }).then(function (data) {
      toast(data.item.name + " added to the menu");
      $("#newItemForm").reset();
      $("#newItemForm").hidden = true;
      loadMenu();
    }).catch(function (err) { toast(err.message); });
  });

  /* ---------- refresh ---------- */
  $("#refreshBtn").addEventListener("click", function () {
    if (current === "orders") loadOrders();
    if (current === "bookings") loadBookings();
    if (current === "menu") loadMenu();
    toast("Refreshed");
  });

  setInterval(function () {
    if (appView.hidden) return;
    if (current === "orders") loadOrders();
    if (current === "bookings") loadBookings();
  }, 20000);

  /* ---------- boot ---------- */
  api("/api/admin/session")
    .then(function (data) { if (data.authed) showApp(); else showLogin(); })
    .catch(showLogin);
})();
