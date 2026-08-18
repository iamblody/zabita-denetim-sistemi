const db = require("../config/database");

exports.getStats = callback => {
    db.query(`
        SELECT
            (SELECT COUNT(*) FROM businesses WHERE is_active = 1) AS business_count,
            (SELECT COUNT(*) FROM inspections) AS inspection_count
    `, callback);
};
