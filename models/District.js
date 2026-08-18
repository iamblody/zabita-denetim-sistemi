const db = require("../config/database");

exports.getAll = (callback) => {

    db.query(

        "SELECT * FROM districts ORDER BY district_name ASC",

        callback

    );

};
