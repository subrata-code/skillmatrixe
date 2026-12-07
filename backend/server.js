const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const connectDB = require("./config/db");

// ==========================================
// DEFAULT ADMIN
// ==========================================

const createDefaultAdmin =
    require("./utils/createDefaultAdmin");

// ==========================================
// ROUTES
// ==========================================

const authRoutes =
    require("./routes/authRoutes");

const employeeRoutes =
    require("./routes/employeeRoutes");

const adminRoutes =
    require("./routes/adminRoutes");

const adminProjectRoutes =
    require("./routes/adminProjectRoutes");

const adminEmployeeRoutes =
    require("./routes/adminEmployeeRoutes");

const adminAssignmentRoutes =
    require("./routes/adminAssignmentRoutes");

// ==========================================
// AUTH MIDDLEWARE
// ==========================================

const {
    protect,
    adminOnly,
    employeeOnly
} = require("./middleware/authMiddleware");

// ==========================================
// APP
// ==========================================

const app = express();

app.set("trust proxy", 1);

// ==========================================
// GLOBAL MIDDLEWARE
// ==========================================

// CORS

const envOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "https://skill-matrix-mern.vercel.app",
  "https://skillmatrix-pcsi.com",
  "https://pcsgpl.skillmatix.com",
  ...envOrigins,
];

const corsOptions = {
  origin: (origin, callback) => {
    const isVercelPreview =
      /^https:\/\/skill-matrix-mern-[a-z0-9]+-skill-matrix\.vercel\.app$/.test(
        origin || ""
      );

    if (!origin || allowedOrigins.includes(origin) || isVercelPreview) {
      return callback(null, true);
    }

    console.error("CORS blocked origin:", origin);
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));



// Handle OPTIONS / preflight requests


// ==========================================
// JSON BODY PARSER
// ==========================================

app.use(
    express.json()
);

// ==========================================
// URL ENCODED BODY PARSER
// ==========================================

app.use(
    express.urlencoded({
        extended: true
    })
);

// ==========================================
// REQUEST LOGGER
// ==========================================

app.use((req, res, next) => {

    console.log("");
    console.log("=================================");
    console.log("REQUEST RECEIVED");
    console.log("METHOD:", req.method);
    console.log("URL:", req.originalUrl);
    console.log("ORIGIN:", req.headers.origin);
    console.log("=================================");

    next();
});

// ==========================================
// HOME / HEALTH CHECK
// ==========================================

app.get("/", (req, res) => {

    res.status(200).json({
        success: true,
        message: "Skill Matrix Backend is running"
    });

});

// ==========================================
// AUTH ROUTES
// ==========================================

app.use(
    "/api/auth",
    authRoutes
);

// ==========================================
// ADMIN DASHBOARD
// ==========================================

app.use(
    "/api/admin",
    adminRoutes
);

// ==========================================
// ADMIN PROJECTS
// ==========================================

app.use(
    "/api/admin",
    adminProjectRoutes
);

// ==========================================
// ADMIN EMPLOYEES
// ==========================================

app.use(
    "/api/admin/employees",
    adminEmployeeRoutes
);

// ==========================================
// ADMIN ASSIGNED PROJECTS
// ==========================================

app.use(
    "/api/admin/assigned-projects",
    adminAssignmentRoutes
);

// ==========================================
// OPTIONAL OLD ASSIGNMENT URL
// ==========================================

app.use(
    "/api/admin/assignments",
    adminAssignmentRoutes
);

// ==========================================
// EMPLOYEE ROUTES
// ==========================================

app.use(
    "/api/employees",
    employeeRoutes
);

// ==========================================
// JWT ADMIN TEST
// ==========================================

app.get(
    "/api/auth/admin-test",
    protect,
    adminOnly,
    (req, res) => {

        res.status(200).json({
            success: true,
            message: "Admin access granted",
            user: req.user
        });

    }
);

// ==========================================
// JWT EMPLOYEE TEST
// ==========================================

app.get(
    "/api/auth/employee-test",
    protect,
    employeeOnly,
    (req, res) => {

        res.status(200).json({
            success: true,
            message: "Employee access granted",
            user: req.user
        });

    }
);

// ==========================================
// JWT PROTECTED TEST
// ==========================================

app.get(
    "/api/auth/protected-test",
    protect,
    (req, res) => {

        res.status(200).json({
            success: true,
            message: "JWT authentication is working",
            user: req.user
        });

    }
);

// ==========================================
// AUTH TEST
// ==========================================

app.get(
    "/api/auth/test",
    (req, res) => {

        res.status(200).json({
            success: true,
            message: "Auth route is working"
        });

    }
);

// ==========================================
// 404 HANDLER
// ==========================================

app.use(
    (req, res) => {

        res.status(404).json({
            success: false,
            message:
                `Route not found: ${req.method} ${req.originalUrl}`
        });

    }
);

// ==========================================
// SERVER CONFIGURATION
// ==========================================

const PORT =
    process.env.PORT || 5000;

// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {

    try {

        // ======================================
        // CONNECT DATABASE
        // ======================================

        await connectDB();

        console.log(
            "================================="
        );

        console.log(
            "✅ MongoDB connected successfully"
        );

        console.log(
            "================================="
        );

        // ======================================
        // CREATE DEFAULT ADMIN
        // ======================================

        await createDefaultAdmin();

        // ======================================
        // START EXPRESS SERVER
        // ======================================

        app.listen(
            PORT,
            "0.0.0.0",
            () => {

                console.log(
                    "================================="
                );

                console.log(
                    `🚀 Server running on port ${PORT}`
                );

                console.log(
                    "================================="
                );

            }
        );

    } catch (error) {

        console.error(
            "❌ Server startup failed:",
            error
        );

        process.exit(1);
    }

};

// ==========================================
// START APPLICATION
// ==========================================

startServer();