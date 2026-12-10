export const SITE_URL = process.env.SITE_URL || 'https://stratadispatch.pages.dev';
export const BRAND = {
  name: 'StrataDispatch',
  mark: 'SD',
  email: 'newsdesk@stratadispatch.com',
  grievanceEmail: 'grievance@stratadispatch.com',
  grievanceOfficer: 'Raghavendra Menon (Grievance Officer — IT Rules 2021)',
  whatsappChannel: 'https://whatsapp.com/channel/stratadispatch'
};

export const CATEGORIES = [
  { id: 'india', en: 'India', hi: 'भारत', color: '#b91c1c' },
  { id: 'world', en: 'World', hi: 'दुनिया', color: '#1d4ed8' },
  { id: 'politics', en: 'Politics', hi: 'राजनीति', color: '#7c2d12' },
  { id: 'business', en: 'Business', hi: 'व्यापार', color: '#047857' },
  { id: 'technology', en: 'Technology', hi: 'टेक्नोलॉजी', color: '#4338ca' },
  { id: 'sports', en: 'Sports', hi: 'खेल', color: '#b45309' },
  { id: 'science', en: 'Science', hi: 'विज्ञान', color: '#0f766e' },
  { id: 'entertainment', en: 'Entertainment', hi: 'मनोरंजन', color: '#9d174d' },
  { id: 'local', en: 'Local / Cities', hi: 'शहर / स्थानीय', color: '#334155' }
];

export const UI = {
  en: {
    langName: 'Global English',
    editionBadge: 'Global Edition',
    topStories: 'Top Stories',
    breaking: 'Breaking',
    liveWire: 'Latest Wire',
    keyTakeaways: 'Key Takeaways',
    readMore: 'More in',
    minRead: 'min read',
    published: 'Published',
    updated: 'Updated',
    source: 'Source',
    share: 'Share',
    whatsapp: 'WhatsApp',
    copyLink: 'Copy Link',
    rateTitle: 'Rate This Report',
    rateSubtitle: 'Help our newsroom improve accuracy and clarity.',
    ratePlaceholder: 'Optional reader feedback or correction tip...',
    rateSubmit: 'Submit Rating',
    relatedStories: 'Related Stories',
    newsletterTitle: 'Daily Global & India Briefing',
    newsletterDesc: 'Get verified breaking alerts and morning summaries in English or Hindi—zero spam.',
    newsletterBtn: 'Subscribe Free',
    pushBtn: 'Enable Breaking Alerts',
    whatsappBtn: 'Join WhatsApp Channel',
    searchPlaceholder: 'Search headlines, topics, or tags...',
    adNotice: 'Advertisement · Non-Intrusive AdSense Ready Slot',
    cookieText: 'We use essential cookies and privacy-safe analytics (DPDP Act 2023 compliant) to remember your language and theme preference.',
    cookieBtn: 'Accept & Continue',
    geoBanner: 'Serving Global / US English Edition · Auto-localized via Edge GeoIP',
    footerDesc: 'Independent 24/7 global and Indian breaking journalism engineered for speed, accuracy, and crystal-clear readability on mobile and desktop.',
    sectionsTitle: 'News Desks',
    complianceTitle: 'Trust & Legal',
    distributionTitle: 'Feeds & Channels',
    menu: 'Menu',
    close: 'Close',
    search: 'Search'
  },
  hi: {
    langName: 'हिन्दी (भारत)',
    editionBadge: 'भारत संस्करण',
    topStories: 'प्रमुख खबरें',
    breaking: 'ब्रेकिंग न्यूज़',
    liveWire: 'ताज़ा समाचार वायर',
    keyTakeaways: 'मुख्य बिंदु',
    readMore: 'और खबरें:',
    minRead: 'मिनट पढ़ें',
    published: 'प्रकाशित',
    updated: 'अपडेट',
    source: 'स्रोत',
    share: 'शेयर करें',
    whatsapp: 'व्हाट्सएप',
    copyLink: 'लिंक कॉपी करें',
    rateTitle: 'इस रिपोर्ट को रेटिंग दें',
    rateSubtitle: 'हमारी पत्रकारिता की सटीकता और स्पष्टता सुधारने में मदद करें।',
    ratePlaceholder: 'वैकल्पिक पाठक प्रतिक्रिया या सुधार सुझाव...',
    rateSubmit: 'रेटिंग भेजें',
    relatedStories: 'संबंधित खबरें',
    newsletterTitle: 'दैनिक भारत और वैश्विक न्यूज़ ब्रीफिंग',
    newsletterDesc: 'हिंदी या अंग्रेजी में सत्यापित ब्रेकिंग अलर्ट और सुबह की मुख्य खबरें सीधे पाएं।',
    newsletterBtn: 'मुफ़्त सब्सक्राइब करें',
    pushBtn: 'ब्रेकिंग अलर्ट चालू करें',
    whatsappBtn: 'व्हाट्सएप चैनल से जुड़ें',
    searchPlaceholder: 'खबरें, विषय या टैग खोजें...',
    adNotice: 'विज्ञापन · स्वच्छ एवं गैर-बाधाकारी AdSense स्लॉट',
    cookieText: 'हम आपकी भाषा और थीम पसंद सहेजने के लिए आवश्यक कुकीज़ (DPDP अधिनियम 2023 के अनुरूप) का उपयोग करते हैं।',
    cookieBtn: 'स्वीकार करें',
    geoBanner: 'भारत हिन्दी संस्करण सक्रिय · एज जियो-लोकेशन द्वारा स्वचालित चयन',
    footerDesc: 'मोबाइल और डेस्कटॉप पर तेज़, सटीक और स्पष्ट पठनीयता के लिए निर्मित स्वतंत्र 24/7 वैश्विक और भारतीय समाचार मंच।',
    sectionsTitle: 'समाचार विभाग',
    complianceTitle: 'विश्वसनीयता व नीति',
    distributionTitle: 'फीड्स और चैनल',
    menu: 'मेनू',
    close: 'बंद करें',
    search: 'खोजें'
  }
};

export const COMPLIANCE_PAGES = [
  {
    slug: 'about',
    en: {
      title: 'About StrataDispatch',
      description: 'Learn about StrataDispatch, our global editorial mission, bilingual journalism standards, and independent newsroom workflow.',
      sections: [
        { h: 'Our Mission', p: 'StrataDispatch is an independent 24/7 digital newsroom built to deliver verified, clutter-free journalism across Global English and Indian Hindi editions. We focus on speed, factual accuracy, and mobile-first accessibility on any network.' },
        { h: 'How We Cover the World', p: 'Our desks monitor official briefings, public meteorological and scientific data, parliamentary records, and verified global wire feeds across India, North America, Europe, and Asia-Pacific.' },
        { h: 'Zero-Clutter Reading Promise', p: 'Unlike ad-heavy portals that block headlines on mobile screens, StrataDispatch enforces strict layout budgets so readers reach the story immediately.' }
      ]
    },
    hi: {
      title: 'StrataDispatch के बारे में',
      description: 'StrataDispatch के वैश्विक संपादकीय मिशन, द्विभाषी पत्रकारिता मानकों और स्वतंत्र न्यूज़ रूम के बारे में जानें।',
      sections: [
        { h: 'हमारा उद्देश्य', p: 'StrataDispatch एक स्वतंत्र 24/7 डिजिटल न्यूज़ रूम है जो वैश्विक अंग्रेजी और भारतीय हिंदी में सत्यापित और स्पष्ट पत्रकारिता प्रदान करता है। हमारा लक्ष्य धीमे नेटवर्क पर भी तेज़ और सटीक समाचार पहुंचाना है।' },
        { h: 'वैश्विक और भारतीय कवरेज', p: 'हमारे डेस्क भारत, उत्तरी अमेरिका, यूरोप और एशिया-प्रशांत क्षेत्र की आधिकारिक ब्रीफिंग, वैज्ञानिक डेटा, संसदीय रिकॉर्ड और सत्यापित समाचार स्रोतों की निरंतर निगरानी करते हैं।' },
        { h: 'स्पष्ट पठन अनुभव', p: 'भारी विज्ञापनों से स्क्रीन ढकने वाली वेबसाइटों के विपरीत, हम मोबाइल और डेस्कटॉप दोनों पर स्वच्छ और बिना रुकावट वाला अनुभव सुनिश्चित करते हैं।' }
      ]
    }
  },
  {
    slug: 'contact',
    en: {
      title: 'Contact Us & Grievance Redressal',
      description: 'Contact the StrataDispatch newsroom, submit news tips, advertising inquiries, or reach our IT Rules 2021 Grievance Officer.',
      sections: [
        { h: 'Editorial Newsroom & Corrections', p: `For news tips, press releases, or factual correction requests, email ${BRAND.email}. We review every verifiable correction within 24 hours.` },
        { h: 'India IT Rules 2021 — Grievance Officer', p: `In compliance with India's Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, readers may direct formal content complaints to ${BRAND.grievanceOfficer} at ${BRAND.grievanceEmail}. Complaints are acknowledged within 24 hours and resolved within 15 days.` },
        { h: 'Syndication & Partnerships', p: `For RSS syndication, API access, or brand partnerships, reach out via ${BRAND.email} with "Partnership" in the subject line.` }
      ]
    },
    hi: {
      title: 'संपर्क करें और शिकायत निवारण',
      description: 'StrataDispatch न्यूज़ रूम से संपर्क करें, समाचार सुझाव भेजें या IT नियम 2021 शिकायत अधिकारी से जुड़ें।',
      sections: [
        { h: 'संपादकीय डेस्क और सुधार', p: `समाचार सुझाव, प्रेस विज्ञप्ति या तथ्यात्मक सुधार के लिए ${BRAND.email} पर ईमेल करें। हम 24 घंटे के भीतर प्रत्येक सत्यापन योग्य सुधार की समीक्षा करते हैं।` },
        { h: 'भारत IT नियम 2021 — शिकायत अधिकारी', p: `भारत के सूचना प्रौद्योगिकी नियम 2021 के अनुपालन में, पाठक किसी भी औपचारिक शिकायत के लिए ${BRAND.grievanceOfficer} को ${BRAND.grievanceEmail} पर लिख सकते हैं। शिकायत की पावती 24 घंटे में और निवारण 15 दिनों के भीतर किया जाता है।` },
        { h: 'सिंडिकेशन व साझेदारी', p: `RSS सिंडिकेशन या व्यावसायिक पूछताछ के लिए विषय में "Partnership" लिखकर ${BRAND.email} पर संपर्क करें।` }
      ]
    }
  },
  {
    slug: 'editorial-policy',
    en: {
      title: 'Editorial Policy, Fact-Checking & Corrections',
      description: 'Read StrataDispatch editorial ethics, multi-source verification workflow, AI assistance disclosure, and transparent corrections policy.',
      sections: [
        { h: 'Verification & Attribution', p: 'Every report published on StrataDispatch undergoes multi-source corroboration against primary official filings, named institutional spokespersons, or reputable public wire feeds. Every article credits its author, desk, and source.' },
        { h: 'AI-Assisted Translation & Summarization Transparency', p: 'StrataDispatch uses automated ingestion and bilingual summarization pipelines to accelerate breaking coverage across English and Hindi. All automated drafts follow structured fact-retention rules and clear source attribution.' },
        { h: 'Corrections Policy', p: 'When an error is identified, we update the article promptly, update its modification timestamp, and append an explicit correction note explaining what changed.' }
      ]
    },
    hi: {
      title: 'संपादकीय नीति, फैक्ट-चेकिंग और सुधार नीति',
      description: 'StrataDispatch की संपादकीय नैतिकता, बहु-स्रोत सत्यापन प्रक्रिया और पारदर्शी सुधार नीति पढ़ें।',
      sections: [
        { h: 'सत्यापन और स्रोत श्रेय', p: 'StrataDispatch पर प्रकाशित प्रत्येक रिपोर्ट को प्राथमिक आधिकारिक दस्तावेजों, नामित प्रवक्ताओं या विश्वसनीय सार्वजनिक फीड से सत्यापित किया जाता है। हर लेख में लेखक और स्रोत का स्पष्ट उल्लेख होता है।' },
        { h: 'एआई-सहायता प्राप्त अनुवाद पारदर्शिता', p: 'अंग्रेजी और हिंदी में ब्रेकिंग न्यूज़ को तेजी से पहुंचाने के लिए स्वचालित संकलन और द्विभाषी सारांश पाइपलाइन का उपयोग किया जाता है, जिसमें तथ्यों की सटीकता सर्वोच्च रहती है।' },
        { h: 'सुधार नीति', p: 'यदि किसी रिपोर्ट में त्रुटि पाई जाती है, तो हम उसे तुरंत संशोधित करते हैं, अपडेट समय दर्ज करते हैं और स्पष्ट सुधार नोट जोड़ते हैं।' }
      ]
    }
  },
  {
    slug: 'privacy-policy',
    en: {
      title: 'Privacy Policy & DPDP Act Compliance',
      description: 'How StrataDispatch handles cookies, language preferences, reader feedback, Google AdSense notices, and India DPDP Act 2023 rights.',
      sections: [
        { h: 'Data Minimization', p: 'StrataDispatch does not require account registration to read news. Language preference (sd_lang), light/dark theme (sd_theme), and cookie consent status are stored locally in your browser.' },
        { h: 'India DPDP Act 2023 & Global Privacy Rights', p: `Under India's Digital Personal Data Protection (DPDP) Act and international privacy standards, you have the right to access, correct, or request deletion of any newsletter email or reader feedback submitted to ${BRAND.email}.` },
        { h: 'Advertising & Cookies (Google AdSense)', p: 'When enabled, third-party vendors including Google may use cookies to serve relevant, non-intrusive advertisements. Users can manage personalized ad settings via Google Ads Settings or opt out at any time.' }
      ]
    },
    hi: {
      title: 'गोपनीयता नीति और DPDP अधिनियम अनुपालन',
      description: 'StrataDispatch कुकीज़, भाषा प्राथमिकता, पाठक प्रतिक्रिया, Google AdSense और भारत DPDP अधिनियम 2023 अधिकारों की सुरक्षा कैसे करता है।',
      sections: [
        { h: 'न्यूनतम डेटा संग्रह', p: 'समाचार पढ़ने के लिए किसी पंजीकरण की आवश्यकता नहीं है। आपकी भाषा पसंद (sd_lang), थीम (sd_theme) और कुकी सहमति केवल आपके ब्राउज़र में सुरक्षित रहती है।' },
        { h: 'भारत DPDP अधिनियम 2023 अधिकार', p: `भारत के डिजिटल व्यक्तिगत डेटा संरक्षण (DPDP) अधिनियम के तहत आपको अपने न्यूज़लेटर ईमेल या पाठक प्रतिक्रिया को देखने, सुधारने या हटाने का पूरा अधिकार है। इसके लिए ${BRAND.email} पर संपर्क करें।` },
        { h: 'विज्ञापन और कुकीज़ (Google AdSense)', p: 'Google सहित तृतीय-पक्ष विज्ञापन नेटवर्क गैर-बाधाकारी विज्ञापन दिखाने के लिए कुकीज़ का उपयोग कर सकते हैं। आप किसी भी समय अपनी ब्राउज़र या Google विज्ञापन सेटिंग से इन्हें नियंत्रित कर सकते हैं।' }
      ]
    }
  },
  {
    slug: 'terms-and-disclaimer',
    en: {
      title: 'Terms of Service & Legal Disclaimer',
      description: 'Terms of use, intellectual property rules, copyright respect, and editorial disclaimers for StrataDispatch.',
      sections: [
        { h: 'Intellectual Property & Fair Attribution', p: 'Original articles, summaries, and design assets on StrataDispatch are protected by copyright. Automated summaries link back to and attribute original public sources.' },
        { h: 'General Information Disclaimer', p: 'News reports, market summaries, and policy coverage are provided for informational purposes only and do not constitute financial, medical, or legal advice.' },
        { h: 'User Conduct', p: 'Automated scraping that degrades server availability or abusive spam submissions through feedback forms are strictly prohibited.' }
      ]
    },
    hi: {
      title: 'सेवा की शर्तें और कानूनी अस्वीकरण',
      description: 'StrataDispatch के उपयोग की शर्तें, कॉपीराइट नियम और संपादकीय अस्वीकरण।',
      sections: [
        { h: 'बौद्धिक संपदा और कॉपीराइट', p: 'StrataDispatch पर प्रकाशित मौलिक लेख, सारांश और डिज़ाइन कॉपीराइट द्वारा सुरक्षित हैं। प्रत्येक रिपोर्ट मूल सार्वजनिक स्रोत को उचित श्रेय देती है।' },
        { h: 'सामान्य सूचना अस्वीकरण', p: 'समाचार रिपोर्ट, बाजार विश्लेषण और नीति कवरेज केवल सूचनात्मक उद्देश्य के लिए हैं और इन्हें वित्तीय, चिकित्सीय या कानूनी सलाह नहीं माना जाना चाहिए।' },
        { h: 'उपयोगकर्ता आचरण', p: 'सर्वर को बाधित करने वाली स्वचालित स्क्रैपिंग या फीडबैक फॉर्म में स्पैम भेजना सख्त वर्जित है।' }
      ]
    }
  }
];

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDate(iso, lang) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: lang === 'hi' ? 'Asia/Kolkata' : 'UTC'
  });
}

export function generateSvgCover(article) {
  const cat = CATEGORIES.find((c) => c.id === article.category) || CATEGORIES[0];
  const label = cat.en.toUpperCase();
  const words = article.en.title.split(' ');
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).trim().length <= 30) {
      line1 = (line1 + ' ' + w).trim();
    } else if ((line2 + ' ' + w).trim().length <= 28) {
      line2 = (line2 + ' ' + w).trim();
    } else {
      line2 = line2 + '…';
      break;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720" role="img" aria-label="${escapeHtml(article.en.title)}">
  <defs>
    <linearGradient id="g-${article.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="55%" stop-color="${cat.color}"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <pattern id="grid-${article.id}" width="64" height="64" patternUnits="userSpaceOnUse">
      <path d="M 64 0 L 0 0 0 64" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1280" height="720" fill="url(#g-${article.id})"/>
  <rect width="1280" height="720" fill="url(#grid-${article.id})"/>
  <circle cx="1060" cy="180" r="220" fill="rgba(255,255,255,0.06)"/>
  <circle cx="220" cy="590" r="170" fill="rgba(255,255,255,0.05)"/>
  <rect x="72" y="72" width="210" height="44" rx="6" fill="rgba(255,255,255,0.18)"/>
  <text x="177" y="101" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="800" letter-spacing="3">${label}</text>
  <text x="72" y="485" fill="#ffffff" font-family="Georgia, serif" font-size="46" font-weight="700">${escapeHtml(line1)}</text>
  ${line2 ? `<text x="72" y="548" fill="#ffffff" font-family="Georgia, serif" font-size="46" font-weight="700">${escapeHtml(line2)}</text>` : ''}
  <text x="72" y="625" fill="rgba(255,255,255,0.82)" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="600">STRATADISPATCH · VERIFIED DESK REPORT</text>
</svg>`;
}
