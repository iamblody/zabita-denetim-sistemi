const input = document.getElementById("searchInput");
const searchResult = document.getElementById("searchResult");
const districtFilter = document.getElementById("districtFilter");
const typeFilter = document.getElementById("typeFilter");
const filterResults = document.getElementById("filterResults");

async function searchBusinesses() {
    const keyword = input.value.trim();
    if (keyword.length < 2 && !districtFilter.value && !typeFilter.value) {
        searchResult.innerHTML = "";
        searchResult.style.display = "none";
        filterResults.innerHTML = "";
        return;
    }

    const params = new URLSearchParams({
        keyword,
        district_id: districtFilter.value,
        business_type_id: typeFilter.value
    });

    const response = await fetch(`/search?${params.toString()}`);
    const data = await response.json();
    renderResults(data);
}

function renderResults(data) {
    const items = data.map(item => `
        <a href="/business/${item.id}" class="search-item">
            <strong>${escapeHtml(item.business_name)}</strong>
            <small>${escapeHtml(item.district_name || "")} ${item.type_name ? "· " + escapeHtml(item.type_name) : ""}</small>
        </a>
    `).join("");

    searchResult.innerHTML = items;
    searchResult.style.display = items ? "block" : "none";

    filterResults.innerHTML = data.length ? `
        <div class="row g-3">${data.map(item => `
            <div class="col-md-6">
                <a href="/business/${item.id}" class="result-card">
                    <strong>${escapeHtml(item.business_name)}</strong>
                    <span>${escapeHtml(item.district_name || "")} · ${escapeHtml(item.type_name || "")}</span>
                </a>
            </div>
        `).join("")}</div>
    ` : (districtFilter.value || typeFilter.value || input.value.trim() ? `<div class="text-secondary">Sonuç bulunamadı.</div>` : "");
}

function escapeHtml(value) {
    return String(value).replace(/[&<>'"]/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;"
    }[char]));
}

if (input) {
    input.addEventListener("input", searchBusinesses);
    document.getElementById("searchButton").addEventListener("click", searchBusinesses);
}
if (districtFilter) districtFilter.addEventListener("change", searchBusinesses);
if (typeFilter) typeFilter.addEventListener("change", searchBusinesses);
