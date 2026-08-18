const express = require("express");
const router = express.Router();
const BusinessController = require("../controllers/BusinessController");
const authMiddleware = require("../middlewares/authMiddleware");

router.get("/", authMiddleware, BusinessController.index);
router.get("/create", authMiddleware, BusinessController.createPage);
router.post("/create", authMiddleware, BusinessController.create);
router.get("/:id/edit", authMiddleware, BusinessController.editPage);
router.post("/:id/edit", authMiddleware, BusinessController.update);
router.post("/:id/status", authMiddleware, BusinessController.setActive);
router.get("/:id", authMiddleware, BusinessController.detail);

module.exports = router;
