(function () {
  "use strict";

  // Мобильное меню
  var burger = document.querySelector(".burger");
  var nav = document.getElementById("nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Окно заявки
  var modal = document.getElementById("lead-modal");
  document.addEventListener("click", function (e) {
    var trigger = e.target.closest("[data-lead]");
    if (trigger && modal) {
      e.preventDefault();
      // подставляем программу, по которой нажали «Заявка» (или возвращаем значение по умолчанию)
      var prog = trigger.getAttribute("data-program");
      var pf = modal.querySelector("[data-program-field]");
      var ta = modal.querySelector("textarea");
      if (pf && pf.dataset.def === undefined) { pf.dataset.def = pf.value; ta.dataset.def = ta.value; }
      if (pf) pf.value = prog || pf.dataset.def;
      if (ta) ta.value = prog ? "Интересует: " + prog : ta.dataset.def;
      if (typeof modal.showModal === "function") modal.showModal();
      else location.hash = "zayavka";
      var first = modal.querySelector("input:not([type=hidden]):not(.hp)");
      if (first) first.focus();
    }
    if (e.target.closest("[data-close]") || e.target === modal) modal.close();
  });

  // Поиск по каталогу программ
  var input = document.querySelector("[data-search-input]");
  var scope = document.querySelector("[data-search-scope]");
  if (input && scope) {
    var cards = Array.prototype.slice.call(scope.querySelectorAll("[data-search]"));
    var groups = Array.prototype.slice.call(scope.querySelectorAll("[data-search-group]"));
    var empty = scope.querySelector("[data-search-empty]");
    var norm = function (s) { return s.toLowerCase().replace(/ё/g, "е"); };
    input.addEventListener("input", function () {
      var words = norm(input.value.trim()).split(/\s+/).filter(Boolean);
      var total = 0;
      cards.forEach(function (c) {
        var text = norm(c.getAttribute("data-search"));
        var ok = words.every(function (w) { return text.indexOf(w) !== -1; });
        c.hidden = !ok;
        if (ok) total++;
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector("[data-search]:not([hidden])"); });
      if (empty) empty.hidden = total > 0;
    });
  }

  // Отправка заявки
  var cfg = window.SITE_FORM || {};
  document.querySelectorAll("[data-lead-form]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = form.querySelector(".lead-form__msg");
      msg.className = "lead-form__msg";
      var ok = true;
      form.querySelectorAll("[required]").forEach(function (f) {
        var bad = f.type === "checkbox" ? !f.checked : !f.value.trim();
        (f.type === "checkbox" ? f.closest(".check") : f).classList.toggle("invalid", bad);
        if (bad) ok = false;
      });
      var phone = form.querySelector("[type=tel]");
      if (phone && phone.value.replace(/\D/g, "").length < 10) { phone.classList.add("invalid"); ok = false; }
      if (!ok) { msg.textContent = "Заполните обязательные поля и подтвердите согласие."; msg.classList.add("err"); return; }
      if (form.querySelector(".hp").value) return;

      var data = new FormData(form);
      data.delete("_gotcha");
      var btn = form.querySelector("[type=submit]");

      if (!cfg.endpoint) {
        // Сервис приёма заявок не подключён — открываем почтовую программу с готовым письмом
        var body = [];
        data.forEach(function (v, k) { if (v) body.push(k + ": " + v); });
        location.href = "mailto:" + cfg.email + "?subject=" + encodeURIComponent("Заявка на обучение с сайта") + "&body=" + encodeURIComponent(body.join("\n"));
        msg.textContent = "Откроется почтовая программа с готовым письмом. Или позвоните нам — так быстрее.";
        msg.classList.add("ok");
        return;
      }

      btn.disabled = true;
      fetch(cfg.endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); })
        .then(function () {
          form.reset();
          msg.textContent = cfg.success;
          msg.classList.add("ok");
          if (window.ym && window.SITE_METRIKA) window.ym(window.SITE_METRIKA, "reachGoal", "lead");
        })
        .catch(function () {
          msg.textContent = "Не удалось отправить заявку. Позвоните нам или напишите на " + cfg.email;
          msg.classList.add("err");
        })
        .finally(function () { btn.disabled = false; });
    });
  });
})();
