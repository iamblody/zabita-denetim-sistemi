const Business = require("../models/Business");
const District = require("../models/District");
const BusinessType = require("../models/BusinessType");
const Inspection = require("../models/Inspection");

exports.index = (req, res) => {
    Business.getStats((statsError, statsRows) => {
        if (statsError) return res.status(500).send("Ana sayfa verileri alınamadı.");
        Business.getActiveLatest(6, (latestError, businesses) => {
            if (latestError) return res.status(500).send("İşletmeler alınamadı.");
            District.getAll((districtError, districts) => {
                if (districtError) return res.status(500).send("İlçeler alınamadı.");
                BusinessType.getAll((typeError, businessTypes) => {
                    if (typeError) return res.status(500).send("İşletme türleri alınamadı.");
                    res.render("home/index", {
                        layout: false,
                        stats: statsRows[0],
                        businesses,
                        districts,
                        businessTypes
                    });
                });
            });
        });
    });
};

exports.search = (req, res) => {
    const keyword = (req.query.keyword || "").trim();
    if (keyword.length < 2 && !req.query.district_id && !req.query.business_type_id) return res.json([]);
    Business.search(keyword, req.query.district_id, req.query.business_type_id, (err, results) => {
        if (err) return res.status(500).json([]);
        res.json(results);
    });
};

exports.detail = (req, res) => {
    Business.getById(req.params.id, (err, businessRows) => {
        if (err || businessRows.length === 0) return res.status(404).render("errors/404");
        const business = businessRows[0];
        Inspection.getLatestByBusiness(business.id, (inspectionError, inspections) => {
            if (inspectionError) return res.status(500).send("Denetim verisi alınamadı.");
            if (inspections.length === 0) {
                return res.render("home/business-detail", { layout: false, business, inspection: null, results: [], photos: [] });
            }
            const inspection = inspections[0];
            Inspection.getResults(inspection.id, (resultError, results) => {
                if (resultError) return res.status(500).send("Denetim sonuçları alınamadı.");
                Inspection.getPhotos(inspection.id, (photoError, photos) => {
                    if (photoError) return res.status(500).send("Fotoğraflar alınamadı.");
                    res.render("home/business-detail", { layout: false, business, inspection, results, photos });
                });
            });
        });
    });
};
