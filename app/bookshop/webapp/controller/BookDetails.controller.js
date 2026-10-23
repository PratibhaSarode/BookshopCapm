sap.ui.define(["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel", "sap/m/MessageBox"], function (Controller, JSONModel, MessageBox) {
  "use strict";
  return Controller.extend("capm.bookshop.controller.BookDetails", {
    onInit: function () { this.getOwnerComponent().getRouter().getRoute("details").attachPatternMatched(this._onMatched, this); },
    _onMatched: async function (event) {
      const id = event.getParameter("arguments").bookId;
      try {
        const response = await fetch(`/book/Books(${id})?$select=ID,title,isbn,description,publishedOn,price,stock&$expand=author($select=name,biography),genre($select=name),language($select=name)`);
        const data = await response.json(); if (!response.ok) throw new Error(data?.error?.message || "Book not found");
        this.getView().setModel(new JSONModel(data), "book");
      } catch (e) { MessageBox.error("Could not load book details: " + e.message); }
    },
    onBack: function () { this.getOwnerComponent().getRouter().navTo("books"); }
  });
});
