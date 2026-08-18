require("dotenv").config();

const express = require("express");
const path = require("path");
const session = require("express-session");
const expressLayouts = require("express-ejs-layouts");

const webRoutes = require("./routes/web");
const authRoutes = require("./routes/auth");
const businessRoutes = require("./routes/business");
const inspectionRoutes = require("./routes/inspection");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use(session({
    secret: process.env.SESSION_SECRET || "zabita-dev-secret",
    resave: false,
    saveUninitialized: false
}));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(expressLayouts);
app.set("layout", "layouts/admin");

app.use("/", webRoutes);
app.use("/admin", authRoutes);
app.use("/admin/business", businessRoutes);
app.use("/admin/inspection", inspectionRoutes);

app.use((req, res) => {
    res.status(404).render("errors/404");
});

app.listen(PORT, () => {
    console.log(`Server ${PORT} portunda çalışıyor. http://localhost:${PORT}`);
});
