/* Smash House — menu, order bag and table booking */
(function () {
  "use strict";

  var CURRENCY = "EGP";
  var DELIVERY_FEE = 25;
  var STORE_KEY = "smashhouse.cart.v1";

  var MENU = [
    { id: "classic-smash", cat: "beef", name: "The Classic Smash", price: 145, img: "assets/beef-smash.jpg",
      desc: "Two 60g patties pressed thin, aged cheddar, house pickles, smash sauce, toasted brioche." },
    { id: "the-double", cat: "beef", name: "The Double", price: 195, img: "assets/beef-double.jpg",
      desc: "Four patties, double cheddar, caramelised onion, pickles, brioche. The one everyone orders." },
    { id: "triple-threat", cat: "beef", name: "Triple Threat", price: 245, img: "assets/beef-triple.jpg",
      desc: "Six patties stacked with cheddar and onion. Served with a side of fries to keep it civil." },
    { id: "black-label", cat: "beef", name: "Black Label", price: 265, img: "assets/beef-black.jpg",
      desc: "Dry-aged beef, smoked cheddar, truffle mayo, black pepper bun. Limited to twenty a night." },
    { id: "the-purist", cat: "beef", name: "The Purist", price: 165, img: "assets/beef-single.jpg",
      desc: "One thick patty, salt, pepper, butter-toasted bun. Nothing else unless you ask." },
    { id: "house-deluxe", cat: "beef", name: "House Deluxe", price: 215, img: "assets/beef-deluxe.jpg",
      desc: "Double beef, bacon jam, crisp lettuce, tomato, house sauce, served on a slate with fries." },

    { id: "crispy-classic", cat: "chicken", name: "Crispy Classic", price: 155, img: "assets/chick-crispy.jpg",
      desc: "Buttermilk-brined thigh, slaw, pickles, garlic mayo, brioche." },
    { id: "hot-honey", cat: "chicken", name: "Hot Honey Chicken", price: 175, img: "assets/chick-classic.jpg",
      desc: "Crispy chicken, hot honey glaze, pickled chilli, slaw, garlic mayo." },
    { id: "grilled-chicken", cat: "chicken", name: "Char-Grilled Chicken", price: 165, img: "assets/chick-grill.jpg",
      desc: "Grilled breast, lemon herb yoghurt, tomato, rocket, toasted bun." },
    { id: "chicken-smash", cat: "chicken", name: "Chicken Smash", price: 185, img: "assets/chick-tray.jpg",
      desc: "Smashed chicken patty, cheddar, jalapeno mayo, lettuce, pickles." },

    { id: "classic-fries", cat: "fries", name: "Classic Fries", price: 65, img: "assets/fries-classic.jpg",
      desc: "Twice-fried, sea salt, served in a basket. Ask for the house sauce." },
    { id: "truffle-fries", cat: "fries", name: "Parmesan & Truffle Fries", price: 95, img: "assets/fries-truffle.jpg",
      desc: "Parmesan, truffle oil, flat-leaf parsley, cracked pepper." },
    { id: "cheese-fries", cat: "fries", name: "Cheese Overload Fries", price: 110, img: "assets/fries-cheese.jpg",
      desc: "Cheddar sauce, crispy onions, chives. Built to be shared, rarely is." },

    { id: "house-cola", cat: "drinks", name: "House Cola", price: 45, img: "assets/drink-cola.jpg",
      desc: "Ice cold, in a heavy glass, with a wedge of lemon." },
    { id: "lemonade", cat: "drinks", name: "Fresh Lemonade", price: 55, img: "assets/drink-lemon.jpg",
      desc: "Squeezed to order, mint, crushed ice." },
    { id: "choc-shake", cat: "drinks", name: "Chocolate Shake", price: 85, img: "assets/drink-choc.jpg",
      desc: "Real chocolate, thick pour, whipped cream on top." },
    { id: "vanilla-shake", cat: "drinks", name: "Vanilla Bean Shake", price: 80, img: "assets/drink-vanilla.jpg",
      desc: "Madagascar vanilla, thick pour, no syrup." }
  ];

  var CAT_LABEL = { beef: "Beef", chicken: "Chicken", fries: "Fries", drinks: "Drinks" };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var money = function (n) { return n.toLocaleString("en-US") + " " + CURRENCY; };

  /* ---------- menu render ---------- */
  var grid = $("#menuGrid");

  function dishCard(item) {
    var el = document.createElement("article");
    el.className = "dish reveal";
    el.dataset.cat = item.cat;
    el.innerHTML =
      '<div class="dish-media">' +
        '<img src="' + item.img + '" alt="' + item.name + '" loading="lazy" />' +
        '<span class="dish-cat">' + CAT_LABEL[item.cat] + "</span>" +
      "</div>" +
      '<div class="dish-body">' +
        '<div class="dish-top"><h3>' + item.name + '</h3><span class="dish-price">' + money(item.price) + "</span></div>" +
        '<p class="dish-desc">' + item.desc + "</p>" +
        '<button class="dish-add" type="button" data-add="' + item.id + '">Add to order</button>' +
      "</div>";
    return el;
  }

  var activeFilter = "all";

  function applyFilter() {
    $$(".dish", grid).forEach(function (card) {
      card.classList.toggle("is-hidden", activeFilter !== "all" && card.dataset.cat !== activeFilter);
    });
  }

  function renderMenu(animate) {
    grid.innerHTML = "";
    MENU.forEach(function (item) {
      var card = dishCard(item);
      if (!animate) card.classList.add("is-in");
      grid.appendChild(card);
    });
    applyFilter();
  }

  renderMenu(true);

  /* ---------- filters ---------- */
  $$(".filter").forEach(function (btn) {
    btn.addEventListener("click", function () {
      $$(".filter").forEach(function (b) {
        b.classList.remove("is-active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-selected", "true");
      activeFilter = btn.dataset.filter;
      applyFilter();
    });
  });

  /* ---------- cart state ---------- */
  var cart = load();

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(function (l) { return find(l.id); }) : [];
    } catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (e) {}
  }
  function find(id) {
    for (var i = 0; i < MENU.length; i++) if (MENU[i].id === id) return MENU[i];
    return null;
  }
  function count() { return cart.reduce(function (n, l) { return n + l.qty; }, 0); }
  function subtotal() {
    return cart.reduce(function (n, l) { return n + find(l.id).price * l.qty; }, 0);
  }

  function addToCart(id) {
    var line = cart.filter(function (l) { return l.id === id; })[0];
    if (line) line.qty += 1;
    else cart.push({ id: id, qty: 1 });
    save();
    paint();
    if (!drawer.classList.contains("is-open")) toast(find(id).name + " added");
  }

  function setQty(id, delta) {
    cart.forEach(function (l) { if (l.id === id) l.qty += delta; });
    cart = cart.filter(function (l) { return l.qty > 0; });
    save();
    paint();
  }

  document.addEventListener("click", function (e) {
    var add = e.target.closest("[data-add]");
    if (add) { addToCart(add.dataset.add); return; }
    if (e.target.closest("[data-open-cart]")) { openCart(); return; }
    if (e.target.closest("[data-close-cart]")) { closeCart(); return; }
    var q = e.target.closest("[data-qty]");
    if (q) { setQty(q.dataset.qty, Number(q.dataset.delta)); return; }
  });

  /* ---------- paint ---------- */
  var fab = $("#cartFab"), itemsEl = $("#cartItems"), emptyEl = $("#cartEmpty");
  var subEl = $("#cartSubtotal"), fabTotal = $("#fabTotal");

  function paint() {
    var n = count(), sum = subtotal();
    $$("[data-cart-count]").forEach(function (el) { el.textContent = n; });
    fabTotal.textContent = money(sum);
    fab.hidden = n === 0;
    subEl.textContent = money(sum);
    itemsEl.innerHTML = "";
    emptyEl.hidden = n > 0;
    $("#checkoutForm").style.display = n === 0 ? "none" : "";
    cart.forEach(function (line) {
      var item = find(line.id);
      var li = document.createElement("li");
      li.innerHTML =
        '<img src="' + item.img + '" alt="" />' +
        "<div><p class=\"ci-name\">" + item.name + '</p><p class="ci-price">' + money(item.price) + " each</p></div>" +
        '<div class="qty"><button type="button" data-qty="' + item.id + '" data-delta="-1" aria-label="Remove one ' + item.name + '">−</button>' +
        "<span>" + line.qty + "</span>" +
        '<button type="button" data-qty="' + item.id + '" data-delta="1" aria-label="Add one ' + item.name + '">+</button></div>';
      itemsEl.appendChild(li);
    });
  }

  /* ---------- drawer ---------- */
  var drawer = $("#cartDrawer"), backdrop = $("#drawerBackdrop");

  function openCart() {
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    backdrop.hidden = false;
    requestAnimationFrame(function () { backdrop.classList.add("is-open"); });
    document.body.classList.add("no-scroll");
    closeNav();
    setTimeout(function () { $(".drawer-close").focus(); }, 260);
  }
  function closeCart() {
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    backdrop.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
    setTimeout(function () { backdrop.hidden = true; }, 320);
  }
  backdrop.addEventListener("click", closeCart);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeCart(); closeNav(); }
  });

  /* ---------- checkout ---------- */
  var mode = "delivery";
  $$(".toggle button").forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.dataset.mode;
      $$(".toggle button").forEach(function (x) { x.classList.toggle("is-active", x === b); });
      var addr = $("#addressField");
      addr.style.display = mode === "delivery" ? "" : "none";
      $("#deliveryNote").textContent = mode === "delivery"
        ? "Delivery in Maadi and Degla, " + DELIVERY_FEE + " EGP, 30–40 minutes."
        : "Pickup from 14 Road 231, Degla. Ready in 15–20 minutes.";
    });
  });

  function fieldError(input, message) {
    var field = input.closest(".field");
    var slot = $('[data-err-for="' + input.id + '"]');
    field.classList.toggle("has-error", !!message);
    if (slot) slot.textContent = message || "";
    return !message;
  }
  function validName(v) { return v.trim().length >= 2; }
  function validPhone(v) {
    var digits = v.replace(/[^0-9]/g, "");
    return /^(01[0-9]{9}|201[0-9]{9})$/.test(digits);
  }

  $("#checkoutForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    var name = $("#coName"), phone = $("#coPhone"), address = $("#coAddress");
    ok = fieldError(name, validName(name.value) ? "" : "Add your name") && ok;
    ok = fieldError(phone, validPhone(phone.value) ? "" : "Use a valid Egyptian mobile number") && ok;
    if (mode === "delivery") {
      ok = fieldError(address, address.value.trim().length >= 6 ? "" : "Add a street and building") && ok;
    } else {
      fieldError(address, "");
    }
    if (count() === 0) { toast("Add something to the bag first"); return; }
    if (!ok) return;

    var btn = $("#placeOrder");
    if (btn.disabled) return;
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Placing order...";

    postJSON("/api/orders", {
      name: name.value.trim(),
      phone: phone.value.trim(),
      mode: mode,
      address: mode === "delivery" ? address.value.trim() : "",
      items: cart.map(function (l) { return { id: l.id, qty: l.qty }; }),
      hp: $("#coHp") ? $("#coHp").value : ""
    }).then(function (payload) {
      var order = payload.order || {};
      $("#doneRef").textContent = order.ref;
      $("#doneText").textContent = mode === "delivery"
        ? "Thanks " + name.value.trim().split(" ")[0] + ". " + money(order.total) + " due on delivery to " + address.value.trim() + ". We will call " + phone.value.trim() + " when the rider leaves, about 30–40 minutes."
        : "Thanks " + name.value.trim().split(" ")[0] + ". " + money(order.total) + " to pay at the counter. Ready for pickup in 15–20 minutes at 14 Road 231, Degla.";
      $("#cartView").hidden = true;
      $("#doneView").hidden = false;
      cart = [];
      save();
      paint();
      drawer.scrollTop = 0;
    }).catch(function (err) {
      toast(err.message || "Could not place the order. Try again.");
    }).then(function () {
      btn.disabled = false;
      btn.textContent = label;
    });
  });

  $("#newOrder").addEventListener("click", function () {
    $("#doneView").hidden = true;
    $("#cartView").hidden = false;
    $("#checkoutForm").reset();
    $$(".err").forEach(function (s) { s.textContent = ""; });
    $$(".field").forEach(function (f) { f.classList.remove("has-error"); });
    closeCart();
  });

  /* ---------- booking ---------- */
  var timeSelect = $("#bkTime");
  (function buildTimes() {
    for (var h = 12; h <= 23; h++) {
      [0, 30].forEach(function (m) {
        var label = ((h + 11) % 12 + 1) + ":" + (m === 0 ? "00" : "30") + (h < 12 ? " AM" : " PM");
        var o = document.createElement("option");
        o.value = h + ":" + (m === 0 ? "00" : "30");
        o.textContent = label;
        timeSelect.appendChild(o);
      });
    }
  })();

  var dateInput = $("#bkDate");
  (function setMinDate() {
    var t = new Date();
    var iso = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
    dateInput.min = iso;
  })();

  $("#bookForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#bkName"), phone = $("#bkPhone"), guests = $("#bkGuests");
    var ok = true;
    ok = fieldError(name, validName(name.value) ? "" : "Add your name") && ok;
    ok = fieldError(phone, validPhone(phone.value) ? "" : "Use a valid Egyptian mobile number") && ok;

    var dateMsg = "";
    if (!dateInput.value) dateMsg = "Pick a date";
    else {
      var picked = new Date(dateInput.value + "T12:00:00");
      var today = new Date(); today.setHours(0, 0, 0, 0);
      if (picked < today) dateMsg = "That date has passed";
    }
    ok = fieldError(dateInput, dateMsg) && ok;
    ok = fieldError(timeSelect, timeSelect.value ? "" : "Pick a time") && ok;
    ok = fieldError(guests, guests.value ? "" : "How many guests") && ok;
    if (!ok) return;

    var form = e.target;
    var btn = $('button[type="submit"]', form);
    if (btn && btn.disabled) return;
    if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = "Booking..."; }

    postJSON("/api/bookings", {
      name: name.value.trim(),
      phone: phone.value.trim(),
      party: Number(guests.value),
      date: dateInput.value,
      time: timeSelect.value,
      hp: $("#bkHp") ? $("#bkHp").value : ""
    }).then(function () {
      var d = new Date(dateInput.value + "T12:00:00");
      var nice = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
      var t = timeSelect.options[timeSelect.selectedIndex].textContent;
      $("#bookConfirmText").textContent =
        name.value.trim().split(" ")[0] + ", your table for " + guests.value + " is held for " + nice +
        " at " + t + ". We will text " + phone.value.trim() + " if anything changes.";
      $("#bookConfirm").hidden = false;
      $("#bookConfirm").scrollIntoView({ behavior: "smooth", block: "nearest" });
      form.reset();
      $$(".err").forEach(function (s) { s.textContent = ""; });
    }).catch(function (err) {
      toast(err.message || "Could not book the table. Try again.");
    }).then(function () {
      if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || "Confirm booking"; }
    });
  });

  /* ---------- toast ---------- */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2200);
  }

  /* ---------- header hide on scroll ---------- */
  var head = $("#siteHead"), lastY = window.scrollY, ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      if (y > 140 && y > lastY + 4) head.classList.add("is-hidden");
      else if (y < lastY - 4 || y < 80) head.classList.remove("is-hidden");
      lastY = y;
      ticking = false;
    });
  }, { passive: true });

  /* ---------- mobile nav ---------- */
  var burger = $("#burgerBtn"), nav = $("#nav");
  function closeNav() {
    document.body.classList.remove("nav-open");
    burger.setAttribute("aria-expanded", "false");
    if (!drawer.classList.contains("is-open")) document.body.classList.remove("no-scroll");
  }
  burger.addEventListener("click", function () {
    var open = document.body.classList.toggle("nav-open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) document.body.classList.add("no-scroll");
    else if (!drawer.classList.contains("is-open")) document.body.classList.remove("no-scroll");
  });
  $$("a", nav).forEach(function (a) { a.addEventListener("click", closeNav); });

  /* ---------- reveal ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i % 6, 5) * 60 + "ms";
      io.observe(el);
    });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- backend ---------- */
  function postJSON(url, payload) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) throw new Error(data.error || "Something went wrong. Try again.");
        return data;
      });
    });
  }

  function syncMenu() {
    fetch("/api/menu", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.items) || !data.items.length) return;
        MENU = data.items.map(function (it) {
          return { id: it.id, cat: it.category, name: it.name, price: it.price, img: it.image, desc: it.description };
        });
        renderMenu(false);
        cart = cart.filter(function (l) { return find(l.id); });
        save();
        paint();
      })
      .catch(function () {});
  }

  $("#year").textContent = new Date().getFullYear();
  paint();
  syncMenu();
})();
