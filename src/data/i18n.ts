export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  speechLang: string;
  dir?: "ltr" | "rtl";
}

export const LANGUAGES: LanguageOption[] = [
  { code: "en", name: "English", nativeName: "English", speechLang: "en-US" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", speechLang: "hi-IN" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", speechLang: "kn-IN" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", speechLang: "ta-IN" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", speechLang: "te-IN" },
  { code: "mr", name: "Marathi", nativeName: "मराठी", speechLang: "mr-IN" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা", speechLang: "bn-IN" },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", speechLang: "pa-IN" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", speechLang: "gu-IN" },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം", speechLang: "ml-IN" },
  { code: "es", name: "Spanish", nativeName: "Español", speechLang: "es-ES" },
  { code: "fr", name: "French", nativeName: "Français", speechLang: "fr-FR" },
  { code: "pt", name: "Portuguese", nativeName: "Português", speechLang: "pt-BR" },
  { code: "ar", name: "Arabic", nativeName: "العربية", speechLang: "ar-SA", dir: "rtl" },
  { code: "zh", name: "Chinese", nativeName: "中文", speechLang: "zh-CN" },
  { code: "sw", name: "Swahili", nativeName: "Kiswahili", speechLang: "sw-KE" },
];

export interface TranslationStrings {
  navDashboard: string;
  navScanner: string;
  navMarket: string;
  navHistory: string;
  navAssistant: string;
  securityAccount: string;
  verifiedAccount: string;
  heroTitle: string;
  heroSubtitle: string;
  scanLeafNow: string;
  openAssistant: string;
  selectLanguage: string;
  selectDistrict: string;
  useMyGps: string;
  humidity: string;
  soilMoisture: string;
  windDirection: string;
  windFlow: string;
  temperature: string;
  soilTemp: string;
  liveFieldTelemetry: string;
  cameraCapture: string;
  videoCapture: string;
  galleryUpload: string;
  sampleLeafTest: string;
  analyzeNow: string;
  analyzingCrop: string;
  detectedCrop: string;
  healthyFoliage: string;
  affectedArea: string;
  aiConfidence: string;
  treatmentPlan: string;
  recommendedFertilizer: string;
  climateAdvisory: string;
  marketPricesTitle: string;
  refreshPrices: string;
  searchCrop: string;
  districtPrice: string;
  globalBenchmark: string;
  change24h: string;
  historyTitle: string;
  noHistory: string;
  assistantTitle: string;
  assistantPlaceholder: string;
  speakNow: string;
  stopSpeaking: string;
  send: string;
  verifyOtpTitle: string;
  mobileOption: string;
  gmailOption: string;
  sendOtp: string;
  verifyAndSave: string;
}

const EN: TranslationStrings = {
  navDashboard: "Dashboard",
  navScanner: "Leaf & Video Scan",
  navMarket: "Market Prices",
  navHistory: "History",
  navAssistant: "Farmer Assistant",
  securityAccount: "Sign In / OTP",
  verifiedAccount: "Verified Farmer",
  heroTitle: "Precision Crop Health & District Agronomy Intelligence",
  heroSubtitle: "Capture leaf photos or field video, measure live soil moisture and wind flow, inspect global crop prices, and talk with SmartAi in your own language.",
  scanLeafNow: "Scan Crop Leaf",
  openAssistant: "Talk to SmartAi",
  selectLanguage: "Language",
  selectDistrict: "District",
  useMyGps: "Use GPS",
  humidity: "Air Humidity",
  soilMoisture: "Soil Moisture",
  windDirection: "Wind Direction",
  windFlow: "Wind Flow",
  temperature: "Air Temp",
  soilTemp: "Soil Temp",
  liveFieldTelemetry: "Live Microclimate & Soil Telemetry",
  cameraCapture: "Live Camera",
  videoCapture: "Video Capture",
  galleryUpload: "Gallery Upload",
  sampleLeafTest: "Test Sample Leaf",
  analyzeNow: "Analyze with SmartAi",
  analyzingCrop: "Analyzing crop leaf & patterns...",
  detectedCrop: "Identified Crop",
  healthyFoliage: "Healthy Foliage",
  affectedArea: "Affected Area",
  aiConfidence: "AI Confidence",
  treatmentPlan: "Recommended Treatment Steps",
  recommendedFertilizer: "Recommended Fertilizer & Dosage",
  climateAdvisory: "Weather & Spraying Advisory",
  marketPricesTitle: "Live District & Global Crop Market Prices",
  refreshPrices: "Refresh Live Prices",
  searchCrop: "Filter crop name (e.g. Tomato, Wheat, Rice)...",
  districtPrice: "District Mandi",
  globalBenchmark: "Global Export",
  change24h: "24h Shift",
  historyTitle: "Saved Diagnostic History",
  noHistory: "No saved crop scans yet. Capture a leaf photo or video to store your first diagnosis.",
  assistantTitle: "SmartAi Voice & Chat Farmer Assistant",
  assistantPlaceholder: "Ask about leaf spots, fertilizer timing, irrigation, or crop prices...",
  speakNow: "Voice Input",
  stopSpeaking: "Stop Recording",
  send: "Send",
  verifyOtpTitle: "Farmer Security & OTP Verification",
  mobileOption: "Mobile Number OTP",
  gmailOption: "Gmail OTP",
  sendOtp: "Send 6-Digit OTP",
  verifyAndSave: "Verify OTP & Save Profile",
};

const TRANSLATIONS: Record<string, Partial<TranslationStrings>> = {
  en: EN,
  hi: {
    navDashboard: "डैशबोर्ड",
    navScanner: "पत्ती और वीडियो स्कैन",
    navMarket: "बाज़ार भाव",
    navHistory: "इतिहास",
    navAssistant: "किसान सहायक",
    securityAccount: "लॉगिन / OTP",
    verifiedAccount: "सत्यापित किसान",
    heroTitle: "सटीक फसल स्वास्थ्य और जिला कृषि बुद्धिमत्ता",
    heroSubtitle: "पत्ती की फोटो या वीडियो कैप्चर करें, मिट्टी की नमी और हवा की दिशा देखें, विश्व व मंडी भाव जानें और अपनी भाषा में SmartAi से बात करें।",
    scanLeafNow: "पत्ती स्कैन करें",
    openAssistant: "SmartAi से बात करें",
    selectLanguage: "भाषा",
    selectDistrict: "जिला",
    useMyGps: "GPS उपयोग करें",
    humidity: "हवा की नमी",
    soilMoisture: "मिट्टी की नमी",
    windDirection: "हवा की दिशा",
    windFlow: "हवा का वेग",
    temperature: "तापमान",
    soilTemp: "मिट्टी का तापमान",
    liveFieldTelemetry: "लाइव मौसम और मिट्टी की नमी",
    cameraCapture: "लाइव कैमरा",
    videoCapture: "वीडियो रिकॉर्डिंग",
    galleryUpload: "गैलरी से चुनें",
    sampleLeafTest: "सैंपल पत्ती जाँचें",
    analyzeNow: "SmartAi से विश्लेषण करें",
    analyzingCrop: "फसल और पत्ती का विश्लेषण जारी...",
    detectedCrop: "पहचानी गई फसल",
    healthyFoliage: "स्वस्थ भाग",
    affectedArea: "प्रभावित भाग",
    aiConfidence: "AI सटीकता",
    treatmentPlan: "उपचार के सुझाव",
    recommendedFertilizer: "अनुशंसित उर्वरक और मात्रा",
    climateAdvisory: "मौसम और छिड़काव सलाह",
    marketPricesTitle: "जिला मंडी और वैश्विक फसल भाव",
    refreshPrices: "लाइव भाव ताज़ा करें",
    searchCrop: "फसल खोजें (जैसे टमाटर, गेहूं, धान)...",
    districtPrice: "जिला मंडी भाव",
    globalBenchmark: "वैश्विक भाव",
    change24h: "24 घंटे बदलाव",
    historyTitle: "सहेजा गया जाँच इतिहास",
    noHistory: "अभी कोई जाँच सहेजी नहीं गई है।",
    assistantTitle: "SmartAi किसान वॉइस और चैट सहायक",
    assistantPlaceholder: "फसल रोग, खाद, सिंचाई या मंडी भाव के बारे में पूछें...",
    speakNow: "बोलकर पूछें",
    stopSpeaking: "रिकॉर्डिंग रोकें",
    send: "भेजें",
    verifyOtpTitle: "किसान सुरक्षा और OTP सत्यापन",
    mobileOption: "मोबाइल नंबर OTP",
    gmailOption: "Gmail OTP",
    sendOtp: "6-अंकीय OTP भेजें",
    verifyAndSave: "OTP सत्यापित करें",
  },
  kn: {
    navDashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    navScanner: "ಎಲೆ ಮತ್ತು ವಿಡಿಯೋ ಸ್ಕ್ಯಾನ್",
    navMarket: "ಮಾರುಕಟ್ಟೆ ದರ",
    navHistory: "ಇತಿಹಾಸ",
    navAssistant: "ರೈತ ಸಹಾಯಕ",
    securityAccount: "ಲಾಗಿನ್ / OTP",
    verifiedAccount: "ಪರಿಶೀಲಿಸಿದ ರೈತ",
    heroTitle: "ನಿಖರ ಬೆಳೆ ಆರೋಗ್ಯ ಮತ್ತು ಜಿಲ್ಲಾ ಕೃಷಿ ಬುದ್ಧಿವಂತಿಕೆ",
    heroSubtitle: "ಎಲೆಯ ಫೋಟೋ ಅಥವಾ ವಿಡಿಯೋ ತೆಗೆಯಿರಿ, ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ಗಾಳಿಯ ದಿಕ್ಕು ಪರಿಶೀಲಿಸಿ, ಲೈವ್ ಬೆಳೆ ದರಗಳನ್ನು ನೋಡಿ ಮತ್ತು ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ SmartAi ಜೊತೆ ಮಾತನಾಡಿ.",
    scanLeafNow: "ಬೆಳೆ ಎಲೆ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
    openAssistant: "SmartAi ಜೊತೆ ಮಾತನಾಡಿ",
    selectLanguage: "ಭಾಷೆ",
    selectDistrict: "ಜಿಲ್ಲೆ",
    useMyGps: "GPS ಬಳಸಿ",
    humidity: "ಗಾಳಿಯ ತೇವಾಂಶ",
    soilMoisture: "ಮಣ್ಣಿನ ತೇವಾಂಶ",
    windDirection: "ಗಾಳಿಯ ದಿಕ್ಕು",
    windFlow: "ಗಾಳಿಯ ವೇಗ",
    temperature: "ಉಷ್ಣಾಂಶ",
    soilTemp: "ಮಣ್ಣಿನ ಉಷ್ಣಾಂಶ",
    liveFieldTelemetry: "ಲೈವ್ ಹವಾಮಾನ ಮತ್ತು ಮಣ್ಣಿನ ತೇವಾಂಶ",
    cameraCapture: "ಲೈವ್ ಕ್ಯಾಮೆರಾ",
    videoCapture: "ವಿಡಿಯೋ ರೆಕಾರ್ಡ್",
    galleryUpload: "ಗ್ಯಾಲರಿ ಫೋಟೋ",
    sampleLeafTest: "ಮಾದರಿ ಎಲೆ ಪರೀಕ್ಷೆ",
    analyzeNow: "SmartAi ಮೂಲಕ ವಿಶ್ಲೇಷಿಸಿ",
    analyzingCrop: "ಎಲೆ ಮತ್ತು ಬೆಳೆ ವಿಶ್ಲೇಷಣೆ ನಡೆಯುತ್ತಿದೆ...",
    detectedCrop: "ಗುರುತಿಸಿದ ಬೆಳೆ",
    healthyFoliage: "ಆರೋಗ್ಯಕರ ಎಲೆ",
    affectedArea: "ಬಾಧಿತ ಭಾಗ",
    aiConfidence: "AI ನಿಖರತೆ",
    treatmentPlan: "ಚಿಕಿತ್ಸಾ ಕ್ರಮಗಳು",
    recommendedFertilizer: "ಶಿಫಾರಸು ಮಾಡಿದ ಗೊಬ್ಬರ",
    climateAdvisory: "ಹವಾಮಾನ ಮತ್ತು ಸಿಂಪಡಣೆ ಸಲಹೆ",
    marketPricesTitle: "ಜಿಲ್ಲಾ ಮಂಡಿ ಮತ್ತು ಜಾಗತಿಕ ಬೆಳೆ ದರಗಳು",
    refreshPrices: "ಲೈವ್ ದರ ನವೀಕರಿಸಿ",
    searchCrop: "ಬೆಳೆ ಹುಡುಕಿ (ಉದಾ: ಟೊಮೆಟೊ, ರಾಗಿ, ಭತ್ತ)...",
    districtPrice: "ಜಿಲ್ಲಾ ಮಂಡಿ ದರ",
    globalBenchmark: "ಜಾಗತಿಕ ದರ",
    change24h: "24 ಗಂಟೆ ಬದಲಾವಣೆ",
    historyTitle: "ಉಳಿಸಿದ ಪರೀಕ್ಷಾ ಇತಿಹಾಸ",
    noHistory: "ಇನ್ನೂ ಯಾವುದೇ ಬೆಳೆ ಪರೀಕ್ಷೆ ಉಳಿಸಿಲ್ಲ.",
    assistantTitle: "SmartAi ರೈತ ಧ್ವನಿ ಮತ್ತು ಚಾಟ್ ಸಹಾಯಕ",
    assistantPlaceholder: "ಬೆಳೆ ರೋಗ, ಗೊಬ್ಬರ, ನೀರಾವರಿ ಅಥವಾ ದರದ ಬಗ್ಗೆ ಕೇಳಿ...",
    speakNow: "ಮಾತನಾಡಿ",
    stopSpeaking: "ನಿಲ್ಲಿಸಿ",
    send: "ಕಳುಹಿಸಿ",
    verifyOtpTitle: "ರೈತ ಸುರಕ್ಷತೆ ಮತ್ತು OTP ಪರಿಶೀಲನೆ",
    mobileOption: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ OTP",
    gmailOption: "Gmail OTP",
    sendOtp: "6-ಅಂಕಿಯ OTP ಕಳುಹಿಸಿ",
    verifyAndSave: "OTP ಪರಿಶೀಲಿಸಿ",
  },
  ta: {
    navDashboard: "முகப்பு",
    navScanner: "இலை & வீடியோ ஸ்கேன்",
    navMarket: "சந்தை விலை",
    navHistory: "வரலாறு",
    navAssistant: "விவசாய உதவியாளர்",
    securityAccount: "உள்நுழைவு / OTP",
    verifiedAccount: "சரிபார்க்கப்பட்ட விவசாயி",
    heroTitle: "துல்லியமான பயிர் ஆரோக்கியம் மற்றும் மாவட்ட வேளாண் நுண்ணறிவு",
    scanLeafNow: "இலையை ஸ்கேன் செய்யவும்",
    openAssistant: "SmartAi உடன் பேசவும்",
    selectLanguage: "மொழி",
    selectDistrict: "மாவட்டம்",
    humidity: "காற்றின் ஈரப்பதம்",
    soilMoisture: "மண் ஈரப்பதம்",
    windDirection: "காற்றின் திசை",
    windFlow: "காற்றின் வேகம்",
    marketPricesTitle: "மாவட்ட மற்றும் உலகளாவிய பயிர் சந்தை விலைகள்",
    historyTitle: "சேமிக்கப்பட்ட ஆய்வு வரலாறு",
    assistantTitle: "SmartAi விவசாயி குரல் மற்றும் உரையாடல் உதவியாளர்",
  },
  te: {
    navDashboard: "డ్యాష్‌బోర్డ్",
    navScanner: "ఆకు & వీడియో స్కాన్",
    navMarket: "మార్కెట్ ధరలు",
    navHistory: "చరిత్ర",
    navAssistant: "రైతు సహాయకుడు",
    securityAccount: "లాగిన్ / OTP",
    verifiedAccount: "ధృవీకరించబడిన రైతు",
    heroTitle: "ఖచ్చితమైన పంట ఆరోగ్యం మరియు జిల్లా వ్యవసాయ సమాచారం",
    scanLeafNow: "ఆకును స్కాన్ చేయండి",
    openAssistant: "SmartAi తో మాట్లాడండి",
    selectLanguage: "భాష",
    selectDistrict: "జిల్లా",
    humidity: "గాలి తేమ",
    soilMoisture: "నేల తేమ",
    windDirection: "గాలి దిశ",
    windFlow: "గాలి వేగం",
    marketPricesTitle: "జిల్లా & ప్రపంచ పంట మార్కెట్ ధరలు",
    historyTitle: "సేవ్ చేసిన పరీక్షా చరిత్ర",
    assistantTitle: "SmartAi రైతు వాయిస్ & చాట్ సహాయకుడు",
  },
  mr: {
    navDashboard: "डॅशबोर्ड",
    navScanner: "पान आणि व्हिडिओ स्कॅन",
    navMarket: "बाजार भाव",
    navHistory: "इतिहास",
    navAssistant: "शेतकरी सहाय्यक",
    securityAccount: "लॉगिन / OTP",
    verifiedAccount: "सत्यापित शेतकरी",
    selectLanguage: "भाषा",
    selectDistrict: "जिल्हा",
    humidity: "हवेतील आर्द्रता",
    soilMoisture: "मातीतील ओलावा",
    windDirection: "वाऱ्याची दिशा",
    windFlow: "वाऱ्याचा वेग",
  },
  bn: {
    navDashboard: "ড্যাশবোর্ড",
    navScanner: "পাতা ও ভিডিও স্ক্যান",
    navMarket: "বাজার দর",
    navHistory: "ইতিহাস",
    navAssistant: "কৃষক সহায়ক",
    securityAccount: "লগইন / OTP",
    selectLanguage: "ভাষা",
    selectDistrict: "জেলা",
    humidity: "বাতাসের আর্দ্রতা",
    soilMoisture: "মাটির আর্দ্রতা",
    windDirection: "বাতাসের দিক",
    windFlow: "বাতাসের গতি",
  },
  pa: {
    navDashboard: "ਡੈਸ਼ਬੋਰਡ",
    navScanner: "ਪੱਤਾ ਅਤੇ ਵੀਡੀਓ ਸਕੈਨ",
    navMarket: "ਮੰਡੀ ਭਾਅ",
    navHistory: "ਇਤਿਹਾਸ",
    navAssistant: "ਕਿਸਾਨ ਸਹਾਇਕ",
    selectLanguage: "ਭਾਸ਼ਾ",
    selectDistrict: "ਜ਼ਿਲ੍ਹਾ",
    humidity: "ਹਵਾ ਦੀ ਨਮੀ",
    soilMoisture: "ਮਿੱਟੀ ਦੀ ਨਮੀ",
  },
  gu: {
    navDashboard: "ડેશબોર્ડ",
    navScanner: "પાન અને વિડિઓ સ્કેન",
    navMarket: "બજાર ભાવ",
    navHistory: "ઇતિહાસ",
    navAssistant: "ખેડૂત સહાયક",
    selectLanguage: "ભાષા",
    selectDistrict: "જિલ્લો",
    humidity: "હવાની ભેજ",
    soilMoisture: "જમીનનો ભેજ",
  },
  ml: {
    navDashboard: "ഡാഷ്‌ബോർഡ്",
    navScanner: "ഇല & വീഡിയോ സ്കാൻ",
    navMarket: "വിപണി വില",
    navHistory: "ചരിത്രം",
    navAssistant: "കർഷക സഹായി",
    selectLanguage: "ഭാഷ",
    selectDistrict: "ജില്ല",
  },
  es: {
    navDashboard: "Panel",
    navScanner: "Escáner Hoja y Video",
    navMarket: "Precios de Mercado",
    navHistory: "Historial",
    navAssistant: "Asistente Agrícola",
    securityAccount: "Acceso / OTP",
    verifiedAccount: "Agricultor Verificado",
    heroTitle: "Salud de Cultivos de Precisión e Inteligencia Agrícola",
    scanLeafNow: "Escanear Hoja",
    openAssistant: "Hablar con SmartAi",
    selectLanguage: "Idioma",
    selectDistrict: "Distrito",
    humidity: "Humedad",
    soilMoisture: "Humedad del Suelo",
    windDirection: "Dirección del Viento",
    windFlow: "Flujo de Viento",
    marketPricesTitle: "Precios Agrícolas en Vivo por Distrito y Mundial",
    historyTitle: "Historial de Diagnósticos",
    assistantTitle: "Asistente de Voz y Chat SmartAi",
  },
  fr: {
    navDashboard: "Tableau de bord",
    navScanner: "Scan Feuille & Vidéo",
    navMarket: "Prix du Marché",
    navHistory: "Historique",
    navAssistant: "Assistant Agricole",
    securityAccount: "Connexion / OTP",
    selectLanguage: "Langue",
    selectDistrict: "District",
    humidity: "Humidité",
    soilMoisture: "Humidité du Sol",
    windDirection: "Direction du Vent",
    windFlow: "Vitesse du Vent",
  },
  pt: {
    navDashboard: "Painel",
    navScanner: "Scanner Folha e Vídeo",
    navMarket: "Preços de Mercado",
    navHistory: "Histórico",
    navAssistant: "Assistente Rural",
    selectLanguage: "Idioma",
    selectDistrict: "Distrito",
    humidity: "Umidade",
    soilMoisture: "Umidade do Solo",
    windDirection: "Direção do Vento",
    windFlow: "Fluxo de Vento",
  },
  ar: {
    navDashboard: "لوحة التحكم",
    navScanner: "فحص الأوراق والفيديو",
    navMarket: "أسعار السوق",
    navHistory: "السجل",
    navAssistant: "مساعد المزارع",
    securityAccount: "دخول / OTP",
    selectLanguage: "اللغة",
    selectDistrict: "المنطقة",
    humidity: "الرطوبة",
    soilMoisture: "رطوبة التربة",
    windDirection: "اتجاه الرياح",
    windFlow: "سرعة الرياح",
  },
  zh: {
    navDashboard: "仪表板",
    navScanner: "叶片与视频扫描",
    navMarket: "市场价格",
    navHistory: "历史记录",
    navAssistant: "农业助手",
    securityAccount: "登录 / 验证码",
    selectLanguage: "语言",
    selectDistrict: "地区",
    humidity: "空气湿度",
    soilMoisture: "土壤湿度",
    windDirection: "风向",
    windFlow: "风速",
  },
  sw: {
    navDashboard: "Dashibodi",
    navScanner: "Kuchunguza Jani & Video",
    navMarket: "Bei za Soko",
    navHistory: "Historia",
    navAssistant: "Msaidizi wa Mkulima",
    selectLanguage: "Lugha",
    selectDistrict: "Wilaya",
    humidity: "Unyevu wa Hewa",
    soilMoisture: "Unyevu wa Udongo",
    windDirection: "Mwelekeo wa Upepo",
    windFlow: "Kasi ya Upepo",
  },
};

export function getStrings(langCode: string): TranslationStrings {
  return { ...EN, ...(TRANSLATIONS[langCode] ?? {}) };
}

export function getLanguageOption(code: string): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}
