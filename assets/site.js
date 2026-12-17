/* ○○歯科医院（仮） 試作サイト 共通スクリプト
   - 共通データ（data.js）から医院情報・診療時間表・料金表・問い合わせ種別を描画する
   - スマホ用メニューの開閉
   - 問い合わせフォームの検証と送信（Web3Forms、受信先は制作者のアドレス） */
(function () {
  "use strict";

  var C = window.CLINIC;

  if (C) {
    document.querySelectorAll("[data-clinic]").forEach(function (el) {
      var key = el.getAttribute("data-clinic");
      if (C[key] != null) { el.textContent = C[key]; }
    });
    document.querySelectorAll(".js-tel").forEach(function (el) {
      el.setAttribute("href", C.phoneHref);
    });

    document.querySelectorAll("[data-hours-table]").forEach(function (table) {
      var head = "<thead><tr>" + C.hoursTable.head.map(function (h) {
        return "<th scope=\"col\">" + h + "</th>";
      }).join("") + "</tr></thead>";
      var body = C.hoursTable.rows.map(function (row) {
        var cells = row.cells.map(function (c) {
          return c === "休" ? "<td class=\"closed\">休</td>" : "<td>" + c + "</td>";
        }).join("");
        return "<tr><th scope=\"row\">" + row.label + "</th>" + cells + "</tr>";
      }).join("");
      table.innerHTML = head + "<tbody>" + body + "</tbody>";
    });

    document.querySelectorAll("[data-fees-body]").forEach(function (tbody) {
      tbody.innerHTML = C.fees.map(function (f) {
        return "<tr><td>" + f.item + "</td><td class=\"amount\">" + f.price + "</td></tr>";
      }).join("");
    });

    document.querySelectorAll("[data-contact-types]").forEach(function (sel) {
      C.contactTypes.forEach(function (t) {
        var o = document.createElement("option");
        o.value = t;
        o.textContent = t;
        sel.appendChild(o);
      });
    });
  }

  /* スマホ用メニュー */
  var menuBtn = document.querySelector(".menu-btn");
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = document.body.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* 問い合わせフォーム */
  var form = document.getElementById("contactForm");
  if (form) { initForm(form); }

  function initForm(form) {
    var FORM_ACCESS_KEY = "302c105f-f814-4b81-8849-c68d31f43610";
    var submitBtn = document.getElementById("submitBtn");
    var submitError = document.getElementById("submitError");
    var done = document.getElementById("formDone");
    var doneTitle = document.getElementById("doneTitle");

    var fields = {
      name: {
        el: document.getElementById("f-name"),
        validate: function (v) { return v.trim() !== "" ? "" : "お名前を入力してください。"; }
      },
      email: {
        el: document.getElementById("f-email"),
        validate: function (v) {
          if (v.trim() === "") { return "メールアドレスを入力してください。"; }
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "メールアドレスの形式をご確認ください。";
        }
      },
      type: {
        el: document.getElementById("f-type"),
        validate: function (v) { return v !== "" ? "" : "問い合わせ種別を選んでください。"; }
      },
      message: {
        el: document.getElementById("f-message"),
        validate: function (v) { return v.trim() !== "" ? "" : "お問い合わせ内容を入力してください。"; }
      },
      consent: {
        el: document.getElementById("f-consent"),
        validate: function (v) { return v ? "" : "個人情報の取扱いへの同意が必要です。"; }
      }
    };

    function fieldValue(f) {
      return f.el.type === "checkbox" ? f.el.checked : f.el.value;
    }

    function validateField(key) {
      var f = fields[key];
      var msg = f.validate(fieldValue(f));
      var wrap = f.el.closest(".field");
      var err = document.getElementById("err-" + key);
      if (wrap) { wrap.classList.toggle("invalid", msg !== ""); }
      f.el.setAttribute("aria-invalid", msg !== "" ? "true" : "false");
      if (err) {
        err.textContent = msg;
        err.classList.toggle("show", msg !== "");
      }
      return msg === "";
    }

    Object.keys(fields).forEach(function (key) {
      var el = fields[key].el;
      el.setAttribute("aria-describedby", "err-" + key);
      document.getElementById("err-" + key).setAttribute("aria-live", "polite");
      el.addEventListener("blur", function () { validateField(key); });
      el.addEventListener("change", function () {
        if (el.closest(".field").classList.contains("invalid")) { validateField(key); }
      });
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      submitError.classList.remove("show");
      var firstInvalid = null;
      Object.keys(fields).forEach(function (key) {
        if (!validateField(key) && !firstInvalid) { firstInvalid = fields[key].el; }
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      var originalLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = "送信中…";

      function fail() {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
        submitError.textContent = "送信できませんでした。お手数ですが、お電話（" +
          (C ? C.phone : "00-0000-0000") + "）でご連絡ください。";
        submitError.classList.add("show");
      }

      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          access_key: FORM_ACCESS_KEY,
          subject: fields.name.el.value.trim() + " 様よりお問い合わせ",
          from_name: fields.name.el.value.trim(),
          "氏名": fields.name.el.value.trim(),
          "メールアドレス": fields.email.el.value.trim(),
          "問い合わせ種別": fields.type.el.value,
          "お問い合わせ内容": fields.message.el.value.trim(),
          botcheck: document.getElementById("f-botcheck").checked
        })
      }).then(function (res) {
        return res.json();
      }).then(function (data) {
        if (data && data.success) {
          form.style.display = "none";
          done.classList.add("show");
          if (doneTitle) { doneTitle.focus(); }
        } else {
          fail();
        }
      }).catch(fail);
    });
  }
})();
