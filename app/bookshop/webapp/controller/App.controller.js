sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Label",
    "sap/m/Select",
    "sap/ui/core/Item",
    "sap/m/Input",
    "sap/m/VBox",
    "sap/m/HBox",
    "sap/m/Text",
    "sap/m/ObjectNumber",
    "sap/m/BusyDialog"
], function (
    Controller,
    JSONModel,
    MessageToast,
    MessageBox,
    Dialog,
    Button,
    Label,
    Select,
    Item,
    Input,
    VBox,
    HBox,
    Text,
    ObjectNumber,
    BusyDialog
) {
    "use strict";

    const API = "/book";

    const money = function (n) {
        return Number(n || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    };

    const dateTime = function (value) {
        return value
            ? new Date(value).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short"
            })
            : "—";
    };

    const daysBetween = function (start, end) {
        return Math.max(
            1,
            Math.ceil(
                (new Date(end || Date.now()) - new Date(start)) /
                86400000
            )
        );
    };

    return Controller.extend("capm.bookshop.controller.App", {

        onInit: function () {
            this._busy = new BusyDialog();
            this._transactionDialog = null;
            this._selectedBook = null;
            this._mode = "buy";

            this.loadCatalogue();
        },

        _api: async function (path, options) {
            const response = await fetch(`${API}${path}`, {
                headers: {
                    Accept: "application/json",
                    ...(options && options.body
                        ? { "Content-Type": "application/json" }
                        : {})
                },
                ...(options || {})
            });

            const body = response.status === 204
                ? null
                : await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    body && body.error && body.error.message ||
                    body && body.message ||
                    `Request failed (${response.status})`
                );
            }

            return body;
        },

        _model: function () {
            const view = this.getView();
            const model = view && view.getModel("vm");

            if (!model) {
                throw new Error(
                    'Named JSON model "vm" is not available on the App view.'
                );
            }

            return model;
        },

        _notifyError: function (message) {
            MessageBox.error(message, {
                title: "Bookshop error"
            });
        },

        // Safely update the connection status.
        _setConnectionStatus: function (text, state) {
            const view = this.getView && this.getView();
            const status = view && view.byId("connectionStatus");

            if (status) {
                status.setText(text);
                status.setState(state);
            } else {
                console.warn(
                    'Control "connectionStatus" was not found in the App view.'
                );
            }
        },

        // Load books and users from the CAP service.
        loadCatalogue: async function () {
            try {
                const [bookResult, userResult] = await Promise.all([
                    this._api(
                        "/Books?$select=ID,title,isbn,description,publishedOn,price,stock" +
                        "&$expand=author($select=ID,name)," +
                        "genre($select=ID,name)," +
                        "language($select=ID,name)"
                    ),
                    this._api("/Users?$select=ID,name,email")
                ]);

                const model = this._model();

                const books = (bookResult && bookResult.value) || [];
                const users = (userResult && userResult.value) || [];

                model.setProperty("/books", books);
                model.setProperty("/users", users);

                model.setProperty(
                    "/totalStock",
                    books.reduce(
                        (sum, book) => sum + Number(book.stock || 0),
                        0
                    )
                );

                model.setProperty(
                    "/totalGenres",
                    new Set(
                        books
                            .map(book => book.genre && book.genre.name)
                            .filter(Boolean)
                    ).size
                );

                const genres = [
                    ...new Set(
                        books
                            .map(book => book.genre && book.genre.name)
                            .filter(Boolean)
                    )
                ].sort();

                const view = this.getView();
                const select = view && view.byId("genreSelect");

                if (select) {
                    select.destroyItems();

                    select.addItem(new Item({
                        key: "",
                        text: "All genres"
                    }));

                    genres.forEach(function (genre) {
                        select.addItem(new Item({
                            key: genre,
                            text: genre
                        }));
                    });
                } else {
                    console.warn(
                        'Control "genreSelect" was not found. ' +
                        "Catalogue data will still be loaded."
                    );
                }

                this._applyFilters();

                this._setConnectionStatus(
                    "Connected to CAP service",
                    "Success"
                );

            } catch (error) {
                console.error("loadCatalogue failed:", error);

                this._setConnectionStatus(
                    "CAP service unavailable",
                    "Error"
                );

                this._notifyError(
                    "Could not load books. Check the CAP service at " +
                    "localhost:4004 and inspect the browser console.\n\n" +
                    (error && error.message
                        ? error.message
                        : String(error))
                );
            }
        },

        // Apply search, genre and sorting filters.
        _applyFilters: function () {
            const model = this._model();

            const query = String(
                model.getProperty("/search") || ""
            ).trim().toLowerCase();

            const genre = model.getProperty("/genre") || "";
            const sort = model.getProperty("/sort") || "title";

            let books = (
                model.getProperty("/books") || []
            ).filter(function (book) {
                const fields = [
                    book.title,
                    book.isbn,
                    book.description,
                    book.author && book.author.name,
                    book.genre && book.genre.name,
                    book.language && book.language.name
                ];

                return fields.some(function (value) {
                    return String(value || "")
                        .toLowerCase()
                        .includes(query);
                }) && (
                    !genre ||
                    (book.genre && book.genre.name) === genre
                );
            });

            books.sort(function (a, b) {
                if (sort === "priceAsc") {
                    return Number(a.price) - Number(b.price);
                }

                if (sort === "priceDesc") {
                    return Number(b.price) - Number(a.price);
                }

                if (sort === "stock") {
                    return Number(b.stock) - Number(a.stock);
                }

                return String(a.title).localeCompare(String(b.title));
            });

            model.setProperty("/filteredBooks", books);
        },

        onSearch: function (event) {
            this._model().setProperty(
                "/search",
                event.getParameter("newValue") !== undefined
                    ? event.getParameter("newValue")
                    : event.getParameter("query") || ""
            );

            this._applyFilters();
        },

        onGenreChange: function (event) {
            this._model().setProperty(
                "/genre",
                event.getSource().getSelectedKey()
            );

            this._applyFilters();
        },

        onSortChange: function (event) {
            this._model().setProperty(
                "/sort",
                event.getSource().getSelectedKey()
            );

            this._applyFilters();
        },

        onTabSelect: function (event) {
            if (event.getParameter("key") === "admin") {
                this.loadAdmin();
            }
        },

        onAdminTab: function () {
            this.loadAdmin();
        },

        onRefresh: async function () {
            await this.loadCatalogue();

            const view = this.getView();
            const tabs = view && view.byId("mainTabs");

            if (tabs && tabs.getSelectedKey() === "admin") {
                await this.loadAdmin();
            }
        },

        onBuy: function (event) {
            this._openTransaction(
                "buy",
                event.getSource().getBindingContext("vm").getObject()
            );
        },

        onRent: function (event) {
            this._openTransaction(
                "rent",
                event.getSource().getBindingContext("vm").getObject()
            );
        },

        _openTransaction: function (mode, book) {
            this._mode = mode;
            this._selectedBook = book;

            const users = this._model().getProperty("/users") || [];

            const customerSelect = new Select({
                width: "100%",
                selectedKey: "",
                items: users.map(function (user) {
                    return new Item({
                        key: user.ID,
                        text: `${user.name}${user.email
                            ? " — " + user.email
                            : ""}`
                    });
                })
            });

            const quantity = new Input({
                value: "1",
                type: "Number",
                min: 1,
                max: String(book.stock),
                width: "100%"
            });

            const rate = mode === "rent"
                ? Number(book.price || 0) * 0.05
                : Number(book.price || 0);

            const estimate = new Text({
                text: `Estimated ${
                    mode === "rent"
                        ? "daily rental charge"
                        : "total"
                }: INR ${money(rate)}`
            });

            quantity.attachLiveChange(function () {
                const qty = Math.max(
                    1,
                    Math.floor(Number(quantity.getValue()) || 1)
                );

                estimate.setText(
                    `Estimated ${
                        mode === "rent"
                            ? "daily rental charge"
                            : "total"
                    }: INR ${money(rate * qty)}` +
                    (mode === "rent" ? " / day" : "")
                );
            });

            this._customerSelect = customerSelect;
            this._quantityInput = quantity;

            this._transactionDialog = new Dialog({
                title: mode === "buy" ? "Buy book" : "Rent book",
                contentWidth: "28rem",

                content: [
                    new VBox({
                        width: "100%",
                        items: [
                            new Text({
                                text: book.title,
                                design: "Bold"
                            }),
                            new Text({
                                text: `ISBN: ${book.isbn || "—"} · Available: ${book.stock}`
                            }),
                            new Label({
                                text: "Customer",
                                required: true
                            }),
                            customerSelect,
                            new Label({
                                text: "Quantity",
                                required: true
                            }),
                            quantity,
                            estimate
                        ]
                    }).addStyleClass("sapUiSmallMargin")
                ],

                beginButton: new Button({
                    text: mode === "buy"
                        ? "Confirm purchase"
                        : "Confirm rental",
                    type: "Emphasized",
                    press: () => this._confirmTransaction()
                }),

                endButton: new Button({
                    text: "Cancel",
                    press: () => this._transactionDialog.close()
                }),

                afterClose: () => {
                    this._transactionDialog.destroy();
                    this._transactionDialog = null;
                }
            });

            this.getView().addDependent(this._transactionDialog);
            this._transactionDialog.open();
        },

        _confirmTransaction: async function () {
            const userID = this._customerSelect.getSelectedKey();
            const quantity = Math.floor(
                Number(this._quantityInput.getValue())
            );
            const book = this._selectedBook;

            if (!userID) {
                MessageBox.warning("Please select a customer.");
                return;
            }

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > Number(book.stock)
            ) {
                MessageBox.warning(
                    `Enter a quantity between 1 and ${book.stock}.`
                );
                return;
            }

            this._busy.open();

            try {
                await this._api(
                    `/${this._mode === "buy" ? "buyBook" : "rentBook"}`,
                    {
                        method: "POST",
                        body: JSON.stringify({
                            userID,
                            bookID: book.ID,
                            quantity
                        })
                    }
                );

                this._transactionDialog.close();

                MessageToast.show(
                    this._mode === "buy"
                        ? "Purchase completed."
                        : "Rental created."
                );

                await this.loadCatalogue();

                const tabs = this.getView().byId("mainTabs");

                if (tabs && tabs.getSelectedKey() === "admin") {
                    await this.loadAdmin();
                }

            } catch (error) {
                this._notifyError(
                    `${this._mode === "buy" ? "Purchase" : "Rental"} failed: ${error.message}`
                );
            } finally {
                this._busy.close();
            }
        },

        // Load rental and purchase reports.
        loadAdmin: async function () {
            try {
                const [rentalsResult, purchasesResult] =
                    await Promise.all([
                        this._api(
                            "/Rentals?$orderby=rentedAt%20desc" +
                            "&$expand=user($select=ID,name,email)," +
                            "items($select=ID,quantity,dailyRate,returnedAt;" +
                            "$expand=book($select=ID,title,isbn))"
                        ),
                        this._api(
                            "/Purchases?$orderby=purchasedAt%20desc" +
                            "&$expand=user($select=ID,name,email)," +
                            "items($select=ID,quantity,unitPrice,lineTotal;" +
                            "$expand=book($select=ID,title,isbn))"
                        )
                    ]);

                const rentals = rentalsResult.value || [];
                const purchases = purchasesResult.value || [];

                const rentalRows = [];
                const purchaseRows = [];

                let rentalRevenue = 0;
                let activeRentals = 0;

                rentals.forEach(function (rental) {
                    (rental.items || []).forEach(function (item) {
                        const returned = !!item.returnedAt;

                        const days = daysBetween(
                            rental.rentedAt,
                            item.returnedAt
                        );

                        const amount =
                            Number(item.dailyRate || 0) *
                            Number(item.quantity || 1) *
                            days;

                        rentalRevenue += amount;

                        if (!returned) {
                            activeRentals++;
                        }

                        rentalRows.push({
                            rentalItemID: item.ID,
                            rentalIDShort: String(rental.ID || "").slice(0, 8),
                            bookTitle: item.book && item.book.title || "Unknown book",
                            isbn: item.book && item.book.isbn || "",
                            customerName: rental.user && rental.user.name || "Unknown customer",
                            customerEmail: rental.user && rental.user.email || "",
                            rentedOn: dateTime(rental.rentedAt),
                            quantity: item.quantity,
                            dailyRate: money(item.dailyRate),
                            returnedOn: dateTime(item.returnedAt),
                            status: returned ? "Returned" : "Active",
                            rentAccrued: money(amount)
                        });
                    });
                });

                let purchaseRevenue = 0;

                purchases.forEach(function (purchase) {
                    purchaseRevenue += Number(purchase.total || 0);

                    (purchase.items || []).forEach(function (item) {
                        purchaseRows.push({
                            purchaseIDShort: String(purchase.ID || "").slice(0, 8),
                            bookTitle: item.book && item.book.title || "Unknown book",
                            isbn: item.book && item.book.isbn || "",
                            customerName: purchase.user && purchase.user.name || "Unknown customer",
                            customerEmail: purchase.user && purchase.user.email || "",
                            purchasedOn: dateTime(purchase.purchasedAt),
                            quantity: item.quantity,
                            unitPrice: money(item.unitPrice),
                            lineTotal: money(item.lineTotal),
                            orderTotal: money(purchase.total)
                        });
                    });
                });

                const model = this._model();

                model.setProperty("/rentals", rentals);
                model.setProperty("/purchases", purchases);
                model.setProperty("/rentalRows", rentalRows);
                model.setProperty("/purchaseRows", purchaseRows);
                model.setProperty("/purchaseRevenue", money(purchaseRevenue));
                model.setProperty("/rentalRevenue", money(rentalRevenue));
                model.setProperty("/activeRentals", activeRentals);

            } catch (error) {
                console.error("loadAdmin failed:", error);

                this._notifyError(
                    `Could not load administration reports: ${error.message}`
                );
            }
        },

        onLoadAdmin: function () {
            this.loadAdmin();
        },

        onReturnRental: function (event) {
            const row = event.getSource()
                .getBindingContext("vm")
                .getObject();

            MessageBox.confirm(
                `Return all ${row.quantity} copy/copies of “${row.bookTitle}”?`,
                {
                    title: "Return rented book",
                    actions: [
                        MessageBox.Action.OK,
                        MessageBox.Action.CANCEL
                    ],
                    emphasizedAction: MessageBox.Action.OK,

                    onClose: async (action) => {
                        if (action !== MessageBox.Action.OK) {
                            return;
                        }

                        this._busy.open();

                        try {
                            await this._api("/returnRentalItem", {
                                method: "POST",
                                body: JSON.stringify({
                                    rentalItemID: row.rentalItemID
                                })
                            });

                            MessageToast.show(
                                "Book returned and stock updated."
                            );

                            await this.loadAdmin();
                            await this.loadCatalogue();

                        } catch (error) {
                            this._notifyError(
                                `Could not return book: ${error.message}`
                            );
                        } finally {
                            this._busy.close();
                        }
                    }
                }
            );
        }
    });
});