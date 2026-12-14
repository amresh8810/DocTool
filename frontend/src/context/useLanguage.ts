import { createContext, useContext } from 'react'

export type AppLanguage =
  | 'English'
  | 'Hindi'
  | 'Español'
  | 'Français'
  | 'Deutsch'
  | 'Italiano'
  | 'Português'

export const SUPPORTED_LANGUAGES: AppLanguage[] = [
  'English',
  'Español',
  'Français',
  'Deutsch',
  'Italiano',
  'Português',
  'Hindi',
]

export const LANG_ISO_MAP: Record<AppLanguage, string> = {
  English: 'en',
  Hindi: 'hi',
  Español: 'es',
  Français: 'fr',
  Deutsch: 'de',
  Italiano: 'it',
  Português: 'pt',
}

export interface TranslationBundle {
  nav: {
    mergePdf: string
    splitPdf: string
    compressPdf: string
    convertPdf: string
    allPdfTools: string
    login: string
    signup: string
    logout: string
    dashboard: string
    myAccount: string
    allToolsHome: string
    signInWithEmailOrGoogle: string
  }
  home: {
    heroTitle: string
    heroSubtitle: string
    categories: Record<string, string>
  }
  tools: Record<string, { name: string; desc: string }>
  footer: {
    trustHeading: string
    trustSubheading: string
    product: string
    resources: string
    solutions: string
    legal: string
    company: string
    home: string
    business: string
    education: string
    security: string
    privacyPolicy: string
    terms: string
    cookies: string
    aboutUs: string
    contactUs: string
    blogGuides: string
    press: string
    copyright: string
  }
  dashboard: {
    welcome: string
    dashboard: string
    myAccount: string
    settings: string
    signatures: string
    billing: string
    profile: string
    security: string
    teams: string
    tools: string
    workflows: string
    regions: string
    plansPackages: string
    businessDetails: string
    freePlan: string
    upgradePremium: string
    editProfile: string
    cancel: string
    saveChanges: string
    saveProfile: string
    preferredLanguage: string
    timeZone: string
    autoDownload: string
    defaultCompression: string
    regionalProcessing: string
    popularGuides: string
    exploreAllTools: string
    logInWorkspace: string
    signInEmail: string
    continueGoogle: string
  }
  workYourWay: {
    heading: string
    desktopTitle: string
    desktopDesc: string
    mobileTitle: string
    mobileDesc: string
    businessTitle: string
    businessDesc: string
  }
}

export const EN_BUNDLE: TranslationBundle = {
  nav: {
    mergePdf: 'MERGE PDF',
    splitPdf: 'SPLIT PDF',
    compressPdf: 'COMPRESS PDF',
    convertPdf: 'CONVERT PDF',
    allPdfTools: 'ALL PDF TOOLS',
    login: 'Login',
    signup: 'Sign up',
    logout: 'Logout',
    dashboard: 'Dashboard',
    myAccount: 'My Account',
    allToolsHome: 'All PDF Tools Home',
    signInWithEmailOrGoogle: 'Sign in with Email or Google',
  },
  home: {
    heroTitle: 'Free Online PDF Tools – PDF to PPT, Merge & Compress',
    heroSubtitle:
      'Convert PDF to PPT and manage documents directly in your browser. Free and easy to use with no software installation—merge, split, compress, rotate, unlock, and watermark PDFs in seconds.',
    categories: {
      all: 'All',
      workflows: 'Workflows',
      organize: 'Organize PDF',
      optimize: 'Optimize PDF',
      convert: 'Convert PDF',
      edit: 'Edit PDF',
      security: 'PDF Security',
      intelligence: 'PDF Intelligence',
    },
  },
  tools: {
    merge: {
      name: 'Merge PDF',
      desc: 'Combine PDFs in the order you want with the easiest PDF merger available.',
    },
    split: {
      name: 'Split PDF',
      desc: 'Separate one page or a whole set for easy conversion into independent PDF files.',
    },
    compress: {
      name: 'Compress PDF',
      desc: 'Reduce file size while optimizing for maximal PDF quality.',
    },
    'to-word': {
      name: 'PDF to Word',
      desc: 'Easily convert your PDF files into easy to edit DOC and DOCX documents.',
    },
    'to-ppt': {
      name: 'PDF to PowerPoint',
      desc: 'Convert PDF to PPT slides (.pptx) in seconds for editing in PowerPoint.',
    },
    'to-excel': {
      name: 'PDF to Excel',
      desc: 'Pull data straight from PDFs into Excel spreadsheets in a few short seconds.',
    },
    'word-to-pdf': {
      name: 'Word to PDF',
      desc: 'Make DOC and DOCX files easy to read by converting them to PDF.',
    },
    'ppt-to-pdf': {
      name: 'PowerPoint to PDF',
      desc: 'Make PPT and PPTX slideshows easy to view by converting them to PDF.',
    },
    'excel-to-pdf': {
      name: 'Excel to PDF',
      desc: 'Make EXCEL spreadsheets easy to read by converting them to PDF.',
    },
    'edit-tool': {
      name: 'Edit PDF',
      desc: 'Add custom text stamps, headers, and automatic page numbers to your PDF.',
    },
    'to-jpg': {
      name: 'PDF to JPG',
      desc: 'Convert each PDF page into a JPG image or download all pages as a ZIP.',
    },
    'jpg-to-pdf': {
      name: 'JPG to PDF',
      desc: 'Convert JPG and PNG images to PDF in seconds with orientation and margins.',
    },
    sign: {
      name: 'Sign PDF',
      desc: 'Draw or type your electronic signature and place it onto your PDF.',
    },
    watermark: {
      name: 'Watermark',
      desc: 'Stamp custom text watermarks over your PDF with size, color, and opacity.',
    },
    rotate: {
      name: 'Rotate PDF',
      desc: 'Rotate all or selected PDF pages by 90, 180, or 270 degrees clockwise.',
    },
    'html-to-pdf': {
      name: 'HTML to PDF',
      desc: 'Convert HTML markup or uploaded .html files into clean PDF documents.',
    },
    unlock: {
      name: 'Unlock PDF',
      desc: 'Remove PDF password security using the document password.',
    },
    protect: {
      name: 'Protect PDF',
      desc: 'Protect PDF files with a password to prevent unauthorized opening.',
    },
    'workflow-builder': {
      name: 'Create a Workflow',
      desc: 'Automate repeated PDF tasks by chaining merge, split, compress, and convert steps.',
    },
    'ai-summarize': {
      name: 'Summarize PDF',
      desc: 'Extract key takeaways, topics, and reading stats from PDF documents.',
    },
    'compress-100kb': {
      name: 'Compress to 100 KB',
      desc: 'Automatically tune PDF size toward 100 KB for strict exam and portal limits.',
    },
    'compress-200kb': {
      name: 'Compress to 200 KB',
      desc: 'Reduce scanned forms and certificates under 200 KB with readable clarity.',
    },
    'compress-500kb': {
      name: 'Compress to 500 KB',
      desc: 'Optimize multi-page PDF documents under 500 KB for fast uploads.',
    },
    'resize-photo-signature': {
      name: 'Resize Photo & Signature',
      desc: 'Resize passport photos and signatures to exact px & KB portal limits in your browser.',
    },
    'merge-identity-pdf': {
      name: 'Merge Identity PDF',
      desc: 'Combine front and back ID card scans or PDFs onto a single clean A4 PDF.',
    },
  },
  footer: {
    trustHeading: 'Built for fast, private PDF document workflows',
    trustSubheading:
      'SimplPDF is a fast web application for merging, splitting, compressing, and converting PDF to PPT, Word, or Excel cleanly while processing files ephemerally with zero permanent storage.',
    product: 'PRODUCT',
    resources: 'RESOURCES',
    solutions: 'SOLUTIONS',
    legal: 'LEGAL',
    company: 'COMPANY',
    home: 'Home',
    business: 'Business',
    education: 'Education',
    security: 'Security',
    privacyPolicy: 'Privacy policy',
    terms: 'Terms & conditions',
    cookies: 'Cookies policy',
    aboutUs: 'About us',
    contactUs: 'Contact us',
    blogGuides: 'Blog & Guides',
    press: 'Press',
    copyright: '© SimplPDF 2026 ® - Your PDF Editor',
  },
  dashboard: {
    welcome: 'Welcome',
    dashboard: 'Dashboard',
    myAccount: 'MY ACCOUNT',
    settings: 'SETTINGS',
    signatures: 'SIGNATURES',
    billing: 'BILLING',
    profile: 'Profile',
    security: 'Security',
    teams: 'Teams',
    tools: 'Tools',
    workflows: 'Workflows',
    regions: 'Regions',
    plansPackages: 'Plans & Packages',
    businessDetails: 'Business details',
    freePlan: 'Free plan',
    upgradePremium: 'Upgrade to Premium',
    editProfile: 'Edit profile',
    cancel: 'Cancel',
    saveChanges: 'Save Changes',
    saveProfile: 'Save Profile',
    preferredLanguage: 'Preferred Language',
    timeZone: 'Time Zone',
    autoDownload: 'Auto-Download Processed Files',
    defaultCompression: 'Default Compression Level',
    regionalProcessing: 'Regional File Processing',
    popularGuides: 'Popular guides',
    exploreAllTools: 'Explore all PDF tools',
    logInWorkspace: 'Log in to your workspace',
    signInEmail: 'Sign in with Email',
    continueGoogle: 'Continue with Google',
  },
  workYourWay: {
    heading: 'Work your way',
    desktopTitle: 'Fast Browser & Edge Processing',
    desktopDesc: 'Merge, split, resize, and convert PDF to PPT directly in your browser without desktop installers.',
    mobileTitle: 'On-the-go with Mobile',
    mobileDesc: 'Open PDF tools in Chrome or Safari on your phone and keep working on your documents anywhere.',
    businessTitle: 'Automate with Workflows',
    businessDesc: 'Chain repeated merge, split, compress, and export steps into one repeatable pipeline.',
  },
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  English: EN_BUNDLE,
  Hindi: {
    nav: {
      mergePdf: 'PDF जोड़ें',
      splitPdf: 'PDF अलग करें',
      compressPdf: 'PDF कंप्रेस',
      convertPdf: 'PDF कन्वर्ट',
      allPdfTools: 'सभी PDF टूल्स',
      login: 'लॉगिन',
      signup: 'साइन अप',
      logout: 'लॉगआउट',
      dashboard: 'डैशबोर्ड',
      myAccount: 'मेरा अकाउंट',
      allToolsHome: 'सभी PDF टूल्स होम',
      signInWithEmailOrGoogle: 'ईमेल या Google से साइन इन करें',
    },
    home: {
      heroTitle: 'PDF के साथ काम करने के सभी ज़रूरी टूल्स एक ही जगह पर',
      heroSubtitle:
        'PDF उपयोग करने के लिए हर ज़रूरी टूल सीधे आपके ब्राउज़र में। बिना किसी सॉफ़्टवेयर इंस्टॉल किए मुफ़्त और आसान! कुछ ही क्लिक में PDF जोड़ें, अलग करें, कंप्रेस, कन्वर्ट, रोटेट, अनलॉक और वॉटरमार्क करें।',
      categories: {
        all: 'सभी',
        workflows: 'वर्कफ़्लो',
        organize: 'PDF व्यवस्थित करें',
        optimize: 'PDF ऑप्टिमाइज़ करें',
        convert: 'PDF कन्वर्ट करें',
        edit: 'PDF एडिट करें',
        security: 'PDF सुरक्षा',
        intelligence: 'PDF इंटेलिजेंस',
      },
    },
    tools: {
      merge: { name: 'PDF जोड़ें (Merge)', desc: 'अपनी पसंद के क्रम में कई PDF फ़ाइलों को आसानी से जोड़ें।' },
      split: { name: 'PDF अलग करें (Split)', desc: 'एक पेज या पूरे सेट को अलग-अलग PDF फ़ाइलों में बाँटें।' },
      compress: { name: 'PDF कंप्रेस करें', desc: 'बेहतरीन क्वालिटी बनाए रखते हुए PDF फ़ाइल का साइज़ कम करें।' },
      'to-word': { name: 'PDF से Word', desc: 'PDF फ़ाइलों को आसानी से एडिट होने वाले DOC और DOCX डॉक्यूमेंट में बदलें।' },
      'to-ppt': { name: 'PDF से PowerPoint', desc: 'PDF फ़ाइलों को एडिट करने लायक PPT और PPTX स्लाइड में बदलें।' },
      'to-excel': { name: 'PDF से Excel', desc: 'कुछ ही सेकंड में PDF से डेटा निकालकर Excel स्प्रेडशीट में लाएँ।' },
      'word-to-pdf': { name: 'Word से PDF', desc: 'DOC और DOCX फ़ाइलों को PDF में बदलकर पढ़ना आसान बनाएँ।' },
      'ppt-to-pdf': { name: 'PowerPoint से PDF', desc: 'PPT और PPTX प्रेजेंटेशन को PDF फ़ाइल में बदलें।' },
      'excel-to-pdf': { name: 'Excel से PDF', desc: 'EXCEL स्प्रेडशीट को साफ़ PDF फ़ाइल में कन्वर्ट करें।' },
      'edit-tool': { name: 'PDF एडिट करें', desc: 'अपने PDF में कस्टम टेक्स्ट, हेडर और पेज नंबर जोड़ें।' },
      'to-jpg': { name: 'PDF से JPG', desc: 'हर PDF पेज को JPG इमेज में बदलें या ZIP के रूप में डाउनलोड करें।' },
      'jpg-to-pdf': { name: 'JPG से PDF', desc: 'JPG और PNG इमेज को ओरिएंटेशन और मार्जिन के साथ सेकंड में PDF बनाएँ।' },
      sign: { name: 'PDF साइन करें', desc: 'अपना डिजिटल हस्ताक्षर बनाएँ या टाइप करें और PDF पर लगाएँ।' },
      watermark: { name: 'वॉटरमार्क जोड़ें', desc: 'अपनी PDF पर साइज, रंग और पारदर्शिता के साथ कस्टम वॉटरमार्क लगाएँ।' },
      rotate: { name: 'PDF रोटेट करें', desc: 'सभी या चुने हुए PDF पेज को 90, 180 या 270 डिग्री घुमाएँ।' },
      'html-to-pdf': { name: 'HTML से PDF', desc: 'HTML कोड या .html फ़ाइलों को साफ़ PDF डॉक्यूमेंट में बदलें।' },
      unlock: { name: 'PDF अनलॉक करें', desc: 'पासवर्ड डालकर PDF फ़ाइल से पासवर्ड सुरक्षा हटाएँ।' },
      protect: { name: 'PDF लॉक करें', desc: 'अनचाहे एक्सेस से बचाने के लिए PDF पर पासवर्ड लगाएँ।' },
      'workflow-builder': { name: 'वर्कफ़्लो बनाएँ', desc: 'Merge, Split, Compress और Convert स्टेप्स जोड़कर काम ऑटोमेट करें।' },
      'ai-summarize': { name: 'PDF सारांश (Summarize)', desc: 'PDF डॉक्यूमेंट के मुख्य बिंदु, विषय और रीडिंग आँकड़े निकालें।' },
    },
    footer: {
      trustHeading: 'तेज़ और सुरक्षित PDF डॉक्यूमेंट वर्कफ़्लो के लिए डिज़ाइन किया गया',
      trustSubheading:
        'SimplPDF आसानी से PDF जोड़ने, अलग करने, कंप्रेस और कन्वर्ट करने के लिए एक तेज़ वेब ऐप है, जहाँ आपकी फ़ाइलें स्थायी रूप से सेव नहीं होतीं।',
      product: 'प्रोडक्ट',
      resources: 'रिसोर्सेज़',
      solutions: 'सॉल्यूशंस',
      legal: 'कानूनी',
      company: 'कंपनी',
      home: 'होम',
      business: 'बिज़नेस',
      education: 'शिक्षा',
      security: 'सुरक्षा',
      privacyPolicy: 'प्राइवेसी पॉलिसी',
      terms: 'नियम व शर्तें',
      cookies: 'कुकीज़ पॉलिसी',
      aboutUs: 'हमारे बारे में',
      contactUs: 'संपर्क करें',
      blogGuides: 'ब्लॉग और गाइड्स',
      press: 'प्रेस',
      copyright: '© SimplPDF 2026 ® - आपका PDF एडिटर',
    },
    dashboard: {
      welcome: 'स्वागत है',
      dashboard: 'डैशबोर्ड',
      myAccount: 'मेरा अकाउंट',
      settings: 'सेटिंग्स',
      signatures: 'हस्ताक्षर',
      billing: 'बिलिंग',
      profile: 'प्रोफ़ाइल',
      security: 'सुरक्षा',
      teams: 'टीम्स',
      tools: 'टूल्स',
      workflows: 'वर्कफ़्लो',
      regions: 'रीजन',
      plansPackages: 'प्लान और पैकेज',
      businessDetails: 'बिज़नेस विवरण',
      freePlan: 'फ़्री प्लान',
      upgradePremium: 'प्रीमियम में अपग्रेड करें',
      editProfile: 'प्रोफ़ाइल एडिट करें',
      cancel: 'रद्द करें',
      saveChanges: 'बदलाव सेव करें',
      saveProfile: 'प्रोफ़ाइल सेव करें',
      preferredLanguage: 'पसंदीदा भाषा',
      timeZone: 'टाइम ज़ोन',
      autoDownload: 'प्रोसेस फ़ाइलें ऑटो-डाउनलोड करें',
      defaultCompression: 'डिफ़ॉल्ट कंप्रेस लेवल',
      regionalProcessing: 'रीजनल फ़ाइल प्रोसेसिंग',
      popularGuides: 'लोकप्रिय गाइड्स',
      exploreAllTools: 'सभी PDF टूल्स देखें',
      logInWorkspace: 'अपने वर्कस्पेस में लॉगिन करें',
      signInEmail: 'ईमेल से साइन इन करें',
      continueGoogle: 'Google के साथ जारी रखें',
    },
    workYourWay: {
      heading: 'अपने तरीके से काम करें',
      desktopTitle: 'तेज़ ब्राउज़र और एज प्रोसेसिंग',
      desktopDesc: 'बिना डेस्कटॉप ऐप इंस्टॉल किए सीधे ब्राउज़र में PDF फ़ाइलें मर्ज, स्प्लिट और कंप्रेस करें।',
      mobileTitle: 'मोबाइल पर चलते-फिरते काम करें',
      mobileDesc: 'आपके पसंदीदा PDF टूल्स सीधे मोबाइल ब्राउज़र में। कभी भी, कहीं भी अपने प्रोजेक्ट्स पर काम करें।',
      businessTitle: 'वर्कफ़्लो के साथ ऑटोमेट करें',
      businessDesc: 'बार-बार होने वाले मर्ज, स्प्लिट, कंप्रेस और एक्सपोर्ट चरणों को एक पाइपलाइन में जोड़ें।',
    },
  },
  Español: {
    nav: {
      mergePdf: 'UNIR PDF',
      splitPdf: 'DIVIDIR PDF',
      compressPdf: 'COMPRIMIR PDF',
      convertPdf: 'CONVERTIR PDF',
      allPdfTools: 'TODAS LAS HERRAMIENTAS',
      login: 'Iniciar sesión',
      signup: 'Registrarse',
      logout: 'Cerrar sesión',
      dashboard: 'Panel',
      myAccount: 'Mi cuenta',
      allToolsHome: 'Todas las herramientas PDF',
      signInWithEmailOrGoogle: 'Iniciar sesión con Email o Google',
    },
    home: {
      heroTitle: 'Todas las herramientas para trabajar con PDF en un solo lugar',
      heroSubtitle:
        'Las herramientas PDF que necesitas directamente en tu navegador. ¡Gratis y fáciles de usar sin instalar programas! Une, divide, comprime, convierte, rota, desbloquea y añade marcas de agua en pocos clics.',
      categories: {
        all: 'Todos',
        workflows: 'Flujos',
        organize: 'Organizar PDF',
        optimize: 'Optimizar PDF',
        convert: 'Convertir PDF',
        edit: 'Editar PDF',
        security: 'Seguridad PDF',
        intelligence: 'Inteligencia PDF',
      },
    },
    tools: {
      merge: { name: 'Unir PDF', desc: 'Combina archivos PDF en el orden que quieras de forma sencilla.' },
      split: { name: 'Dividir PDF', desc: 'Separa páginas o extrae rangos en documentos PDF independientes.' },
      compress: { name: 'Comprimir PDF', desc: 'Reduce el tamaño del archivo manteniendo la máxima calidad.' },
      'to-word': { name: 'PDF a Word', desc: 'Convierte tus PDF en documentos DOC y DOCX fáciles de editar.' },
      'to-ppt': { name: 'PDF a PowerPoint', desc: 'Convierte tus PDF en presentaciones PPT y PPTX editables.' },
      'to-excel': { name: 'PDF a Excel', desc: 'Extrae datos de PDF directamente a hojas de cálculo Excel.' },
      'word-to-pdf': { name: 'Word a PDF', desc: 'Convierte archivos DOC y DOCX a PDF fácilmente.' },
      'ppt-to-pdf': { name: 'PowerPoint a PDF', desc: 'Convierte presentaciones PPT y PPTX a PDF para verlas mejor.' },
      'excel-to-pdf': { name: 'Excel a PDF', desc: 'Convierte hojas de cálculo EXCEL a documentos PDF.' },
      'edit-tool': { name: 'Editar PDF', desc: 'Añade textos, encabezados y números de página a tu PDF.' },
      'to-jpg': { name: 'PDF a JPG', desc: 'Convierte cada página PDF en imagen JPG o descarga en ZIP.' },
      'jpg-to-pdf': { name: 'JPG a PDF', desc: 'Convierte imágenes JPG y PNG a PDF en segundos.' },
      sign: { name: 'Firmar PDF', desc: 'Dibuja o escribe tu firma electrónica y colócala en tu PDF.' },
      watermark: { name: 'Marca de agua', desc: 'Añade marcas de agua personalizadas con tamaño, color y opacidad.' },
      rotate: { name: 'Rotar PDF', desc: 'Gira páginas PDF 90, 180 o 270 grados.' },
      'html-to-pdf': { name: 'HTML a PDF', desc: 'Convierte código o archivos .html en documentos PDF limpios.' },
      unlock: { name: 'Desbloquear PDF', desc: 'Elimina la contraseña de seguridad de tus archivos PDF.' },
      protect: { name: 'Proteger PDF', desc: 'Protege archivos PDF con contraseña contra accesos no autorizados.' },
      'workflow-builder': { name: 'Crear flujo de trabajo', desc: 'Automatiza tareas encadenando pasos de PDF.' },
      'ai-summarize': { name: 'Resumir PDF', desc: 'Extrae puntos clave, temas y estadísticas de lectura del PDF.' },
    },
    footer: {
      trustHeading: 'Diseñado para flujos de trabajo PDF rápidos y privados',
      trustSubheading:
        'SimplPDF es una aplicación web ágil para unir, dividir, comprimir y convertir documentos PDF sin almacenamiento permanente de archivos.',
      product: 'PRODUCTO',
      resources: 'RECURSOS',
      solutions: 'SOLUCIONES',
      legal: 'LEGAL',
      company: 'EMPRESA',
      home: 'Inicio',
      business: 'Empresas',
      education: 'Educación',
      security: 'Seguridad',
      privacyPolicy: 'Política de privacidad',
      terms: 'Términos y condiciones',
      cookies: 'Política de cookies',
      aboutUs: 'Sobre nosotros',
      contactUs: 'Contacto',
      blogGuides: 'Blog y guías',
      press: 'Prensa',
      copyright: '© SimplPDF 2026 ® - Tu editor PDF',
    },
    dashboard: {
      welcome: 'Bienvenido',
      dashboard: 'Panel',
      myAccount: 'MI CUENTA',
      settings: 'AJUSTES',
      signatures: 'FIRMAS',
      billing: 'FACTURACIÓN',
      profile: 'Perfil',
      security: 'Seguridad',
      teams: 'Equipos',
      tools: 'Herramientas',
      workflows: 'Flujos',
      regions: 'Regiones',
      plansPackages: 'Planes y paquetes',
      businessDetails: 'Datos de empresa',
      freePlan: 'Plan gratuito',
      upgradePremium: 'Mejorar a Premium',
      editProfile: 'Editar perfil',
      cancel: 'Cancelar',
      saveChanges: 'Guardar cambios',
      saveProfile: 'Guardar perfil',
      preferredLanguage: 'Idioma preferido',
      timeZone: 'Zona horaria',
      autoDownload: 'Descarga automática de archivos',
      defaultCompression: 'Nivel de compresión predeterminado',
      regionalProcessing: 'Procesamiento regional de archivos',
      popularGuides: 'Guías populares',
      exploreAllTools: 'Explorar herramientas PDF',
      logInWorkspace: 'Inicia sesión en tu espacio',
      signInEmail: 'Iniciar con Email',
      continueGoogle: 'Continuar con Google',
    },
    workYourWay: {
      heading: 'Trabaja a tu manera',
      desktopTitle: 'Procesamiento rápido en navegador',
      desktopDesc: 'Une, divide, comprime y convierte documentos directamente desde tu navegador sin instalaciones.',
      mobileTitle: 'En movimiento con Móvil',
      mobileDesc: 'Tus herramientas favoritas en tu navegador móvil para trabajar en cualquier momento y lugar.',
      businessTitle: 'Automatiza con flujos',
      businessDesc: 'Encadena pasos repetidos de unión, división, compresión y exportación en un flujo continuo.',
    },
  },
  Français: {
    nav: {
      mergePdf: 'FUSIONNER PDF',
      splitPdf: 'DIVISER PDF',
      compressPdf: 'COMPRESSER PDF',
      convertPdf: 'CONVERTIR PDF',
      allPdfTools: 'TOUS LES OUTILS PDF',
      login: 'Connexion',
      signup: "S'inscrire",
      logout: 'Déconnexion',
      dashboard: 'Tableau de bord',
      myAccount: 'Mon compte',
      allToolsHome: 'Accueil tous les outils PDF',
      signInWithEmailOrGoogle: 'Se connecter avec Email ou Google',
    },
    home: {
      heroTitle: 'Tous les outils pour vos PDF réunis au même endroit',
      heroSubtitle:
        'Les outils PDF essentiels directement dans votre navigateur. Gratuits et simples sans installation : fusionnez, divisez, compressez, convertissez, pivotez et sécurisez vos PDF en quelques clics.',
      categories: {
        all: 'Tous',
        workflows: 'Flux',
        organize: 'Organiser PDF',
        optimize: 'Optimiser PDF',
        convert: 'Convertir PDF',
        edit: 'Modifier PDF',
        security: 'Sécurité PDF',
        intelligence: 'Intelligence PDF',
      },
    },
    tools: {
      merge: { name: 'Fusionner PDF', desc: 'Combinez plusieurs PDF dans l’ordre de votre choix.' },
      split: { name: 'Diviser PDF', desc: 'Séparez des pages en fichiers PDF indépendants.' },
      compress: { name: 'Compresser PDF', desc: 'Réduisez la taille du fichier tout en préservant la qualité.' },
      'to-word': { name: 'PDF en Word', desc: 'Convertissez vos PDF en documents DOC et DOCX modifiables.' },
      'to-ppt': { name: 'PDF en PowerPoint', desc: 'Transformez vos PDF en présentations PPT et PPTX.' },
      'to-excel': { name: 'PDF en Excel', desc: 'Extrayez vos tableaux PDF vers des feuilles Excel.' },
      'word-to-pdf': { name: 'Word en PDF', desc: 'Convertissez vos fichiers DOC et DOCX en PDF.' },
      'ppt-to-pdf': { name: 'PowerPoint en PDF', desc: 'Convertissez vos diapositives PPT et PPTX en PDF.' },
      'excel-to-pdf': { name: 'Excel en PDF', desc: 'Convertissez vos classeurs EXCEL en PDF.' },
      'edit-tool': { name: 'Modifier PDF', desc: 'Ajoutez du texte, des en-têtes et des numéros de page.' },
      'to-jpg': { name: 'PDF en JPG', desc: 'Convertissez chaque page PDF en image JPG ou ZIP.' },
      'jpg-to-pdf': { name: 'JPG en PDF', desc: 'Convertissez des images JPG et PNG en PDF en quelques secondes.' },
      sign: { name: 'Signer PDF', desc: 'Dessinez ou tapez votre signature électronique sur votre PDF.' },
      watermark: { name: 'Filigrane', desc: 'Ajoutez un filigrane texte personnalisé sur vos PDF.' },
      rotate: { name: 'Pivoter PDF', desc: 'Faites pivoter vos pages PDF de 90, 180 ou 270 degrés.' },
      'html-to-pdf': { name: 'HTML en PDF', desc: 'Convertissez du code ou des fichiers .html en PDF.' },
      unlock: { name: 'Déverrouiller PDF', desc: 'Supprimez la protection par mot de passe de vos PDF.' },
      protect: { name: 'Protéger PDF', desc: 'Chiffrez vos PDF avec un mot de passe sécurisé.' },
      'workflow-builder': { name: 'Créer un workflow', desc: 'Automatisez vos tâches PDF en chaîne.' },
      'ai-summarize': { name: 'Résumer PDF', desc: 'Extrayez les points clés et statistiques de lecture.' },
    },
    footer: {
      trustHeading: 'Conçu pour des flux PDF rapides et confidentiels',
      trustSubheading:
        'SimplPDF est une application web rapide pour fusionner, diviser, compresser et convertir vos PDF sans stockage permanent.',
      product: 'PRODUIT',
      resources: 'RESSOURCES',
      solutions: 'SOLUTIONS',
      legal: 'LÉGAL',
      company: 'ENTREPRISE',
      home: 'Accueil',
      business: 'Entreprises',
      education: 'Éducation',
      security: 'Sécurité',
      privacyPolicy: 'Confidentialité',
      terms: 'Conditions générales',
      cookies: 'Politique de cookies',
      aboutUs: 'À propos',
      contactUs: 'Contact',
      blogGuides: 'Blog & Guides',
      press: 'Presse',
      copyright: '© SimplPDF 2026 ® - Votre éditeur PDF',
    },
    dashboard: {
      welcome: 'Bienvenue',
      dashboard: 'Tableau de bord',
      myAccount: 'MON COMPTE',
      settings: 'PARAMÈTRES',
      signatures: 'SIGNATURES',
      billing: 'FACTURATION',
      profile: 'Profil',
      security: 'Sécurité',
      teams: 'Équipes',
      tools: 'Outils',
      workflows: 'Workflows',
      regions: 'Régions',
      plansPackages: 'Offres & Forfaits',
      businessDetails: 'Détails entreprise',
      freePlan: 'Offre gratuite',
      upgradePremium: 'Passer à Premium',
      editProfile: 'Modifier le profil',
      cancel: 'Annuler',
      saveChanges: 'Enregistrer',
      saveProfile: 'Enregistrer le profil',
      preferredLanguage: 'Langue préférée',
      timeZone: 'Fuseau horaire',
      autoDownload: 'Téléchargement automatique',
      defaultCompression: 'Compression par défaut',
      regionalProcessing: 'Traitement régional',
      popularGuides: 'Guides populaires',
      exploreAllTools: 'Explorer tous les outils',
      logInWorkspace: 'Connectez-vous à votre espace',
      signInEmail: 'Connexion par Email',
      continueGoogle: 'Continuer avec Google',
    },
    workYourWay: {
      heading: 'Travaillez à votre façon',
      desktopTitle: 'Traitement rapide sur navigateur',
      desktopDesc: 'Fusionnez, divisez, compressez et convertissez vos documents directement dans votre navigateur sans logiciel.',
      mobileTitle: 'En déplacement sur Mobile',
      mobileDesc: 'Vos outils favoris dans votre navigateur mobile pour travailler sur vos documents partout.',
      businessTitle: 'Automatisez vos Workflows',
      businessDesc: 'Enchaînez fusion, division, compression et exportation en une seule séquence reproductible.',
    },
  },
  Deutsch: {
    nav: {
      mergePdf: 'PDF ZUSAMMENFÜGEN',
      splitPdf: 'PDF TEILEN',
      compressPdf: 'PDF KOMPRIMIEREN',
      convertPdf: 'PDF KONVERTIEREN',
      allPdfTools: 'ALLE PDF-TOOLS',
      login: 'Anmelden',
      signup: 'Registrieren',
      logout: 'Abmelden',
      dashboard: 'Dashboard',
      myAccount: 'Mein Konto',
      allToolsHome: 'Alle PDF-Tools Startseite',
      signInWithEmailOrGoogle: 'Mit E-Mail oder Google anmelden',
    },
    home: {
      heroTitle: 'Alle Werkzeuge für PDFs an einem Ort',
      heroSubtitle:
        'Wichtige PDF-Werkzeuge direkt im Browser. Kostenlos und einfach ohne Software-Installation: PDFs mit wenigen Klicks zusammenfügen, teilen, komprimieren, konvertieren, drehen und schützen.',
      categories: {
        all: 'Alle',
        workflows: 'Workflows',
        organize: 'PDF organisieren',
        optimize: 'PDF optimieren',
        convert: 'PDF konvertieren',
        edit: 'PDF bearbeiten',
        security: 'PDF-Sicherheit',
        intelligence: 'PDF-Intelligenz',
      },
    },
    tools: {
      merge: { name: 'PDF zusammenfügen', desc: 'Kombinieren Sie PDFs in Ihrer gewünschten Reihenfolge.' },
      split: { name: 'PDF teilen', desc: 'Trennen Sie einzelne Seiten oder Bereiche als eigene PDFs.' },
      compress: { name: 'PDF komprimieren', desc: 'Dateigröße bei optimaler Qualität deutlich reduzieren.' },
      'to-word': { name: 'PDF in Word', desc: 'PDFs einfach in bearbeitbare DOC- und DOCX-Dateien umwandeln.' },
      'to-ppt': { name: 'PDF in PowerPoint', desc: 'PDFs in bearbeitbare PPT- und PPTX-Folien umwandeln.' },
      'to-excel': { name: 'PDF in Excel', desc: 'Tabellen direkt aus PDFs in Excel-Dateien extrahieren.' },
      'word-to-pdf': { name: 'Word in PDF', desc: 'DOC- und DOCX-Dokumente in PDF konvertieren.' },
      'ppt-to-pdf': { name: 'PowerPoint in PDF', desc: 'PPT- und PPTX-Präsentationen in PDF umwandeln.' },
      'excel-to-pdf': { name: 'Excel in PDF', desc: 'EXCEL-Tabellen sauber als PDF speichern.' },
      'edit-tool': { name: 'PDF bearbeiten', desc: 'Textstempel, Kopfzeilen und Seitenzahlen hinzufügen.' },
      'to-jpg': { name: 'PDF in JPG', desc: 'Jede PDF-Seite als JPG-Bild oder ZIP herunterladen.' },
      'jpg-to-pdf': { name: 'JPG in PDF', desc: 'JPG- und PNG-Bilder in Sekunden in PDF umwandeln.' },
      sign: { name: 'PDF unterschreiben', desc: 'Elektronische Signatur zeichnen und im PDF platzieren.' },
      watermark: { name: 'Wasserzeichen', desc: 'Eigene Text-Wasserzeichen mit Größe und Deckkraft einfügen.' },
      rotate: { name: 'PDF drehen', desc: 'PDF-Seiten um 90, 180 oder 270 Grad drehen.' },
      'html-to-pdf': { name: 'HTML in PDF', desc: 'HTML-Code oder .html-Dateien in PDF umwandeln.' },
      unlock: { name: 'PDF entsperren', desc: 'Passwortschutz aus PDF-Dateien entfernen.' },
      protect: { name: 'PDF schützen', desc: 'PDF-Dateien mit einem sicheren Passwort schützen.' },
      'workflow-builder': { name: 'Workflow erstellen', desc: 'Wiederkehrende PDF-Aufgaben automatisch verketten.' },
      'ai-summarize': { name: 'PDF zusammenfassen', desc: 'Wichtige Erkenntnisse und Lesestatistiken extrahieren.' },
    },
    footer: {
      trustHeading: 'Entwickelt für schnelle, datensparsame PDF-Workflows',
      trustSubheading:
        'SimplPDF ist eine schnelle Web-App zum Zusammenfügen, Teilen, Komprimieren und Konvertieren von PDFs ohne dauerhafte Speicherung.',
      product: 'PRODUKT',
      resources: 'RESSOURCEN',
      solutions: 'LÖSUNGEN',
      legal: 'RECHTLICHES',
      company: 'UNTERNEHMEN',
      home: 'Startseite',
      business: 'Unternehmen',
      education: 'Bildung',
      security: 'Sicherheit',
      privacyPolicy: 'Datenschutz',
      terms: 'Nutzungsbedingungen',
      cookies: 'Cookie-Richtlinie',
      aboutUs: 'Über uns',
      contactUs: 'Kontakt',
      blogGuides: 'Blog & Anleitungen',
      press: 'Presse',
      copyright: '© SimplPDF 2026 ® - Ihr PDF-Editor',
    },
    dashboard: {
      welcome: 'Willkommen',
      dashboard: 'Dashboard',
      myAccount: 'MEIN KONTO',
      settings: 'EINSTELLUNGEN',
      signatures: 'SIGNATUREN',
      billing: 'ABRECHNUNG',
      profile: 'Profil',
      security: 'Sicherheit',
      teams: 'Teams',
      tools: 'Tools',
      workflows: 'Workflows',
      regions: 'Regionen',
      plansPackages: 'Tarife & Pakete',
      businessDetails: 'Firmendaten',
      freePlan: 'Kostenloser Tarif',
      upgradePremium: 'Auf Premium upgraden',
      editProfile: 'Profil bearbeiten',
      cancel: 'Abbrechen',
      saveChanges: 'Änderungen speichern',
      saveProfile: 'Profil speichern',
      preferredLanguage: 'Bevorzugte Sprache',
      timeZone: 'Zeitzone',
      autoDownload: 'Automatischer Download',
      defaultCompression: 'Standard-Komprimierung',
      regionalProcessing: 'Regionale Verarbeitung',
      popularGuides: 'Beliebte Anleitungen',
      exploreAllTools: 'Alle PDF-Tools entdecken',
      logInWorkspace: 'In Ihren Workspace einloggen',
      signInEmail: 'Mit E-Mail anmelden',
      continueGoogle: 'Mit Google fortfahren',
    },
    workYourWay: {
      heading: 'Arbeiten Sie auf Ihre Weise',
      desktopTitle: 'Schnelle Browser- & Edge-Verarbeitung',
      desktopDesc: 'PDFs direkt im Browser zusammenfügen, teilen und komprimieren – ganz ohne Desktop-Installation.',
      mobileTitle: 'Unterwegs mit Mobilgeräten',
      mobileDesc: 'Nutzen Sie PDF-Werkzeuge bequem im mobilen Browser, jederzeit und überall.',
      businessTitle: 'Mit Workflows automatisieren',
      businessDesc: 'Verketten Sie Zusammenfügen, Teilen, Komprimieren und Export in einer wiederholbaren Pipeline.',
    },
  },
  Italiano: {
    nav: {
      mergePdf: 'UNISCI PDF',
      splitPdf: 'DIVIDI PDF',
      compressPdf: 'COMPRIMI PDF',
      convertPdf: 'CONVERTI PDF',
      allPdfTools: 'TUTTI GLI STRUMENTI',
      login: 'Accedi',
      signup: 'Registrati',
      logout: 'Esci',
      dashboard: 'Dashboard',
      myAccount: 'Il mio account',
      allToolsHome: 'Home tutti gli strumenti PDF',
      signInWithEmailOrGoogle: 'Accedi con Email o Google',
    },
    home: {
      heroTitle: 'Tutti gli strumenti per lavorare con i PDF in un unico posto',
      heroSubtitle:
        'Gli strumenti PDF essenziali direttamente nel tuo browser. Gratuiti e facili da usare senza installazioni: unisci, dividi, comprimi, converti, ruota e proteggi i tuoi PDF in pochi clic.',
      categories: {
        all: 'Tutti',
        workflows: 'Flussi',
        organize: 'Organizza PDF',
        optimize: 'Ottimizza PDF',
        convert: 'Converti PDF',
        edit: 'Modifica PDF',
        security: 'Sicurezza PDF',
        intelligence: 'Intelligenza PDF',
      },
    },
    tools: {
      merge: { name: 'Unisci PDF', desc: 'Combina i file PDF nell’ordine che preferisci.' },
      split: { name: 'Dividi PDF', desc: 'Separa pagine singole o intervalli in file PDF separati.' },
      compress: { name: 'Comprimi PDF', desc: 'Riduci le dimensioni del PDF mantenendo alta la qualità.' },
      'to-word': { name: 'PDF in Word', desc: 'Converti PDF in documenti DOC e DOCX modificabili.' },
      'to-ppt': { name: 'PDF in PowerPoint', desc: 'Trasforma i PDF in presentazioni PPT e PPTX.' },
      'to-excel': { name: 'PDF in Excel', desc: 'Estrai dati e tabelle da PDF in fogli Excel.' },
      'word-to-pdf': { name: 'Word in PDF', desc: 'Converti file DOC e DOCX in formato PDF.' },
      'ppt-to-pdf': { name: 'PowerPoint in PDF', desc: 'Converti presentazioni PPT e PPTX in PDF.' },
      'excel-to-pdf': { name: 'Excel in PDF', desc: 'Converti fogli di calcolo EXCEL in PDF.' },
      'edit-tool': { name: 'Modifica PDF', desc: 'Aggiungi testi, intestazioni e numeri di pagina al PDF.' },
      'to-jpg': { name: 'PDF in JPG', desc: 'Converti ogni pagina PDF in immagine JPG o archivio ZIP.' },
      'jpg-to-pdf': { name: 'JPG in PDF', desc: 'Converti immagini JPG e PNG in PDF in pochi secondi.' },
      sign: { name: 'Firma PDF', desc: 'Disegna o scrivi la tua firma elettronica sul PDF.' },
      watermark: { name: 'Filigrana', desc: 'Applica filigrane personalizzate con colore e opacità.' },
      rotate: { name: 'Ruota PDF', desc: 'Ruota le pagine PDF di 90, 180 o 270 gradi.' },
      'html-to-pdf': { name: 'HTML in PDF', desc: 'Converti codice o file .html in documenti PDF puliti.' },
      unlock: { name: 'Sblocca PDF', desc: 'Rimuovi la password dai documenti PDF protetti.' },
      protect: { name: 'Proteggi PDF', desc: 'Proteggi i file PDF con una password sicura.' },
      'workflow-builder': { name: 'Crea flusso di lavoro', desc: 'Automatizza attività PDF combinando più passaggi.' },
      'ai-summarize': { name: 'Riassumi PDF', desc: 'Estrai punti chiave, argomenti e statistiche dal PDF.' },
    },
    footer: {
      trustHeading: 'Progettato per flussi PDF rapidi e riservati',
      trustSubheading:
        'SimplPDF è un’app web veloce per unire, dividere, comprimere e convertire file PDF senza archiviazione permanente.',
      product: 'PRODOTTO',
      resources: 'RISORSE',
      solutions: 'SOLUZIONI',
      legal: 'LEGALE',
      company: 'AZIENDA',
      home: 'Home',
      business: 'Aziende',
      education: 'Istruzione',
      security: 'Sicurezza',
      privacyPolicy: 'Privacy policy',
      terms: 'Termini e condizioni',
      cookies: 'Politica cookie',
      aboutUs: 'Chi siamo',
      contactUs: 'Contattaci',
      blogGuides: 'Blog e Guide',
      press: 'Stampa',
      copyright: '© SimplPDF 2026 ® - Il tuo editor PDF',
    },
    dashboard: {
      welcome: 'Benvenuto',
      dashboard: 'Dashboard',
      myAccount: 'IL MIO ACCOUNT',
      settings: 'IMPOSTAZIONI',
      signatures: 'FIRME',
      billing: 'FATTURAZIONE',
      profile: 'Profilo',
      security: 'Sicurezza',
      teams: 'Team',
      tools: 'Strumenti',
      workflows: 'Flussi',
      regions: 'Regioni',
      plansPackages: 'Piani e pacchetti',
      businessDetails: 'Dati aziendali',
      freePlan: 'Piano gratuito',
      upgradePremium: 'Passa a Premium',
      editProfile: 'Modifica profilo',
      cancel: 'Annulla',
      saveChanges: 'Salva modifiche',
      saveProfile: 'Salva profilo',
      preferredLanguage: 'Lingua preferita',
      timeZone: 'Fuso orario',
      autoDownload: 'Download automatico dei file',
      defaultCompression: 'Compressione predefinita',
      regionalProcessing: 'Elaborazione regionale',
      popularGuides: 'Guide popolari',
      exploreAllTools: 'Esplora tutti gli strumenti',
      logInWorkspace: 'Accedi al tuo spazio di lavoro',
      signInEmail: 'Accedi con Email',
      continueGoogle: 'Continua con Google',
    },
    workYourWay: {
      heading: 'Lavora a modo tuo',
      desktopTitle: 'Elaborazione veloce nel browser',
      desktopDesc: 'Unisci, dividi, comprimi e converti file direttamente dal browser senza installare programmi.',
      mobileTitle: 'Sempre con te su Mobile',
      mobileDesc: 'Gli strumenti PDF sempre pronti nel browser del tuo smartphone, ovunque ti trovi.',
      businessTitle: 'Automatizza con i flussi',
      businessDesc: 'Combina passaggi di unione, divisione, compressione ed esportazione in un flusso unico.',
    },
  },
  Português: {
    nav: {
      mergePdf: 'JUNTAR PDF',
      splitPdf: 'DIVIDIR PDF',
      compressPdf: 'COMPRIMIR PDF',
      convertPdf: 'CONVERTER PDF',
      allPdfTools: 'TODAS AS FERRAMENTAS',
      login: 'Entrar',
      signup: 'Cadastrar',
      logout: 'Sair',
      dashboard: 'Painel',
      myAccount: 'Minha conta',
      allToolsHome: 'Todas as ferramentas PDF',
      signInWithEmailOrGoogle: 'Entrar com Email ou Google',
    },
    home: {
      heroTitle: 'Todas as ferramentas para trabalhar com PDFs em um só lugar',
      heroSubtitle:
        'Ferramentas essenciais de PDF direto no navegador. Gratuitas e fáceis de usar sem instalar programas: junte, divida, comprima, converta, gire e proteja PDFs em poucos cliques.',
      categories: {
        all: 'Todos',
        workflows: 'Fluxos',
        organize: 'Organizar PDF',
        optimize: 'Otimizar PDF',
        convert: 'Converter PDF',
        edit: 'Editar PDF',
        security: 'Segurança PDF',
        intelligence: 'Inteligência PDF',
      },
    },
    tools: {
      merge: { name: 'Juntar PDF', desc: 'Combine arquivos PDF na ordem que desejar facilmente.' },
      split: { name: 'Dividir PDF', desc: 'Separe páginas ou intervalos em arquivos PDF independentes.' },
      compress: { name: 'Comprimir PDF', desc: 'Reduza o tamanho do arquivo mantendo a máxima qualidade.' },
      'to-word': { name: 'PDF para Word', desc: 'Converta arquivos PDF em documentos DOC e DOCX editáveis.' },
      'to-ppt': { name: 'PDF para PowerPoint', desc: 'Transforme PDFs em slides PPT e PPTX editáveis.' },
      'to-excel': { name: 'PDF para Excel', desc: 'Extraia dados de PDFs direto para planilhas Excel.' },
      'word-to-pdf': { name: 'Word para PDF', desc: 'Converta arquivos DOC e DOCX para PDF rapidamente.' },
      'ppt-to-pdf': { name: 'PowerPoint para PDF', desc: 'Converta apresentações PPT e PPTX em PDF.' },
      'excel-to-pdf': { name: 'Excel para PDF', desc: 'Converta planilhas EXCEL em arquivos PDF.' },
      'edit-tool': { name: 'Editar PDF', desc: 'Adicione textos, cabeçalhos e números de página no PDF.' },
      'to-jpg': { name: 'PDF para JPG', desc: 'Converta páginas PDF em imagens JPG ou baixe em ZIP.' },
      'jpg-to-pdf': { name: 'JPG para PDF', desc: 'Converta imagens JPG e PNG para PDF em segundos.' },
      sign: { name: 'Assinar PDF', desc: 'Desenhe ou digite sua assinatura eletrônica no documento.' },
      watermark: { name: 'Marca d’água', desc: 'Adicione marcas d’água com tamanho, cor e opacidade.' },
      rotate: { name: 'Girar PDF', desc: 'Gire páginas PDF em 90, 180 ou 270 graus.' },
      'html-to-pdf': { name: 'HTML para PDF', desc: 'Converta código ou arquivos .html em PDFs limpos.' },
      unlock: { name: 'Desbloquear PDF', desc: 'Remova a senha de proteção de arquivos PDF.' },
      protect: { name: 'Proteger PDF', desc: 'Proteja arquivos PDF com senha contra abertura não autorizada.' },
      'workflow-builder': { name: 'Criar fluxo de trabalho', desc: 'Automatize tarefas encadeando etapas de PDF.' },
      'ai-summarize': { name: 'Resumir PDF', desc: 'Extraia pontos principais, tópicos e estatísticas de leitura.' },
    },
    footer: {
      trustHeading: 'Criado para fluxos de trabalho PDF rápidos e privados',
      trustSubheading:
        'SimplPDF é um aplicativo web ágil para juntar, dividir, comprimir e converter PDFs sem armazenamento permanente.',
      product: 'PRODUTO',
      resources: 'RECURSOS',
      solutions: 'SOLUÇÕES',
      legal: 'LEGAL',
      company: 'EMPRESA',
      home: 'Início',
      business: 'Empresas',
      education: 'Educação',
      security: 'Segurança',
      privacyPolicy: 'Política de privacidade',
      terms: 'Termos e condições',
      cookies: 'Política de cookies',
      aboutUs: 'Sobre nós',
      contactUs: 'Contato',
      blogGuides: 'Blog e Guias',
      press: 'Imprensa',
      copyright: '© SimplPDF 2026 ® - Seu editor de PDF',
    },
    dashboard: {
      welcome: 'Bem-vindo',
      dashboard: 'Painel',
      myAccount: 'MINHA CONTA',
      settings: 'CONFIGURAÇÕES',
      signatures: 'ASSINATURAS',
      billing: 'COBRANÇA',
      profile: 'Perfil',
      security: 'Segurança',
      teams: 'Equipes',
      tools: 'Ferramentas',
      workflows: 'Fluxos',
      regions: 'Regiões',
      plansPackages: 'Planos e pacotes',
      businessDetails: 'Dados da empresa',
      freePlan: 'Plano gratuito',
      upgradePremium: 'Fazer upgrade para Premium',
      editProfile: 'Editar perfil',
      cancel: 'Cancelar',
      saveChanges: 'Salvar alterações',
      saveProfile: 'Salvar perfil',
      preferredLanguage: 'Idioma preferido',
      timeZone: 'Fuso horário',
      autoDownload: 'Download automático de arquivos',
      defaultCompression: 'Nível de compressão padrão',
      regionalProcessing: 'Processamento regional',
      popularGuides: 'Guias populares',
      exploreAllTools: 'Explorar ferramentas PDF',
      logInWorkspace: 'Entre no seu espaço de trabalho',
      signInEmail: 'Entrar com Email',
      continueGoogle: 'Continuar com Google',
    },
    workYourWay: {
      heading: 'Trabalhe do seu jeito',
      desktopTitle: 'Processamento rápido no navegador',
      desktopDesc: 'Junte, divida, comprima e converta documentos direto no navegador sem instalar software.',
      mobileTitle: 'Em movimento no Celular',
      mobileDesc: 'Suas ferramentas PDF direto no navegador do celular para trabalhar em qualquer lugar.',
      businessTitle: 'Automatize com fluxos',
      businessDesc: 'Encadeie etapas de juntar, dividir, comprimir e exportar em uma única sequência.',
    },
  },
}

export interface LanguageContextValue {
  language: AppLanguage
  setLanguage: (lang: AppLanguage) => void
  t: TranslationBundle
}

export const LanguageContext = createContext<LanguageContextValue>({
  language: 'English',
  setLanguage: () => {},
  t: EN_BUNDLE,
})

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext)
}
