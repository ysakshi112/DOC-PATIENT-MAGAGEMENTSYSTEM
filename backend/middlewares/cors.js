const cors = require("cors");

const corsMiddleware = cors({
  origin: function (origin, callback) {
    return callback(null, true); // allow all origins
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 200, 
});

module.exports = corsMiddleware;