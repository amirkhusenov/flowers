(() => {
    "use strict";

    const CART_KEY = "pionflo_cart_v1";

    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

    const formatRub = (n) => {
        try {
            return new Intl.NumberFormat("ru-RU").format(n);
        } catch {
            return String(n);
        }
    };

    const Cart = {
        get() {
            try {
                const raw = localStorage.getItem(CART_KEY);
                const data = raw ? JSON.parse(raw) : [];
                if (!Array.isArray(data)) return [];
                return data
                    .map((x) => ({
                        id: String(x?.id ?? ""),
                        title: String(x?.title ?? ""),
                        price: Number(x?.price ?? 0),
                        img: String(x?.img ?? ""),
                        qty: Number(x?.qty ?? 0),
                    }))
                    .filter((x) => x.id && x.price > 0 && x.qty > 0);
            } catch {
                return [];
            }
        },

        set(items) {
            try {
                localStorage.setItem(CART_KEY, JSON.stringify(items));
            } catch {
            }
        },

        add(product) {
            const items = Cart.get();
            const i = items.findIndex((x) => x.id === product.id);
            if (i >= 0) items[i].qty += 1;
            else items.push({ ...product, qty: 1 });
            Cart.set(items);
        },

        setQty(id, qty) {
            const items = Cart.get()
                .map((x) => (x.id === id ? { ...x, qty } : x))
                .filter((x) => x.qty > 0);
            Cart.set(items);
        },

        count() {
            return Cart.get().reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
        },
    };

    const updateCartBadges = () => {
        const count = Cart.count();
        for (const el of $$("[data-cart-count]")) {
            el.textContent = count > 0 ? String(count) : "";
            el.classList.toggle("is-hidden", count <= 0);
        }
    };

    const getProductFromPage = () => {
        const el = $("[data-product-id]");
        if (!el) return null;

        const id = el.getAttribute("data-product-id") || "";
        const title = el.getAttribute("data-product-title") || "Товар";
        const price = Number(el.getAttribute("data-product-price") || "0");
        const img = el.getAttribute("data-product-img") || "./img/flowers.jpg";

        if (!id || !Number.isFinite(price) || price <= 0) return null;
        return { id, title, price, img };
    };

    const initProductPage = () => {
        const addBtn = $("[data-cart-add]");
        if (!addBtn) return;

        addBtn.addEventListener("click", () => {
            const product = getProductFromPage();
            if (!product) return;

            Cart.add(product);
            updateCartBadges();
        });
    };

    const renderCartPage = () => {
        const root = $("[data-cart]");
        if (!root) return;

        const empty = $("[data-cart-empty]", root);
        const list = $("[data-cart-list]", root);
        const footer = $("[data-cart-footer]", root);
        const totalEl = $("[data-cart-total]", root);
        const checkoutBtn = $("[data-checkout]");

        if (!empty || !list || !footer || !totalEl) return;

        const items = Cart.get();
        list.innerHTML = "";
        if (checkoutBtn) checkoutBtn.disabled = items.length === 0;

        if (items.length === 0) {
            empty.hidden = false;
            footer.hidden = true;
            updateCartBadges();
            return;
        }

        empty.hidden = true;
        footer.hidden = false;

        let total = 0;
        const frag = document.createDocumentFragment();

        for (const it of items) {
            total += it.price * it.qty;

            const li = document.createElement("li");
            li.className = "cart-item";
            li.dataset.id = it.id;
            li.innerHTML = `
        <div class="cart-item__media">
          <img class="cart-item__img" alt="">
        </div>
        <div class="cart-item__info">
          <div class="cart-item__title"></div>
          <div class="cart-item__meta">${formatRub(it.price)} ₽</div>
          <div class="cart-item__qty">
            <button class="cart-item__qty-btn" type="button" data-qty="dec" aria-label="Уменьшить">−</button>
            <span class="cart-item__qty-num">${it.qty}</span>
            <button class="cart-item__qty-btn" type="button" data-qty="inc" aria-label="Увеличить">+</button>
          </div>
        </div>
        <button class="cart-item__remove" type="button" data-remove aria-label="Удалить">×</button>
      `;

            const img = $(".cart-item__img", li);
            const title = $(".cart-item__title", li);
            if (img) {
                img.src = it.img || "./img/flowers.jpg";
                img.alt = it.title || "Товар";
                img.loading = "lazy";
                img.decoding = "async";
            }
            if (title) title.textContent = it.title || "Товар";

            frag.appendChild(li);
        }

        list.appendChild(frag);
        totalEl.textContent = formatRub(total);
        updateCartBadges();
    };

    const initCartPage = () => {
        const root = $("[data-cart]");
        if (!root) return;

        root.addEventListener("click", (e) => {
            const t = e.target;
            const item = t.closest(".cart-item");
            if (!item) return;

            const id = item.dataset.id;
            if (!id) return;

            if (t.matches("[data-remove]")) {
                Cart.setQty(id, 0);
                renderCartPage();
                return;
            }

            const qBtn = t.closest("[data-qty]");
            if (qBtn) {
                const items = Cart.get();
                const cur = items.find((x) => x.id === id);
                if (!cur) return;

                const dir = qBtn.getAttribute("data-qty");
                if (dir === "inc") Cart.setQty(id, cur.qty + 1);
                if (dir === "dec") Cart.setQty(id, cur.qty - 1);
                renderCartPage();
            }
        });
    };

    const init = () => {
        initProductPage();
        initCartPage();
        updateCartBadges();
        renderCartPage();

        for (const btn of $$("[data-back]")) {
            btn.addEventListener("click", () => {
                if (window.history.length > 1) window.history.back();
                else window.location.href = "./index.html";
            });
        }

        for (const btn of $$("[data-checkout]")) {
            btn.addEventListener("click", () => {
                if (btn.disabled) return;
                window.location.href = "./checkout.html";
            });
        }

        const recipientToggle = $("[data-recipient-toggle]");
        const recipientField = $("[data-recipient-field]");
        const recipientPhone = $("#c-recipient-phone");
        if (recipientToggle && recipientField && recipientPhone) {
            const sync = () => {
                const on = Boolean(recipientToggle.checked);
                recipientField.classList.toggle("is-hidden", !on);
                recipientPhone.required = on;
                if (!on) recipientPhone.value = "";
            };
            recipientToggle.addEventListener("change", sync);
            sync();
        }

        const form = $("[data-checkout-form]");
        if (form) {
            const hint = $("[data-checkout-hint]");
            form.addEventListener("submit", (e) => {
                e.preventDefault();

                if (Cart.get().length === 0) {
                    window.location.href = "./cart.html";
                    return;
                }

                if (!form.checkValidity()) {
                    if (hint) hint.hidden = false;
                    return;
                }

                if (hint) hint.hidden = true;
                // Демо-подтверждение: позже можно отправлять на сервер / WP
                window.location.href = "./cart.html";
            });
        }

        window.addEventListener("storage", (e) => {
            if (e.key !== CART_KEY) return;
            updateCartBadges();
            renderCartPage();
        });
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }
})();
