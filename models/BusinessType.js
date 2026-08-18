const db = require("../config/database");

exports.getAll = (callback) => {

    db.query(

        "SELECT * FROM business_types ORDER BY type_name ASC",

        callback

    );

};
