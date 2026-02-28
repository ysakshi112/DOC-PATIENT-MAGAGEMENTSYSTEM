const cors = require("cors");

const allowedOrigins = [
  "http://localhost:5173",          // local dev (Vite)
  "http://localhost:3000",          // local dev (CRA)
  "https://doc-patient-magagementsystem-4nwpssjpp.vercel.app",    // production Vercel URL
];

const corsMiddleware = cors({
  origin: function (origin, callback) {
    // allow requests with no origin (mobile apps, Postman)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    } else {
      return callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 200,
});

module.exports = corsMiddleware;