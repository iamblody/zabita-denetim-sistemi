const db = require("../config/database");

exports.getCategories = callback => {
    db.query(`
        SELECT id, category_name, weight
        FROM inspection_categories
        WHERE is_active = 1
        ORDER BY id ASC
    `, callback);
};

exports.getById = (id, callback) => {
    db.query(`
        SELECT i.*, b.business_name, b.business_type_id, bt.type_name
        FROM inspections i
        INNER JOIN businesses b ON b.id = i.business_id
        LEFT JOIN business_types bt ON bt.id = b.business_type_id
        WHERE i.id = ?
    `, [id], callback);
};

exports.getLatestByBusiness = (businessId, callback) => {
    db.query(`
        SELECT *
        FROM inspections
        WHERE business_id = ?
        ORDER BY inspection_date DESC, id DESC
        LIMIT 1
    `, [businessId], callback);
};

exports.getResults = (inspectionId, callback) => {
    db.query(`
        SELECT r.category_id, r.status, c.category_name, c.weight
        FROM inspection_results r
        INNER JOIN inspection_categories c ON c.id = r.category_id
        WHERE r.inspection_id = ?
        ORDER BY c.id ASC
    `, [inspectionId], callback);
};

exports.getPhotos = (inspectionId, callback) => {
    db.query(`
        SELECT id, photo_path, created_at
        FROM inspection_photos
        WHERE inspection_id = ?
        ORDER BY id ASC
    `, [inspectionId], callback);
};

exports.create = (data, callback) => {
    db.getConnection((connectionError, connection) => {
        if (connectionError) return callback(connectionError);
        connection.beginTransaction(err => {
            if (err) {
                connection.release();
                return callback(err);
            }
            connection.query(`
                INSERT INTO inspections
                (business_id, admin_id, inspector_name, officer_note)
                VALUES (?, ?, ?, ?)
            `, [data.business_id, data.admin_id, data.inspector_name, data.officer_note], (insertError, result) => {
                if (insertError) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(insertError);
                    });
                }
                const inspectionId = result.insertId;
                const resultEntries = data.results || [];
                let index = 0;
                const next = () => {
                    if (index >= resultEntries.length) {
                        return connection.commit(commitError => {
                            connection.release();
                            callback(commitError, inspectionId);
                        });
                    }
                    const item = resultEntries[index++];
                    connection.query(`
                        INSERT INTO inspection_results (inspection_id, category_id, status)
                        VALUES (?, ?, ?)
                    `, [inspectionId, item.category_id, item.status], queryError => {
                        if (queryError) {
                            return connection.rollback(() => {
                                connection.release();
                                callback(queryError);
                            });
                        }
                        next();
                    });
                };
                next();
            });
        });
    });
};

exports.addPhotos = (inspectionId, files, callback) => {
    if (!files || files.length === 0) return callback(null);
    let index = 0;
    const next = () => {
        if (index >= files.length) return callback(null);
        const file = files[index++];
        db.query(
            "INSERT INTO inspection_photos (inspection_id, photo_path) VALUES (?, ?)",
            [inspectionId, `/uploads/inspections/${file.filename}`],
            err => err ? callback(err) : next()
        );
    };
    next();
};

exports.update = (id, data, callback) => {
    db.getConnection((connectionError, connection) => {
        if (connectionError) return callback(connectionError);
        connection.beginTransaction(err => {
            if (err) {
                connection.release();
                return callback(err);
            }
            connection.query(`
                UPDATE inspections
                SET officer_note = ?, ai_score = ?, ai_status = ?, ai_summary = ?
                WHERE id = ?
            `, [data.officer_note, data.ai_score, data.ai_status, data.ai_summary, id], updateError => {
                if (updateError) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(updateError);
                    });
                }
                connection.query("DELETE FROM inspection_results WHERE inspection_id = ?", [id], deleteError => {
                    if (deleteError) {
                        return connection.rollback(() => {
                            connection.release();
                            callback(deleteError);
                        });
                    }
                    const results = data.results || [];
                    let index = 0;
                    const next = () => {
                        if (index >= results.length) {
                            return connection.commit(commitError => {
                                connection.release();
                                callback(commitError);
                            });
                        }
                        const item = results[index++];
                        connection.query(
                            "INSERT INTO inspection_results (inspection_id, category_id, status) VALUES (?, ?, ?)",
                            [id, item.category_id, item.status],
                            queryError => {
                                if (queryError) {
                                    return connection.rollback(() => {
                                        connection.release();
                                        callback(queryError);
                                    });
                                }
                                next();
                            }
                        );
                    };
                    next();
                });
            });
        });
    });
};

exports.updateAi = (id, result, callback) => {
    db.query(`
        UPDATE inspections
        SET ai_score = ?, ai_status = ?, ai_summary = ?
        WHERE id = ?
    `, [result.score, result.status, result.summary, id], callback);
};

exports.delete = (id, callback) => {
    db.query("DELETE FROM inspections WHERE id = ?", [id], callback);
};

exports.getStats = callback => {
    db.query(`
        SELECT
            COUNT(*) AS inspection_count,
            SUM(CASE WHEN DATE(inspection_date)=CURDATE() THEN 1 ELSE 0 END) AS today_count,
            SUM(CASE WHEN YEAR(inspection_date)=YEAR(CURRENT_DATE()) AND MONTH(inspection_date)=MONTH(CURRENT_DATE()) THEN 1 ELSE 0 END) AS month_count
        FROM inspections
    `, callback);
};

exports.getLatest = (limit, callback) => {
    db.query(`
        SELECT i.id, i.inspection_date, i.ai_score, i.ai_status, b.business_name
        FROM inspections i
        INNER JOIN businesses b ON b.id = i.business_id
        ORDER BY i.inspection_date DESC, i.id DESC
        LIMIT ?
    `, [limit], callback);
};
