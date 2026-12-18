'use strict';

const https = require('https');
const crypto = require('crypto');

// Store stock likes temporarily
const stockLikes = new Map();

// Generate a random salt for anonymising IP addresses
const ipSalt = crypto.randomBytes(32);

// Retrieve stock prices
function getStockPrice(stock) {
  return new Promise((resolve, reject) => {

    const url =
      `https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${encodeURIComponent(stock)}/quote`;

    https.get(url, (response) => {
      let data = '';

      response.on('data', (chunk) => {
        data += chunk;
      });

      response.on('end', () => {
        try {
          if (response.statusCode !== 200) {
            return reject(new Error('Stock service unavailable'));
          }

          const result = JSON.parse(data);

          console.log('Stock API response:', result);
          
if (
  !result ||
  typeof result !== 'object' ||
  result.latestPrice === null ||
  result.latestPrice === undefined
) {
  return reject(new Error(`Invalid stock data for ${stock}`));
}

const price = Number(result.latestPrice);

if (!Number.isFinite(price) || price < 0) {
  return reject(new Error(`Invalid stock price for ${stock}`));
}

resolve(price);

        } catch (error) {
          reject(error);
        }
      });

    }).on('error', reject);

  });
}

// Anonymise IP addresses
function hashIP(ip) {
  return crypto
    .createHmac('sha256', ipSalt)
    .update(ip)
    .digest('hex');
}

// Register stock likes
function registerLike(stock, ip) {

  if (!stockLikes.has(stock)) {
    stockLikes.set(stock, new Set());
  }

  stockLikes.get(stock).add(ip);

  return stockLikes.get(stock).size;
}

// Get total likes
function getLikes(stock) {

  if (!stockLikes.has(stock)) {
    return 0;
  }

  return stockLikes.get(stock).size;
}

// API routes
module.exports = function (app) {

  app.get('/api/stock-prices', async function (req, res) {

    try {

      let stocks = req.query.stock;

      if (!stocks) {
        return res.status(400).json({
          error: 'Stock symbol is required'
        });
      }

      if (!Array.isArray(stocks)) {
        stocks = [stocks];
      }

      if (stocks.length < 1 || stocks.length > 2) {
        return res.status(400).json({
          error: 'Provide one or two stocks'
        });
      }

      stocks = stocks.map(stock =>
        String(stock).trim().toUpperCase()
      );

      if (stocks.some(stock => !/^[A-Z]{1,5}$/.test(stock))) {
        return res.status(400).json({
          error: 'Invalid stock symbol'
        });
      }

      const like = req.query.like === 'true';

      const ip = hashIP(req.ip || req.socket.remoteAddress || '');

      const stockData = await Promise.all(
        stocks.map(async (stock) => {

          const price = await getStockPrice(stock);

          if (like) {
            registerLike(stock, ip);
          }

          return {
            stock: stock,
            price: price,
            likes: getLikes(stock)
          };

        })
      );

      // Return one stock
      if (stockData.length === 1) {

        return res.json({
          stockData: stockData[0]
        });

      }

      // Compare two stocks
      const first = stockData[0];
      const second = stockData[1];

      return res.json({
        stockData: [
          {
            stock: first.stock,
            price: first.price,
            rel_likes: first.likes - second.likes
          },
          {
            stock: second.stock,
            price: second.price,
            rel_likes: second.likes - first.likes
          }
        ]
      });

    } catch (error) {

      console.error(error.message);

      res.status(502).json({
        error: 'Unable to retrieve stock information'
      });

    }

  });

};