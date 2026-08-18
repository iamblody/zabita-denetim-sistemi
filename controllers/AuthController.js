const db = require("../config/database");

exports.login = (req, res) => {

    const { username, password } = req.body;

    db.query(
        "SELECT * FROM admins WHERE username=? AND password=?",
        [username, password],
        (err, result) => {

            if (err) return res.send(err);

            if (result.length == 0)
                return res.redirect("/admin/login");

            req.session.admin = result[0];

            res.redirect("/admin/dashboard");

        }
    );

};

exports.logout = (req, res) => {

    req.session.destroy(() => {

        res.redirect("/admin/login");

    });

};
