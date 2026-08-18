const Business = require("../models/Business");
const Inspection = require("../models/Inspection");
const { calculateBaseScore } = require("../services/scoreService");
const geminiService = require("../services/geminiService");
const fs = require("fs");
const path = require("path");

exports.index = (req, res) => {
    Inspection.getLatest(50, (err, inspections) => {
        if (err) return res.status(500).send("Denetimler alınamadı.");
        res.render("inspection/index", { inspections, currentPage: "inspection" });
    });
};

exports.createPage = (req, res) => {
    const businessId = req.params.id;
    Business.getById(businessId, (businessError, businessRows) => {
        if (businessError || businessRows.length === 0) return res.redirect("/admin/business");
        Inspection.getCategories((categoryError, categories) => {
            if (categoryError) return res.status(500).send("Denetim kriterleri alınamadı.");
            res.render("inspection/create", {
                business: businessRows[0],
                categories,
                results: [],
                currentPage: "inspection",
                inspection: null
            });
        });
    });
};

const runAi = async (business, categories, criteria, officerNote, baseScore) => {
    const criteriaForAi = categories.map(category => ({
        name: category.category_name,
        weight: Number(category.weight),
        status: Number(criteria[category.id]) === 1 ? 1 : 0
    }));
    return geminiService.evaluate({
        businessType: business.type_name || "Belirtilmedi",
        score: baseScore,
        criteria: criteriaForAi,
        note: officerNote || ""
    });
};

const mergeAiText = aiResult => {
    const strengths = (aiResult.strengths || []).map(item => `• ${item}`).join("\n");
    const improvements = (aiResult.improvements || []).map(item => `• ${item}`).join("\n");
    aiResult.summary = [
        aiResult.summary,
        strengths ? `\n\nGüçlü Yönler\n${strengths}` : "",
        improvements ? `\n\nGeliştirilmesi Gerekenler\n${improvements}` : ""
    ].join("").trim();
    return aiResult;
};

exports.create = (req, res) => {
    const criteria = req.body.criteria || {};
    Inspection.getCategories((categoryError, categories) => {
        if (categoryError) return res.status(500).send("Denetim kriterleri alınamadı.");
        const results = categories.map(category => ({
            category_id: category.id,
            status: Number(criteria[category.id]) === 1 ? 1 : 0
        }));
        const baseScore = calculateBaseScore(categories, results);
        const admin = req.session.admin;
        const data = {
            business_id: req.body.business_id,
            admin_id: admin ? admin.id : null,
            inspector_name: admin ? admin.fullname : "Zabıta",
            officer_note: req.body.officer_note || "",
            results
        };
        Inspection.create(data, (createError, inspectionId) => {
            if (createError) return res.status(500).send("Denetim kaydedilemedi.");
            const finish = async () => {
                try {
                    const business = await new Promise((resolve, reject) => {
                        Business.getById(data.business_id, (err, rows) => {
                            if (err) return reject(err);
                            resolve(rows[0]);
                        });
                    });
                    if (!business) throw new Error("İşletme bulunamadı.");
                    const aiResult = mergeAiText(await runAi(business, categories, criteria, data.officer_note, baseScore));
                    await new Promise((resolve, reject) => {
                        Inspection.updateAi(inspectionId, aiResult, error => error ? reject(error) : resolve());
                    });
                    res.redirect(`/admin/business/${data.business_id}`);
                } catch (error) {
                    res.status(500).send("Denetim kaydedildi ancak Gemini değerlendirmesi oluşturulamadı: " + error.message);
                }
            };
            if (req.files && req.files.length) {
                Inspection.addPhotos(inspectionId, req.files, photoError => {
                    if (photoError) return res.status(500).send("Fotoğraflar kaydedilemedi.");
                    finish();
                });
            } else {
                finish();
            }
        });
    });
};

exports.detail = (req, res) => {
    const id = req.params.id;
    Inspection.getById(id, (err, inspections) => {
        if (err || inspections.length === 0) return res.redirect("/admin/inspection");
        Inspection.getResults(id, (resultError, results) => {
            if (resultError) return res.status(500).send("Denetim sonuçları alınamadı.");
            Inspection.getPhotos(id, (photoError, photos) => {
                if (photoError) return res.status(500).send("Fotoğraflar alınamadı.");
                res.render("inspection/detail", { inspection: inspections[0], results, photos, currentPage: "inspection" });
            });
        });
    });
};

exports.editPage = (req, res) => {
    const id = req.params.id;
    Inspection.getById(id, (error, rows) => {
        if (error || rows.length === 0) return res.redirect("/admin/inspection");
        Inspection.getCategories((categoryError, categories) => {
            if (categoryError) return res.status(500).send("Denetim kriterleri alınamadı.");
            Inspection.getResults(id, (resultError, results) => {
                if (resultError) return res.status(500).send("Denetim sonuçları alınamadı.");
                res.render("inspection/create", {
                    inspection: rows[0],
                    business: rows[0],
                    categories,
                    results,
                    currentPage: "inspection"
                });
            });
        });
    });
};

exports.update = (req, res) => {
    const id = req.params.id;
    const criteria = req.body.criteria || {};
    Inspection.getCategories((categoryError, categories) => {
        if (categoryError) return res.status(500).send("Denetim kriterleri alınamadı.");
        const results = categories.map(category => ({
            category_id: category.id,
            status: Number(criteria[category.id]) === 1 ? 1 : 0
        }));
        const baseScore = calculateBaseScore(categories, results);
        const finish = async inspection => {
            try {
                const aiResult = mergeAiText(await runAi(inspection, categories, criteria, req.body.officer_note || "", baseScore));
                await new Promise((resolve, reject) => {
                    Inspection.update(id, {
                        officer_note: req.body.officer_note || "",
                        ai_score: aiResult.score,
                        ai_status: aiResult.status,
                        ai_summary: aiResult.summary,
                        results
                    }, error => error ? reject(error) : resolve());
                });
                res.redirect(`/admin/inspection/${id}`);
            } catch (error) {
                res.status(500).send("Denetim güncellenemedi: " + error.message);
            }
        };
        Inspection.getById(id, (error, rows) => {
            if (error || rows.length === 0) return res.redirect("/admin/inspection");
            finish(rows[0]);
        });
    });
};

exports.delete = (req, res) => {
    const id = req.params.id;
    Inspection.getPhotos(id, (photoError, photos) => {
        if (photoError) return res.status(500).json({ success: false });
        Inspection.delete(id, deleteError => {
            if (deleteError) return res.status(500).json({ success: false });
            photos.forEach(photo => {
                const relativePath = photo.photo_path.replace(/^\//, "");
                const filePath = path.join(__dirname, "..", "public", relativePath);
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            });
            res.redirect("/admin/inspection");
        });
    });
};
