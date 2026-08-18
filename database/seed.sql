INSERT INTO admins(fullname, username, password, role)
SELECT 'Sistem Yöneticisi','admin','admin123','superadmin'
WHERE NOT EXISTS (SELECT 1 FROM admins WHERE username='admin');

INSERT INTO districts(district_name)
SELECT * FROM (SELECT 'Şahinbey' AS n UNION ALL SELECT 'Şehitkamil' UNION ALL SELECT 'Nizip' UNION ALL SELECT 'İslahiye' UNION ALL SELECT 'Nurdağı' UNION ALL SELECT 'Oğuzeli' UNION ALL SELECT 'Karkamış' UNION ALL SELECT 'Araban' UNION ALL SELECT 'Yavuzeli') x
WHERE NOT EXISTS (SELECT 1 FROM districts d WHERE d.district_name=x.n);

INSERT INTO business_types(type_name)
SELECT * FROM (SELECT 'Restoran' AS n UNION ALL SELECT 'Cafe' UNION ALL SELECT 'Market' UNION ALL SELECT 'Kasap' UNION ALL SELECT 'Fırın' UNION ALL SELECT 'Pastane' UNION ALL SELECT 'Otel' UNION ALL SELECT 'Kuaför' UNION ALL SELECT 'Berber' UNION ALL SELECT 'Eczane' UNION ALL SELECT 'Büfe' UNION ALL SELECT 'Manav' UNION ALL SELECT 'Kuruyemiş' UNION ALL SELECT 'Tatlıcı' UNION ALL SELECT 'Kebap Salonu' UNION ALL SELECT 'Lokanta' UNION ALL SELECT 'Fast Food' UNION ALL SELECT 'Kantin' UNION ALL SELECT 'Çay Ocağı' UNION ALL SELECT 'Diğer') x
WHERE NOT EXISTS (SELECT 1 FROM business_types b WHERE b.type_name=x.n);
