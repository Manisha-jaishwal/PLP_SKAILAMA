(function () {
  if (window.__plpLoaded) return;
  window.__plpLoaded = true;

  var plp = {
    version: 1.0,
    state: {
      mounted: false,
      products: [],
      cart: new Map(),
      isDrawerOpen: false,
      lastFocusedEl: null,
      toastTimer: null,
    },

    selectors: {
      gridMount: "[data-grid-mount]",
      drawerMount: "[data-drawer-mount]",
      cartToggle: "[data-cart-toggle]",
      cartCount: "[data-cart-count]",
      collectionTitle: "[data-collection-title]",
      collectionSubtitle: "[data-collection-subtitle]",
      toast: "[data-toast]",
      card: ".plpCard",
      variantSelect: ".plpVariantSelect",
      addButton: ".plpAddButton",
      drawer: ".plpDrawer",
      drawerClose: ".plpDrawerClose",
      scrim: ".plpScrim",
      qtyButton: ".plpQtyButton",
      removeButton: ".plpRemoveButton",
      checkoutButton: ".plpCheckoutButton",
    },

    constants: {
      EVT_ADDED: "plp:added-to-cart",
      EVT_CART_CHANGED: "plp:cart-changed",
      ERR_NO_VARIANT: "This product has no selectable variant.",
      CURRENCY: "USD",
    },

    bootstrap: function (data) {
      if (plp.state.mounted) {
        return;
      }
      if (!data || !Array.isArray(data.products)) {
        return;
      }

      plp.state.products = data.products;
      plp.state.mounted = true;

      plp.render.page(data);
      plp.render.grid();
      plp.render.drawer();
      plp.render.cartCount();
      plp.bindEvents();
    },

    render: {
      page: function (data) {
        var title = document.querySelector(plp.selectors.collectionTitle);
        var subtitle = document.querySelector(plp.selectors.collectionSubtitle);
        if (title) title.textContent = data.collectionTitle || "Shop";
        if (subtitle) subtitle.textContent = data.collectionSubtitle || "";
      },

      grid: function () {
        var mount = document.querySelector(plp.selectors.gridMount);
        if (!mount) return;

        mount.innerHTML = plp.state.products.map(function (product) {
          var variants = Array.isArray(product.variants) ? product.variants : [];
          var options = variants.map(function (variant) {
            return '<option value="' + plp.utility.escape(variant.id) + '">' +
              plp.utility.escape(variant.name) + '</option>';
          }).join("");

          var compareAt = product.compareAt
            ? '<span class="plpCompareAt">' + plp.utility.money(product.compareAt) + '</span>'
            : "";

          return (
            '<article class="plpCard" data-product-id="' + plp.utility.escape(product.id) + '">' +
              '<div class="plpCardImage" style="background:' + plp.utility.escape(product.gradient || "linear-gradient(135deg,#ddd,#aaa)") + '">' +
                '<span class="plpCardTag">' + plp.utility.escape(product.category || "Collection") + '</span>' +
              '</div>' +
              '<div class="plpCardBody">' +
                '<h2 class="plpCardName">' + plp.utility.escape(product.name) + '</h2>' +
                '<div class="plpPriceRow">' +
                  '<span class="plpPrice">' + plp.utility.money(product.price) + '</span>' +
                  compareAt +
                '</div>' +
                '<label class="plpVariantLabel" for="plpVariant-' + plp.utility.escape(product.id) + '">Variant</label>' +
                '<select class="plpVariantSelect" id="plpVariant-' + plp.utility.escape(product.id) + '" aria-label="' +
                  plp.utility.escape(product.name + " variant") + '">' +
                  options +
                '</select>' +
                '<button class="plpAddButton" type="button" data-action="add">Add to cart</button>' +
              '</div>' +
            '</article>'
          );
        }).join("");
      },

      drawer: function () {
        var mount = document.querySelector(plp.selectors.drawerMount);
        if (!mount) return;

        var rows = Array.from(plp.state.cart.values());
        var hasItems = rows.length > 0;
        var total = plp.cart.subtotal();

        mount.innerHTML =
          '<div class="plpScrim" data-action="close" aria-hidden="true"></div>' +
          '<aside class="plpDrawer" id="plpDrawer" role="dialog" aria-modal="true" aria-labelledby="plpDrawerTitle" aria-hidden="' +
            (plp.state.isDrawerOpen ? "false" : "true") + '">' +
            '<header class="plpDrawerHead">' +
              '<h2 class="plpDrawerTitle" id="plpDrawerTitle">Your cart</h2>' +
              '<button class="plpDrawerClose" type="button" data-action="close" aria-label="Close cart">×</button>' +
            '</header>' +
            '<div class="plpDrawerBody">' +
              (hasItems ? rows.map(plp.render.cartRow).join("") :
                '<div class="plpEmpty">' +
                  '<p class="plpEmptyTitle">Your cart is empty</p>' +
                  '<p class="plpEmptyText">Add something you like and it will appear here.</p>' +
                '</div>') +
            '</div>' +
            '<footer class="plpDrawerFoot">' +
              '<div class="plpSubtotal">' +
                '<span class="plpSubtotalLabel">Subtotal</span>' +
                '<span class="plpSubtotalValue">' + plp.utility.money(total) + '</span>' +
              '</div>' +
              '<button class="plpCheckoutButton" type="button" data-action="checkout" ' + (hasItems ? "" : "disabled") + '>Checkout</button>' +
            '</footer>' +
          '</aside>';

        mount.classList.toggle("plpDrawerOpen", plp.state.isDrawerOpen);

        var drawer = mount.querySelector(plp.selectors.drawer);
        if (drawer) drawer.setAttribute("aria-hidden", plp.state.isDrawerOpen ? "false" : "true");

        var toggle = document.querySelector(plp.selectors.cartToggle);
        if (toggle) toggle.setAttribute("aria-expanded", plp.state.isDrawerOpen ? "true" : "false");
      },

      cartRow: function (item) {
        return (
          '<article class="plpCartRow" data-cart-key="' + plp.utility.escape(item.key) + '">' +
            '<div class="plpCartThumb" style="background:' + plp.utility.escape(item.gradient || "linear-gradient(135deg,#ddd,#aaa)") + '" aria-hidden="true"></div>' +
            '<div class="plpCartInfo">' +
              '<h3 class="plpCartName">' + plp.utility.escape(item.productName) + '</h3>' +
              '<p class="plpCartVariant">' + plp.utility.escape(item.variantName) + '</p>' +
              '<div class="plpCartMeta">' +
                '<div class="plpQty" aria-label="Quantity controls">' +
                  '<button class="plpQtyButton" type="button" data-action="decrease" aria-label="Decrease quantity">−</button>' +
                  '<span class="plpQtyValue" aria-live="polite">' + item.quantity + '</span>' +
                  '<button class="plpQtyButton" type="button" data-action="increase" aria-label="Increase quantity">+</button>' +
                '</div>' +
                '<span class="plpLineTotal">' + plp.utility.money(item.price * item.quantity) + '</span>' +
              '</div>' +
              '<button class="plpRemoveButton" type="button" data-action="remove">Remove</button>' +
            '</div>' +
          '</article>'
        );
      },

      cartCount: function () {
        var countEl = document.querySelector(plp.selectors.cartCount);
        if (!countEl) return;

        var count = plp.cart.count();
        countEl.textContent = String(count);
        countEl.hidden = count === 0;
        countEl.setAttribute("aria-label", count + (count === 1 ? " item in cart" : " items in cart"));
      },

      toast: function (message) {
        var toast = document.querySelector(plp.selectors.toast);
        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("plpToastVisible");

        window.clearTimeout(plp.state.toastTimer);
        plp.state.toastTimer = window.setTimeout(function () {
          toast.classList.remove("plpToastVisible");
        }, 1800);
      },
    },

    bindEvents: function () {
      var grid = document.querySelector(plp.selectors.gridMount);
      var drawerMount = document.querySelector(plp.selectors.drawerMount);
      var cartToggle = document.querySelector(plp.selectors.cartToggle);

      if (grid) grid.addEventListener("click", plp.handlers.onGridClick);
      if (drawerMount) drawerMount.addEventListener("click", plp.handlers.onDrawerClick);
      if (cartToggle) cartToggle.addEventListener("click", plp.handlers.onCartToggle);
      document.addEventListener("keydown", plp.handlers.onKeyDown);
    },

    handlers: {
      onGridClick: function (e) {
        var button = e.target.closest(plp.selectors.addButton);
        if (!button) return;

        var card = button.closest(plp.selectors.card);
        if (!card) return;

        var productId = card.getAttribute("data-product-id");
        var select = card.querySelector(plp.selectors.variantSelect);
        var variantId = select ? select.value : "";

        if (!variantId) {
          plp.render.toast(plp.constants.ERR_NO_VARIANT);
          return;
        }

        plp.cart.add(productId, variantId);
      },

      onDrawerClick: function (e) {
        var actionEl = e.target.closest("[data-action]");
        if (!actionEl) return;

        var action = actionEl.getAttribute("data-action");
        if (action === "close") {
          plp.drawer.close();
          return;
        }
        if (action === "checkout") {
          plp.render.toast("Checkout is a demo stub.");
          return;
        }

        var row = actionEl.closest(".plpCartRow");
        if (!row) return;

        var key = row.getAttribute("data-cart-key");
        if (action === "increase") plp.cart.change(key, 1);
        if (action === "decrease") plp.cart.change(key, -1);
        if (action === "remove") plp.cart.remove(key);
      },

      onCartToggle: function () {
        if (plp.state.isDrawerOpen) plp.drawer.close();
        else plp.drawer.open();
      },

      onKeyDown: function (e) {
        if (e.key === "Escape" && plp.state.isDrawerOpen) plp.drawer.close();
      }
    },

    cart: {
      key: function (productId, variantId) {
        return productId + "::" + variantId;
      },

      findProduct: function (productId) {
        return plp.state.products.find(function (product) {
          return String(product.id) === String(productId);
        });
      },

      findVariant: function (product, variantId) {
        return (product.variants || []).find(function (variant) {
          return String(variant.id) === String(variantId);
        });
      },

      add: function (productId, variantId) {
        var product = plp.cart.findProduct(productId);
        if (!product) return;

        var variant = plp.cart.findVariant(product, variantId);
        if (!variant) return;

        var key = plp.cart.key(productId, variantId);
        var current = plp.state.cart.get(key);

        if (current) {
          current.quantity += 1;
        } else {
          plp.state.cart.set(key, {
            key: key,
            productId: product.id,
            variantId: variant.id,
            productName: product.name,
            variantName: variant.name,
            price: Number(product.price) || 0,
            gradient: product.gradient,
            quantity: 1,
          });
        }

        plp.render.drawer();
        plp.render.cartCount();
        plp.render.toast(product.name + " — " + variant.name + " added");

        plp.domUtils.emitCustomEvent({
          eventName: plp.constants.EVT_ADDED,
          detail: {
            productId: product.id,
            variantId: variant.id,
            quantity: plp.state.cart.get(key).quantity,
            at: Date.now(),
          },
        });
        plp.domUtils.emitCustomEvent({
          eventName: plp.constants.EVT_CART_CHANGED,
          detail: { count: plp.cart.count(), subtotal: plp.cart.subtotal() },
        });
      },

      change: function (key, delta) {
        var item = plp.state.cart.get(key);
        if (!item) return;

        item.quantity += delta;
        if (item.quantity <= 0) {
          plp.state.cart.delete(key);
        }

        plp.render.drawer();
        plp.render.cartCount();
        plp.domUtils.emitCustomEvent({
          eventName: plp.constants.EVT_CART_CHANGED,
          detail: { count: plp.cart.count(), subtotal: plp.cart.subtotal() },
        });
      },

      remove: function (key) {
        if (!plp.state.cart.has(key)) return;
        plp.state.cart.delete(key);

        plp.render.drawer();
        plp.render.cartCount();
        plp.domUtils.emitCustomEvent({
          eventName: plp.constants.EVT_CART_CHANGED,
          detail: { count: plp.cart.count(), subtotal: plp.cart.subtotal() },
        });
      },

      count: function () {
        return Array.from(plp.state.cart.values()).reduce(function (sum, item) {
          return sum + item.quantity;
        }, 0);
      },

      subtotal: function () {
        return Array.from(plp.state.cart.values()).reduce(function (sum, item) {
          return sum + (item.price * item.quantity);
        }, 0);
      }
    },

    drawer: {
      open: function () {
        plp.state.lastFocusedEl = document.activeElement;
        plp.state.isDrawerOpen = true;
        plp.render.drawer();

        var close = document.querySelector(plp.selectors.drawerClose);
        if (close) close.focus();

        document.body.style.overflow = "hidden";
      },

      close: function () {
        plp.state.isDrawerOpen = false;
        plp.render.drawer();
        document.body.style.overflow = "";

        if (plp.state.lastFocusedEl && typeof plp.state.lastFocusedEl.focus === "function") {
          plp.state.lastFocusedEl.focus();
        }
      }
    },

    domUtils: {
      emitCustomEvent: function (opts) {
        var evt = new CustomEvent(opts.eventName, {
          detail: opts.detail || {},
          bubbles: opts.bubbles !== false,
          cancelable: opts.cancelable === true,
        });
        document.dispatchEvent(evt);
      }
    },

    utility: {
      money: function (value) {
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: plp.constants.CURRENCY,
          maximumFractionDigits: 2,
        }).format(Number(value) || 0);
      },

      escape: function (value) {
        return String(value ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      },

    },
  };

  window.plp = plp;

  if (document.querySelector(plp.selectors.gridMount) && window.shopifyLiquidValuesPLP) {
    plp.bootstrap(window.shopifyLiquidValuesPLP);
  }
})();
