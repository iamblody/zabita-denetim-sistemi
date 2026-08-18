const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const upload = require("../middlewares/upload");
const InspectionController = require("../controllers/InspectionController");

router.get("/", authMiddleware, InspectionController.index);
router.get("/create/:id", authMiddleware, InspectionController.createPage);
router.post("/create", authMiddleware, upload.array("photos", 10), InspectionController.create);
router.get("/:id/edit", authMiddleware, InspectionController.editPage);
router.post("/:id/edit", authMiddleware, upload.array("photos", 10), InspectionController.update);
router.post("/:id/delete", authMiddleware, InspectionController.delete);
router.get("/:id", authMiddleware, InspectionController.detail);

module.exports = router;
