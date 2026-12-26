const CATALOG = {
  faculties: [
    {
      name: "Mühendislik ve Doğa Bilimleri Fakültesi",
      departments: [
        {
          name: "Bilgisayar Mühendisliği",
          years: [1, 2, 3, 4],
          courses: [
            { name: "Fizik 2", code: "FIZ102" },
            { name: "Matematik 2", code: "MAT102" }
          ]
        },
        { name: "Biyomedikal Mühendisliği", years: [1, 2, 3, 4], courses: [] },
        { name: "Biyomühendislik", years: [1, 2, 3, 4], courses: [] },
        { name: "Elektrik-Elektronik Mühendisliği", years: [1, 2, 3, 4], courses: [] },
        { name: "Endüstri Mühendisliği", years: [1, 2, 3, 4], courses: [] },
        { name: "Fizik Mühendisliği", years: [1, 2, 3, 4], courses: [] },
        { name: "İnşaat Mühendisliği", years: [1, 2, 3, 4], courses: [] }
      ]
    },
    { name: "İlahiyat Fakültesi", departments: [] },
    { name: "Diş Hekimliği Fakültesi", departments: [] },
    { name: "Edebiyat Fakültesi", departments: [] },
    { name: "Eğitim Bilimleri Fakültesi", departments: [] },
    { name: "Hukuk Fakültesi", departments: [] },
    { name: "Sağlık Bilimleri Fakültesi", departments: [] },
    { name: "Sanat, Tasarım ve Mimarlık Fakültesi", departments: [] },
    { name: "Siyasal Bilgiler Fakültesi", departments: [] },
    { name: "Tıp Fakültesi", departments: [] },
    { name: "Turizm Fakültesi", departments: [] }
  ],
  evaluationTypes: ["Vize", "Final", "Proje", "Ödev", "Quiz", "Lab"],
  examTypes: ["Vize", "Final", "Bütünleme"],

  // Ders koduna göre otomatik banner resmi
  courseBanners: {
    "FIZ102": "physics-class-illustration.jpg",
    "MAT102": "maths-class-illustration.jpg"
  }
};