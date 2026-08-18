const express = require("express");
const HomeController = require("../controllers/HomeController");
const router = express.Router();

router.get("/", HomeController.index);
router.get("/search", HomeController.search);
router.get("/business/:id", HomeController.detail);

module.exports = router;
