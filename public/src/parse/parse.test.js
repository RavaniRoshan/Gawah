import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNumber, parsePhone, parseDate, parseYesNo, parseText } from './index.js';

test('parseNumber: digits, Devanagari numerals, currency formatting', () => {
  assert.equal(parseNumber('700'), 700);
  assert.equal(parseNumber('₹750 रुपये'), 750);
  assert.equal(parseNumber('1,250'), 1250);
  assert.equal(parseNumber('७५०'), 750);
  assert.equal(parseNumber('१२०० रुपये रोज'), 1200);
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('नमस्ते'), null);
});

test('parseNumber: Hindi & Hinglish words', () => {
  assert.equal(parseNumber('saat sau'), 700);
  assert.equal(parseNumber('सात सौ'), 700);
  assert.equal(parseNumber('do hazaar'), 2000);
  assert.equal(parseNumber('दो हज़ार'), 2000);
  assert.equal(parseNumber('पांच सौ पचास'), 550);
  assert.equal(parseNumber('aath sau rupaye'), 800);
  assert.equal(parseNumber('ek hazaar do sau pachaas'), 1250);
  assert.equal(parseNumber('dedh hazaar'), 1500);
  assert.equal(parseNumber('डेढ़ हज़ार'), 1500);
  assert.equal(parseNumber('dhai sau'), 250);
  assert.equal(parseNumber('साढ़े सात सौ'), 750);
  assert.equal(parseNumber('saade saat sau'), 750);
  assert.equal(parseNumber('तीन मज़दूर'), 3);
  assert.equal(parseNumber('paanch log'), 5);
  assert.equal(parseNumber('chaubis'), 24);
});

test('parsePhone: 10-digit Indian phone numbers in digits & spoken words', () => {
  assert.equal(parsePhone('9876543210'), '9876543210');
  assert.equal(parsePhone('+91 98765-43210'), '9876543210');
  assert.equal(parsePhone('09876543210'), '9876543210');
  assert.equal(parsePhone('९८७६५ ४३२१०'), '9876543210');
  assert.equal(parsePhone('नौ आठ सात छह पांच चार तीन दो एक शून्य'), '9876543210');
  assert.equal(parsePhone('nau aath saat chhah paanch chaar teen do ek zero'), '9876543210');
  assert.equal(parsePhone('98 double 7 654321'), '9877654321');
  assert.equal(parsePhone('12345'), null);
  assert.equal(parsePhone('9876543210123'), null);
  assert.equal(parsePhone('कोई नंबर नहीं'), null);
});

test('parseDate: aaj, kal, parso, weekdays (Hindi & Roman), numeric dates', () => {
  // Fixed reference date: Friday, 2026-11-27
  const ref = new Date(2026, 10, 27, 10, 0, 0);

  assert.equal(parseDate('aaj', ref), '2026-11-27');
  assert.equal(parseDate('आज', ref), '2026-11-27');
  assert.equal(parseDate('kal', ref), '2026-11-28');
  assert.equal(parseDate('कल', ref), '2026-11-28');
  assert.equal(parseDate('बीता कल', ref), '2026-11-26');
  assert.equal(parseDate('parso', ref), '2026-11-29');
  assert.equal(parseDate('परसों', ref), '2026-11-29');

  // Weekdays from Friday 2026-11-27
  assert.equal(parseDate('shukrawar', ref), '2026-11-27');
  assert.equal(parseDate('शुक्रवार', ref), '2026-11-27');
  assert.equal(parseDate('shaniwar', ref), '2026-11-28');
  assert.equal(parseDate('रविवार', ref), '2026-11-29');
  assert.equal(parseDate('somwar', ref), '2026-11-30');
  assert.equal(parseDate('सोमवार', ref), '2026-11-30');
  assert.equal(parseDate('मंगलवार', ref), '2026-12-01');
  assert.equal(parseDate('budhwar', ref), '2026-12-02');
  assert.equal(parseDate('गुरुवार', ref), '2026-12-03');

  // Explicit dates & English relative phrases
  assert.equal(parseDate('today', ref), '2026-11-27');
  assert.equal(parseDate('tomorrow', ref), '2026-11-28');
  assert.equal(parseDate('day after tomorrow', ref), '2026-11-29');
  assert.equal(parseDate('monday', ref), '2026-11-30');
  assert.equal(parseDate('2026-11-15', ref), '2026-11-15');
  assert.equal(parseDate('15/11/2026', ref), '2026-11-15');
  assert.equal(parseDate('15 मार्च 2026', ref), '2026-03-15');
  assert.equal(parseDate('invalid date', ref), null);
});

test('parseNumber: English spoken amounts', () => {
  assert.equal(parseNumber('seven hundred'), 700);
  assert.equal(parseNumber('two thousand five hundred'), 2500);
  assert.equal(parseNumber('three workers'), 3);
});

test('parseYesNo: Hindi, Hinglish, and English confirmations', () => {
  assert.equal(parseYesNo('haan'), 'yes');
  assert.equal(parseYesNo('हाँ'), 'yes');
  assert.equal(parseYesNo('हां सही है'), 'yes');
  assert.equal(parseYesNo('सही'), 'yes');
  assert.equal(parseYesNo('theek hai'), 'yes');
  assert.equal(parseYesNo('yes'), 'yes');

  assert.equal(parseYesNo('nahi'), 'no');
  assert.equal(parseYesNo('नहीं'), 'no');
  assert.equal(parseYesNo('गलत'), 'no');
  assert.equal(parseYesNo('galat hai'), 'no');
  assert.equal(parseYesNo('नहीं सही नहीं है'), 'no');
  assert.equal(parseYesNo('no'), 'no');

  assert.equal(parseYesNo('शायद'), null);
  assert.equal(parseYesNo(''), null);
});

test('parseText: trimmed transcripts for contractor names and work sites', () => {
  assert.equal(parseText('  रमेश ठेकेदार।  '), 'रमेश ठेकेदार');
  assert.equal(parseText('  नोएडा   सेक्टर 62  '), 'नोएडा सेक्टर 62');
  assert.equal(parseText('   '), null);
});
