let client;

const getClient = async () => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY tanımlı değil.");
    }

    if (!client) {
        const { GoogleGenAI } = await import("@google/genai");
        client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }

    return client;
};

const statusFromScore = score => {
    if (score >= 9) return "Mükemmel";
    if (score >= 8) return "Çok İyi";
    if (score >= 7) return "İyi";
    if (score >= 5) return "Geliştirilmeli";
    return "Riskli";
};

exports.evaluate = async ({ businessType, score, criteria, note }) => {
    const ai = await getClient();

    const criteriaText = criteria.map(item => {
        return `- ${item.name}: ${item.status === 1 ? "EVET" : "HAYIR"} | ağırlık: ${item.weight}`;
    }).join("\n");

    const prompt = `
Sen zabıta denetim sistemi içinde çalışan bir değerlendirme asistanısın.

Aşağıdaki verileri birlikte değerlendirerek işletmeye 0-10 arasında bir puan ver.

DEĞERLENDİRMEDE KULLANILACAK VERİLER:
1. İşletme türü
2. Sabit denetim kriterlerinin EVET/HAYIR sonuçları
3. Her kriterin ağırlığı
4. Zabıta görevlisinin serbest gözlem notu
5. Sistem tarafından hesaplanan ağırlıklı başlangıç puanı

PUANLAMA KURALLARI:
- Her kriterin ağırlığını dikkate al. Ağırlığı yüksek kriterler puanı daha fazla etkilesin.
- EVET sonucu olumlu, HAYIR sonucu olumsuz kabul edilir.
- İşletme türünü bağlam olarak kullan. Örneğin lokanta için gıda, hijyen, hazırlama-pişirme, soğuk zincir gibi kriterlerin önemini buna göre yorumla.
- Zabıtanın gözlem notunu MUTLAKA oku ve puanlamaya dahil et.
- Gözlem notunda sabit kriterlerde bulunmayan ciddi bir hijyen, güvenlik, temizlik veya mevzuat problemi belirtiliyorsa bunu puana yansıt.
- Gözlem notunda olumlu bir durum belirtiliyorsa bunu da gerektiği ölçüde puana yansıt.
- Gözlem notu ile EVET/HAYIR sonucu çelişiyorsa çelişkiyi açıkla ve verilen bilgilere göre makul bir puan belirle.
- Not boşsa yalnızca kriterleri ve ağırlıkları değerlendir.
- Hiçbir yeni kriter uydurma.
- Fotoğrafları değerlendirme; fotoğraflar bu analizin dışındadır.
- Puanı 0-10 arasında ve bir ondalık basamakla ver. Başlangıç puanı yalnızca referanstır; kriter ağırlıkları ile zabıta notunu birlikte değerlendirerek nihai puanı oluştur.
- Değerlendirme metni orta uzunlukta, profesyonel ve vatandaşın anlayabileceği sade Türkçe olsun.
- Değerlendirme yaklaşık 2 paragraf olsun; sadece tek cümlelik cevap verme.
- Güçlü yönleri 2-4 madde, geliştirilmesi gerekenleri 1-4 madde halinde belirt.
- Çıktıyı yalnızca JSON olarak döndür.

İŞLETME TÜRÜ:
${businessType || "Belirtilmedi"}

SİSTEM HESAPLI BAŞLANGIÇ PUANI:
${Number(score).toFixed(1)}/10

DENETİM KRİTERLERİ:
${criteriaText}

ZABITA GÖZLEM NOTU:
${note ? note : "Not yazılmadı."}

NİHAİ PUAN KURALI:
Nihai puanı sadece kriter sayısına göre verme. Her kriterin ağırlığını, işletme türünü ve zabıta notundaki olumlu/olumsuz gözlemleri birlikte değerlendir.
`;

    const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-3.6-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "object",
                properties: {
                    score: { type: "number" },
                    summary: { type: "string" },
                    strengths: {
                        type: "array",
                        items: { type: "string" }
                    },
                    improvements: {
                        type: "array",
                        items: { type: "string" }
                    }
                },
                required: ["score", "summary", "strengths", "improvements"]
            }
        }
    });

    let result;

    try {
        result = JSON.parse(response.text.trim());
    } catch (error) {
        throw new Error("Gemini geçerli JSON döndürmedi.");
    }

    const aiScore = Number(result.score);

    if (!Number.isFinite(aiScore)) {
        throw new Error("Gemini geçerli bir puan döndürmedi.");
    }

    result.score = Number(Math.min(10, Math.max(0, aiScore)).toFixed(1));
    result.status = statusFromScore(result.score);
    result.strengths = Array.isArray(result.strengths) ? result.strengths.slice(0, 4) : [];
    result.improvements = Array.isArray(result.improvements) ? result.improvements.slice(0, 4) : [];

    return result;
};
