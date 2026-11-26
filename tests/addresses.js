// Loads the 52 rows extracted from the identity documents.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'data', 'identity_doc_addresses.json');
const raw = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');

/**
 * @typedef {{ applicationId: string, documentName: string, state: string,
 *   district: string, townCity: string, pincode: string, remark: string }} AddressRow
 */

/** @type {AddressRow[]} */
const allRows = JSON.parse(raw).map((r) => ({
  applicationId: r['Application ID'],
  documentName: r['Identity Document: Name'],
  state: r['State'],
  district: r['District'],
  townCity: r['Town/City'],
  pincode: r['Pincode'],
  remark: r['Remark'],
}));

/** Rows where an address was found on the document (State filled in). */
const rowsWithAddress = allRows.filter((r) => r.state);

/** Rows with no address on the document - need follow-up. */
const rowsWithoutAddress = allRows.filter((r) => !r.state);

module.exports = { allRows, rowsWithAddress, rowsWithoutAddress };
