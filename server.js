const cds = require('@sap/cds');
const express = require('express');
const path = require('path');

// Serve the SAPUI5 application (XML views + controllers) at the root URL.
cds.on('bootstrap', app => {
  app.use(express.static(path.join(__dirname, 'app', 'bookshop', 'webapp'), { index: 'index.html' }));
});

module.exports = cds.server;
