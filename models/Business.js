const db = require("../config/database");

exports.create = (data, callback) => {
    const sql = `
        INSERT INTO businesses
        (district_id, business_type_id, business_name, owner_name, owner_surname, phone, tax_number, address)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    db.query(sql, [
        data.district_id,
        data.business_type_id,
        data.business_name,
        data.owner_name,
        data.owner_surname,
        data.phone,
        data.tax_number,
        data.address
    ], callback);
};

exports.getAll = (callback) => {
    db.query(`
        SELECT b.*, d.district_name, bt.type_name
        FROM businesses b
        LEFT JOIN districts d ON b.district_id = d.id
        LEFT JOIN business_types bt ON b.business_type_id = bt.id
        ORDER BY b.id DESC
    `, callback);
};

exports.getActiveLatest = (limit, callback) => {
    db.query(`
        SELECT
            b.id,
            b.business_name,
            d.district_name,
            bt.type_name,
            i.inspection_date,
            i.ai_score,
            i.ai_status
        FROM businesses b
        LEFT JOIN districts d ON b.district_id = d.id
        LEFT JOIN business_types bt ON b.business_type_id = bt.id
        LEFT JOIN inspections i ON i.id = (
            SELECT i2.id
            FROM inspections i2
            WHERE i2.business_id = b.id
            ORDER BY i2.inspection_date DESC, i2.id DESC
            LIMIT 1
        )
        WHERE b.is_active = 1
        ORDER BY COALESCE(i.inspection_date, b.created_at) DESC
        LIMIT ?
    `, [limit], callback);
};

exports.getStats = (callback) => {
    db.query(`
        SELECT
            (SELECT COUNT(*) FROM businesses WHERE is_active = 1) AS business_count,
            (SELECT COUNT(*) FROM inspections) AS inspection_count,
            (SELECT COUNT(*) FROM inspections WHERE MONTH(inspection_date) = MONTH(CURRENT_DATE()) AND YEAR(inspection_date) = YEAR(CURRENT_DATE())) AS month_inspections
    `, callback);
};

exports.search = (keyword, districtId, typeId, callback) => {
    let sql = `
        SELECT b.id, b.business_name, b.address, d.district_name, bt.type_name
        FROM businesses b
        LEFT JOIN districts d ON b.district_id = d.id
        LEFT JOIN business_types bt ON b.business_type_id = bt.id
        WHERE b.is_active = 1
    `;
    const values = [];

    if (keyword) {
        sql += " AND b.business_name LIKE ?";
        values.push(`%${keyword}%`);
    }

    if (districtId) {
        sql += " AND b.district_id = ?";
        values.push(districtId);
    }

    if (typeId) {
        sql += " AND b.business_type_id = ?";
        values.push(typeId);
    }

    sql += " ORDER BY b.business_name ASC LIMIT 10";
    db.query(sql, values, callback);
};

exports.getById = (id, callback) => {
    db.query(`
        SELECT b.*, d.district_name, bt.type_name
        FROM businesses b
        LEFT JOIN districts d ON b.district_id = d.id
        LEFT JOIN business_types bt ON b.business_type_id = bt.id
        WHERE b.id = ?
    `, [id], callback);
};

exports.update = (id, data, callback) => {
    db.query(`
        UPDATE businesses
        SET district_id = ?, business_type_id = ?, business_name = ?, owner_name = ?,
            owner_surname = ?, phone = ?, tax_number = ?, address = ?
        WHERE id = ?
    `, [
        data.district_id, data.business_type_id, data.business_name, data.owner_name,
        data.owner_surname, data.phone, data.tax_number, data.address, id
    ], callback);
};

exports.setActive = (id, isActive, callback) => {
    db.query("UPDATE businesses SET is_active = ? WHERE id = ?", [isActive, id], callback);
};
