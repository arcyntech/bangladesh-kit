'use strict';
// One install for everything: Taka, phone numbers and geography.
const taka = require('bd-taka');
const phone = require('bd-phone');
const geo = require('bangladesh-geo');

module.exports = { ...taka, ...phone, ...geo, taka, phone, geo };
