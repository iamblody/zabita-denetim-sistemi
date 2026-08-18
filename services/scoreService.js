exports.calculateBaseScore = (categories, results) => {
    const resultMap = new Map(results.map(item => [Number(item.category_id), Number(item.status)]));
    let totalWeight = 0;
    let passedWeight = 0;

    categories.forEach(category => {
        const weight = Number(category.weight) || 0;
        totalWeight += weight;
        if (resultMap.get(Number(category.id)) === 1) passedWeight += weight;
    });

    if (!totalWeight) return 0;
    return Number(((passedWeight / totalWeight) * 10).toFixed(1));
};

exports.statusFromScore = score => {
    if (score >= 9) return "Mükemmel";
    if (score >= 8) return "Çok İyi";
    if (score >= 7) return "İyi";
    if (score >= 5) return "Geliştirilmeli";
    return "Riskli";
};
