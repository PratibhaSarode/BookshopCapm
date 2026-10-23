sap.ui.define(["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel", "sap/m/MessageBox", "sap/m/MessageToast", "sap/m/Dialog", "sap/m/Button", "sap/m/Label", "sap/m/Select", "sap/ui/core/Item", "sap/m/Input", "sap/m/VBox"], function (Controller, JSONModel, MessageBox, MessageToast, Dialog, Button, Label, Select, Item, Input, VBox) {
  "use strict";
  const API = "/book";
  return Controller.extend("capm.bookshop.controller.Books", {
    onInit: function () { this.loadBooks(); },
    _request: async function (path, options) {
      const response = await fetch(API + path, { headers: { Accept: "application/json", ...(options && options.body ? { "Content-Type": "application/json" } : {}) }, ...(options || {}) });
      const data = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error?.message || data?.message || `Request failed (${response.status})`);
      return data;
    },
    loadBooks: async function () {
      try {
        const [books, users] = await Promise.all([this._request("/Books?$select=ID,title,isbn,description,publishedOn,price,stock&$expand=author($select=name),genre($select=name),language($select=name)"), this._request("/Users?$select=ID,name,email")]);
        const rows = books.value || [];
        this.getView().setModel(new JSONModel({ books: rows, filteredBooks: rows, users: users.value || [], search: "" }), "vm");
      } catch (e) { MessageBox.error("Could not load the book catalogue. Ensure the CAP server is running on port 4004.\n\n" + e.message); }
    },
    onSearch: function (e) {
      const m = this.getView().getModel("vm"); const q = String(e.getParameter("newValue") || e.getParameter("query") || "").toLowerCase();
      m.setProperty("/search", q); m.setProperty("/filteredBooks", (m.getProperty("/books") || []).filter(b => [b.title,b.isbn,b.description,b.author?.name,b.genre?.name,b.language?.name].some(v => String(v || "").toLowerCase().includes(q))));
    },
    onRefresh: function () { this.loadBooks(); },
    onAdmin: function () { this.getOwnerComponent().getRouter().navTo("admin"); },
    onBookDetails: function (e) { const b = e.getSource().getBindingContext("vm").getObject(); this.getOwnerComponent().getRouter().navTo("details", { bookId: b.ID }); },
    onBuy: function (e) { this._openTransaction("buyBook", e.getSource().getBindingContext("vm").getObject()); },
    onRent: function (e) { this._openTransaction("rentBook", e.getSource().getBindingContext("vm").getObject()); },
    _openTransaction: function (action, book) {
      const model = this.getView().getModel("vm"); const users = model.getProperty("/users") || [];
      if (!users.length) { MessageBox.error("No customers are available. Check the Users seed data."); return; }
      const customer = new Select({ width: "100%", items: users.map(u => new Item({ key: u.ID, text: `${u.name} (${u.email})` })) });
      const quantity = new Input({ type: "Number", value: "1", width: "100%" });
      const dialog = new Dialog({ title: action === "buyBook" ? "Buy book" : "Rent book", contentWidth: "28rem", content: [new VBox({ class: "sapUiSmallMargin", items: [new Label({ text: `Book: ${book.title}` }), new Label({ text: "Customer" }), customer, new Label({ text: "Quantity" }), quantity] })], beginButton: new Button({ text: action === "buyBook" ? "Confirm purchase" : "Confirm rental", type: "Emphasized", press: async () => {
        const qty = Number(quantity.getValue()); if (!customer.getSelectedKey() || !Number.isInteger(qty) || qty < 1 || qty > Number(book.stock)) { MessageBox.warning("Select a customer and enter a whole-number quantity within available stock."); return; }
        try { await this._request("/" + action, { method: "POST", body: JSON.stringify({ userID: customer.getSelectedKey(), bookID: book.ID, quantity: qty }) }); dialog.close(); MessageToast.show(action === "buyBook" ? "Purchase recorded" : "Rental recorded"); this.loadBooks(); }
        catch (err) { MessageBox.error(err.message); }
      } }), endButton: new Button({ text: "Cancel", press: () => dialog.close() }), afterClose: () => dialog.destroy() });
      dialog.open();
    }
  });
});
