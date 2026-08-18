const District = require("../models/District");
const BusinessType = require("../models/BusinessType");
const Business = require("../models/Business");
const Inspection = require("../models/Inspection");

exports.create = (req, res) => {
    Business.create(req.body, err => {
        if (err) return res.status(500).send("İşletme kaydedilemedi.");
        res.redirect("/admin/business");
    });
};

exports.index = (req, res) => {
    Business.getAll((err, result) => {
        if (err) return res.status(500).send("İşletmeler alınamadı.");
        res.render("business/index", { businesses: result, currentPage: "business" });
    });
};

exports.createPage = (req, res) => {
    District.getAll((districtError, districts) => {
        if (districtError) return res.status(500).send("İlçeler alınamadı.");
        BusinessType.getAll((typeError, businessTypes) => {
            if (typeError) return res.status(500).send("İşletme türleri alınamadı.");
            res.render("business/create", { currentPage: "business-create", districts, businessTypes, business: null });
        });
    });
};

exports.detail = (req, res) => {
    const id = req.params.id;
    Business.getById(id, (businessError, rows) => {
        if (businessError || rows.length === 0) return res.redirect("/admin/business");
        const business = rows[0];
        Inspection.getLatestByBusiness(id, (inspectionError, inspections) => {
            if (inspectionError) return res.status(500).send("Denetim bilgisi alınamadı.");
            res.render("business/detail", {
                currentPage: "business",
                business,
                inspection: inspections[0] || null
            });
        });
    });
};

exports.editPage = (req, res) => {
    const id = req.params.id;
    Business.getById(id, (businessError, rows) => {
        if (businessError || rows.length === 0) return res.redirect("/admin/business");
        District.getAll((districtError, districts) => {
            if (districtError) return res.status(500).send("İlçeler alınamadı.");
            BusinessType.getAll((typeError, businessTypes) => {
                if (typeError) return res.status(500).send("İşletme türleri alınamadı.");
                res.render("business/create", {
                    currentPage: "business",
                    districts,
                    businessTypes,
                    business: rows[0]
                });
            });
        });
    });
};

exports.update = (req, res) => {
    Business.update(req.params.id, req.body, err => {
        if (err) return res.status(500).send("İşletme güncellenemedi.");
        res.redirect(`/admin/business/${req.params.id}`);
    });
};

exports.setActive = (req, res) => {
    const isActive = Number(req.body.is_active) === 1 ? 1 : 0;
    Business.setActive(req.params.id, isActive, err => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true, is_active: isActive });
    });
};
