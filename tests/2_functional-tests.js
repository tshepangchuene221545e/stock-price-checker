'use strict';

const chai = require('chai');
const chaiHttp = require('chai-http');
const assert = chai.assert;

chai.use(chaiHttp);

const server = require('../server');

suite('Functional Tests', function () {
  this.timeout(10000);

  test('Viewing one stock', function (done) {

    chai.request(server)
      .get('/api/stock-prices')
      .query({ stock: 'GOOG' })
      .end(function (err, res) {

        assert.isNull(err);
        assert.equal(res.status, 200);
        assert.equal(res.body.stockData.stock, 'GOOG');
        assert.isNumber(res.body.stockData.price);
        assert.isNumber(res.body.stockData.likes);

        done();
      });
  });

  test('Viewing one stock and liking it', function (done) {

    chai.request(server)
      .get('/api/stock-prices')
      .query({
        stock: 'AAPL',
        like: true
      })
      .end(function (err, res) {

        assert.isNull(err);
        assert.equal(res.status, 200);
        assert.equal(res.body.stockData.stock, 'AAPL');
        assert.isNumber(res.body.stockData.price);
        assert.isAtLeast(res.body.stockData.likes, 1);

        done();
      });
  });

  test('Viewing the same stock and liking it again', function (done) {

    chai.request(server)
      .get('/api/stock-prices')
      .query({
        stock: 'AAPL',
        like: true
      })
      .end(function (err, res) {

        assert.isNull(err);
        assert.equal(res.status, 200);
        assert.equal(res.body.stockData.stock, 'AAPL');
        assert.equal(res.body.stockData.likes, 1);

        done();
      });
  });

  test('Viewing two stocks', function (done) {

    chai.request(server)
      .get('/api/stock-prices')
      .query('stock=GOOG&stock=MSFT')
      .end(function (err, res) {

        assert.isNull(err);
        assert.equal(res.status, 200);
        assert.isArray(res.body.stockData);
        assert.lengthOf(res.body.stockData, 2);

        assert.isNumber(res.body.stockData[0].price);
        assert.isNumber(res.body.stockData[1].price);

        assert.isNumber(res.body.stockData[0].rel_likes);
        assert.isNumber(res.body.stockData[1].rel_likes);

        done();
      });
  });

  test('Viewing two stocks and liking them', function (done) {

    chai.request(server)
      .get('/api/stock-prices')
      .query('stock=GOOG&stock=MSFT&like=true')
      .end(function (err, res) {

        assert.isNull(err);
        assert.equal(res.status, 200);
        assert.isArray(res.body.stockData);
        assert.lengthOf(res.body.stockData, 2);

        assert.isNumber(res.body.stockData[0].rel_likes);
        assert.isNumber(res.body.stockData[1].rel_likes);

        assert.equal(
          res.body.stockData[0].rel_likes,
          -res.body.stockData[1].rel_likes
        );

        done();
      });
  });

});