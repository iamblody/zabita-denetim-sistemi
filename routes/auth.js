const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const AuthController = require("../controllers/AuthController");
const Business = require("../models/Business");
const Inspection = require("../models/Inspection");
const Admin = require("../models/Admin");

router.get("/login", (req, res) => {
    Admin.getStats((error, statsRows) => {
        if (error) return res.status(500).send("Giriş verileri alınamadı.");
        res.render("auth/login", {
            layout: false,
            stats: statsRows[0]
        });
    });
});

router.post("/login", AuthController.login);

router.get("/dashboard", authMiddleware, (req, res) => {
    Business.getStats((businessError, businessStats) => {
        if (businessError) return res.status(500).send("Dashboard verileri alınamadı.");
        Inspection.getStats((inspectionError, inspectionStats) => {
            if (inspectionError) return res.status(500).send("Dashboard denetim verileri alınamadı.");
            Inspection.getLatest(6, (latestError, latestInspections) => {
                if (latestError) return res.status(500).send("Son denetimler alınamadı.");
                res.render("admin/dashboard", {
                    currentPage: "dashboard",
                    stats: { ...businessStats[0], ...inspectionStats[0] },
                    latestInspections
                });
            });
        });
    });
});

router.get("/logout", AuthController.logout);

module.exports = router;
