import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __templatesDir = path.dirname(fileURLToPath(import.meta.url));
let siteConfig = { siteUrl: 'https://stratadispatch.vercel.app', gaMeasurementId: '' };
try {
  siteConfig = {
    ...siteConfig,
    ...JSON.parse(fs.readFileSync(path.resolve(__templatesDir, '..', 'data', 'site-config.json'), 'utf8'))
  };
} catch (_) {}

const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || '';
export const SITE_URL = (
  process.env.SITE_URL ||
  (vercelHost ? `https://${vercelHost.replace(/^https?:\/\//, '')}` : '') ||
  siteConfig.siteUrl ||
  'https://stratadispatch.vercel.app'
).replace(/\/+$/, '');

export const GA_MEASUREMENT_ID = (process.env.GA_MEASUREMENT_ID || siteConfig.gaMeasurementId || '').trim();
export const GOOGLE_SITE_VERIFICATION = (process.env.GOOGLE_SITE_VERIFICATION || siteConfig.googleSiteVerification || '').trim();
export const INDEXNOW_KEY = (process.env.INDEXNOW_KEY || siteConfig.indexNowKey || '4a8e9c7d2f1b4e6a9c3d8f0e2a1b5c7d').trim();
export const BRAND = {
  name: 'StrataDispatch',
  mark: 'SD',
  email: 'adityataylor1818@gmail.com',
  grievanceEmail: 'adityataylor1818@gmail.com',
  grievanceOfficer: 'Aditya Tailor (Publisher & Grievance Officer — IT Rules 2021)',
  whatsappChannel: 'https://whatsapp.com/channel/stratadispatch'
};

export const CATEGORIES = [
  { id: 'world', en: 'World', hi: 'दुनिया', color: '#1d4ed8' },
  { id: 'india', en: 'India', hi: 'भारत', color: '#b91c1c' },
  { id: 'usa', en: 'USA', hi: 'यूएसए', color: '#1e3a8a' },
  { id: 'africa', en: 'Africa', hi: 'अफ्रीका', color: '#047857' },
  { id: 'asia-pacific', en: 'Asia-Pacific', hi: 'एशिया-प्रशांत', color: '#0369a1' },
  { id: 'europe', en: 'Europe', hi: 'यूरोप', color: '#4338ca' },
  { id: 'americas', en: 'Americas', hi: 'अमेरिका', color: '#7c2d12' },
  { id: 'developing-nations', en: 'Developing Nations', hi: 'विकासशील देश', color: '#0f766e' },
  { id: 'business', en: 'Business', hi: 'व्यापार', color: '#065f46' },
  { id: 'technology', en: 'Technology', hi: 'टेक्नोलॉजी', color: '#4f46e5' },
  { id: 'sports', en: 'Sports', hi: 'खेल', color: '#b45309' },
  { id: 'science', en: 'Science', hi: 'विज्ञान', color: '#0d9488' },
  { id: 'entertainment', en: 'Entertainment', hi: 'मनोरंजन', color: '#9d174d' },
  { id: 'video', en: 'Video Reports', hi: 'वीडियो रिपोर्ट्स', color: '#dc2626' }
];

export const CATEGORY_SEO = {
  world: {
    enTitle: 'World Breaking News Today, Geopolitics & Live Global Headlines',
    enDesc: 'Live international breaking news, diplomacy, UN dispatches, and global developments updated every 15 minutes.',
    hiTitle: 'दुनिया की ताज़ा खबरें, अंतरराष्ट्रीय राजनीति और वैश्विक समाचार 24/7',
    hiDesc: 'विश्व की ताज़ा ब्रेकिंग न्यूज़, अंतरराष्ट्रीय घटनाएं और सत्यापित रिपोर्ट हर 15 मिनट में।'
  },
  india: {
    enTitle: 'India Breaking News Today, New Delhi Updates & National Headlines',
    enDesc: 'Latest breaking news from India, New Delhi policy, economy, states, and India-US relations updated 24/7.',
    hiTitle: 'भारत की ताज़ा खबरें, दिल्ली, राजनीति और राष्ट्रीय ब्रेकिंग न्यूज़',
    hiDesc: 'भारत की हर बड़ी खबर, राष्ट्रीय नीति, शहर समाचार और लाइव अपडेट 24/7।'
  },
  usa: {
    enTitle: 'USA Breaking News Today, Washington Politics & US Headlines Live',
    enDesc: 'Breaking US news today, White House & Congress updates, US economy, Supreme Court, and American national headlines.',
    hiTitle: 'अमेरिका (USA) की ताज़ा खबरें, वाशिंगटन राजनीति और मुख्य समाचार',
    hiDesc: 'यूएसए की ब्रेकिंग न्यूज़, व्हाइट हाउस अपडेट, अमेरिकी अर्थव्यवस्था और प्रमुख खबरें।'
  },
  africa: {
    enTitle: 'Africa Breaking News Today, Regional Politics & Economy Updates',
    enDesc: 'Latest news from across Africa—politics, trade, climate, technology, and verified regional dispatches.',
    hiTitle: 'अफ्रीका की ताज़ा खबरें, क्षेत्रीय राजनीति और आर्थिक समाचार',
    hiDesc: 'अफ्रीका महाद्वीप की ताज़ा खबरें, विकास और अंतरराष्ट्रीय रिपोर्ट्स।'
  },
  'asia-pacific': {
    enTitle: 'Asia-Pacific News Today, Indo-Pacific & East Asia Breaking Updates',
    enDesc: 'Breaking news across Asia-Pacific, Japan, South Korea, Southeast Asia, Australia, and regional security.',
    hiTitle: 'एशिया-प्रशांत समाचार, इंडो-पैसिफिक और पूर्वी एशिया की ताज़ा खबरें',
    hiDesc: 'एशिया-प्रशांत क्षेत्र की प्रमुख राजनीतिक, आर्थिक और सुरक्षा खबरें।'
  },
  europe: {
    enTitle: 'Europe Breaking News Today, UK & EU Politics and Economy',
    enDesc: 'Live European Union, United Kingdom, and continental Europe breaking news, security, and markets.',
    hiTitle: 'यूरोप की ताज़ा खबरें, यूके व यूरोपीय संघ (EU) के मुख्य समाचार',
    hiDesc: 'यूरोप और ब्रिटेन की ब्रेकिंग न्यूज़, राजनीति और बाजार अपडेट।'
  },
  americas: {
    enTitle: 'Americas News Today — North, Central & South America Headlines',
    enDesc: 'Breaking news from Canada, Mexico, Brazil, Latin America, and Western Hemisphere affairs.',
    hiTitle: 'अमेरिकी महाद्वीप समाचार — कनाडा और लैटिन अमेरिका की ताज़ा खबरें',
    hiDesc: 'उत्तर और दक्षिण अमेरिका से जुड़े प्रमुख समाचार और विश्लेषण।'
  },
  'developing-nations': {
    enTitle: 'Developing Nations & Global South News, UN Aid & Economy',
    enDesc: 'Verified coverage of emerging economies, UN humanitarian dispatches, climate resilience, and global south development.',
    hiTitle: 'विकासशील देशों के समाचार, संयुक्त राष्ट्र रिपोर्ट और वैश्विक विकास',
    hiDesc: 'उभरती अर्थव्यवस्थाओं, जलवायु और संयुक्त राष्ट्र की ताज़ा रिपोर्ट्स।'
  },
  business: {
    enTitle: 'Business & Wall Street News Today, Global Markets & Economy Live',
    enDesc: 'Real-time US and global stock markets, central banks, inflation, startups, and corporate earnings news.',
    hiTitle: 'व्यापार, शेयर बाज़ार, वॉल स्ट्रीट और वैश्विक अर्थव्यवस्था की ताज़ा खबरें',
    hiDesc: 'बाज़ार, मुद्रास्फीति, केंद्रीय बैंक नीतियां और कॉर्पोरेट समाचार।'
  },
  technology: {
    enTitle: 'AI & Technology News Today, Silicon Valley & Cybersecurity Updates',
    enDesc: 'Latest artificial intelligence breakthroughs, US big tech, semiconductors, startups, and cybersecurity alerts.',
    hiTitle: 'टेक्नोलॉजी और AI समाचार, सिलिकॉन वैली व साइबर सुरक्षा अपडेट',
    hiDesc: 'आर्टिफिशियल इंटेलिजेंस, स्मार्टफोन, सेमीकंडक्टर और टेक दुनिया की खबरें।'
  },
  sports: {
    enTitle: 'Sports Breaking News Today — NBA, NFL, Cricket & Global Athletics',
    enDesc: 'Live US and global sports scores, NBA/NFL highlights, international cricket, football, and tournament news.',
    hiTitle: 'खेल समाचार — क्रिकेट, NBA, फुटबॉल और अंतरराष्ट्रीय टूर्नामेंट अपडेट',
    hiDesc: 'क्रिकेट, बास्केटबॉल, फुटबॉल और विश्व खेल जगत की ताज़ा खबरें।'
  },
  science: {
    enTitle: 'Science, NASA Space & Climate News Today — Latest Discoveries',
    enDesc: 'NASA missions, space exploration, climate research, physics, and medical breakthroughs updated daily.',
    hiTitle: 'विज्ञान, NASA अंतरिक्ष मिशन और जलवायु अनुसंधान की ताज़ा खबरें',
    hiDesc: 'अंतरिक्ष खोज, मौसम विज्ञान और नई वैज्ञानिक उपलब्धियां।'
  },
  entertainment: {
    enTitle: 'Entertainment, Film & Global Culture News Today',
    enDesc: 'Breaking entertainment headlines, cinema, streaming releases, music, and cultural awards worldwide.',
    hiTitle: 'मनोरंजन, सिनेमा, स्ट्रीमिंग और कला-संस्कृति की ताज़ा खबरें',
    hiDesc: 'फिल्म, संगीत, ओटीटी और वैश्विक मनोरंजन जगत के मुख्य समाचार।'
  },
  video: {
    enTitle: 'Breaking News Video Reports & Official Broadcasts 24/7',
    enDesc: 'Watch verified breaking news video reports from BBC News, DW News, NBC News, Al Jazeera, and France 24.',
    hiTitle: 'ब्रेकिंग न्यूज़ वीडियो रिपोर्ट्स और आधिकारिक प्रसारण 24/7',
    hiDesc: 'प्रमुख अंतरराष्ट्रीय चैनलों की सत्यापित वीडियो समाचार रिपोर्ट्स देखें।'
  }
};

export const UI = {
  en: {
    langName: 'Global English',
    editionBadge: 'Global Edition',
    topStories: 'Top Stories',
    breaking: 'Breaking',
    liveWire: 'Latest Wire',
    keyTakeaways: 'Key Takeaways',
    readMore: 'More in',
    allStoriesIn: 'All Stories in',
    moreFromNetwork: 'More Verified Reports Across the Network',
    videoDesk: 'Video Reports & Broadcasts',
    regionsDesk: 'USA, Tier-1 Powers & Global Regions',
    usaDesk: 'USA & Tier-1 Western Powers',
    businessTechDesk: 'Business & Technology',
    scienceSportsDesk: 'Science, Environment & Sports',
    mostRead: 'Most Read',
    archiveTitle: 'Continuous Global News Archive',
    loadMore: 'Load More Stories',
    minRead: 'min read',
    published: 'Published',
    updated: 'Updated',
    source: 'Source',
    watchYoutube: 'Watch Original Broadcast on YouTube ↗',
    openProofReport: 'View Verified Original Report ↗',
    factCheckTitle: 'Fact-Check & Source Proof',
    factCheckBadge: 'Verified Against Primary Source',
    platformLabel: 'Feed Network',
    proofLabel: 'Original Proof Link',
    verifiedAtLabel: 'Last Verified',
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
    searchPlaceholder: 'Search news, countries, or topics...',
    searchBtn: 'Search',
    searchPageTitle: 'Search News Archive',
    adNotice: 'Advertisement · Non-Intrusive AdSense Ready Slot',
    cookieText: 'We use essential cookies and privacy-safe analytics (DPDP Act 2023 compliant) to remember your language and theme preference.',
    cookieBtn: 'Accept & Continue',
    geoBanner: 'Global & US Edition · Independent 24/7 Newsroom',
    liveToast: 'New breaking updates published — Reload feed',
    footerDesc: 'Independent 24/7 global and Indian breaking journalism engineered for speed, fact verification, and crystal-clear readability on mobile and desktop.',
    sectionsTitle: 'News Desks & Regions',
    complianceTitle: 'About & Legal',
    distributionTitle: '24/7 Feeds & Channels',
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
    allStoriesIn: 'सभी खबरें:',
    moreFromNetwork: 'नेटवर्क की अन्य सत्यापित रिपोर्ट्स',
    videoDesk: 'वीडियो रिपोर्ट्स और प्रसारण',
    regionsDesk: 'यूएसए, प्रमुख देश और विश्व क्षेत्र',
    usaDesk: 'यूएसए और प्रमुख पश्चिमी देश',
    businessTechDesk: 'व्यापार और टेक्नोलॉजी',
    scienceSportsDesk: 'विज्ञान, पर्यावरण और खेल',
    mostRead: 'सबसे अधिक पढ़ी गई',
    archiveTitle: 'निरंतर वैश्विक समाचार संग्रह',
    loadMore: 'और खबरें लोड करें',
    minRead: 'मिनट पढ़ें',
    published: 'प्रकाशित',
    updated: 'अपडेट',
    source: 'स्रोत',
    watchYoutube: 'YouTube पर मूल प्रसारण देखें ↗',
    openProofReport: 'मूल सत्यापित रिपोर्ट पढ़ें ↗',
    factCheckTitle: 'फैक्ट-चेक और मूल स्रोत प्रमाण',
    factCheckBadge: 'प्राथमिक स्रोत से सत्यापित',
    platformLabel: 'फ़ीड नेटवर्क',
    proofLabel: 'मूल प्रमाण लिंक',
    verifiedAtLabel: 'अंतिम सत्यापन',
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
    searchPlaceholder: 'खबरें, देश या विषय खोजें...',
    searchBtn: 'खोजें',
    searchPageTitle: 'समाचार संग्रह खोजें',
    adNotice: 'विज्ञापन · स्वच्छ एवं गैर-बाधाकारी AdSense स्लॉट',
    cookieText: 'हम आपकी भाषा और थीम पसंद सहेजने के लिए आवश्यक कुकीज़ (DPDP अधिनियम 2023 के अनुरूप) का उपयोग करते हैं।',
    cookieBtn: 'स्वीकार करें',
    geoBanner: 'हिन्दी संस्करण · स्वतंत्र 24/7 समाचार कक्ष',
    liveToast: 'नई ब्रेकिंग खबरें उपलब्ध हैं — पेज रिफ्रेश करें',
    footerDesc: 'मोबाइल और डेस्कटॉप पर तेज़, तथ्य-जांचित और स्पष्ट पठनीयता के लिए निर्मित स्वतंत्र 24/7 वैश्विक और भारतीय समाचार मंच।',
    sectionsTitle: 'समाचार विभाग व क्षेत्र',
    complianceTitle: 'परिचय व कानूनी नीति',
    distributionTitle: '24/7 फीड्स व चैनल',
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
        { h: 'Our Mission & Curation Model', p: 'StrataDispatch is a curated bilingual (Global English and Indian Hindi) news aggregation and summarization portal. We monitor public RSS wires, official YouTube news broadcasts, and UN dispatches, providing concise summaries with direct links back to each primary source under human publisher oversight (Aditya Tailor).' },
        { h: 'Multi-Source 24/7 Monitoring', p: 'Our automated desks monitor verified global RSS wires, official YouTube news broadcasts, UN dispatches, and public social updates continuously every 30 minutes.' },
        { h: 'Zero-Clutter Reading Promise', p: 'Unlike ad-heavy portals that block headlines on mobile screens, StrataDispatch enforces strict layout budgets so readers reach the story immediately.' }
      ]
    },
    hi: {
      title: 'StrataDispatch के बारे में',
      description: 'StrataDispatch के वैश्विक संपादकीय मिशन, द्विभाषी पत्रकारिता मानकों और स्वतंत्र न्यूज़ रूम के बारे में जानें।',
      sections: [
        { h: 'हमारा उद्देश्य', p: 'StrataDispatch एक स्वतंत्र 24/7 डिजिटल न्यूज़ रूम है जो वैश्विक अंग्रेजी और भारतीय हिंदी में सत्यापित और स्पष्ट पत्रकारिता प्रदान करता है। हम भारत, प्रमुख वैश्विक शक्तियों, अफ्रीका, एशिया-प्रशांत, यूरोप, अमेरिका और विकासशील देशों को कवर करते हैं।' },
        { h: '24/7 बहु-स्रोत निगरानी', p: 'हमारा स्वचालित डेस्क हर 30 मिनट में सत्यापित वैश्विक RSS वायर, आधिकारिक YouTube समाचार प्रसारण, संयुक्त राष्ट्र रिपोर्ट और सार्वजनिक सोशल अपडेट की निगरानी करता है।' },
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
        { h: 'Brand Campaigns, Advertising & Partnerships', p: `For brand campaigns, sponsorships, advertising inquiries, RSS syndication, or media partnerships, email ${BRAND.email} with "Brand Campaign" or "Partnership" in the subject line.` }
      ]
    },
    hi: {
      title: 'संपर्क करें और शिकायत निवारण',
      description: 'StrataDispatch न्यूज़ रूम से संपर्क करें, समाचार सुझाव भेजें या IT नियम 2021 शिकायत अधिकारी से जुड़ें।',
      sections: [
        { h: 'संपादकीय डेस्क और सुधार', p: `समाचार सुझाव, प्रेस विज्ञप्ति या तथ्यात्मक सुधार के लिए ${BRAND.email} पर ईमेल करें। हम 24 घंटे के भीतर प्रत्येक सत्यापन योग्य सुधार की समीक्षा करते हैं।` },
        { h: 'भारत IT नियम 2021 — शिकायत अधिकारी', p: `भारत के सूचना प्रौद्योगिकी नियम 2021 के अनुपालन में, पाठक किसी भी औपचारिक शिकायत के लिए ${BRAND.grievanceOfficer} को ${BRAND.grievanceEmail} पर लिख सकते हैं। शिकायत की पावती 24 घंटे में और निवारण 15 दिनों के भीतर किया जाता है।` },
        { h: 'ब्रांड कैंपेन, विज्ञापन और साझेदारी', p: `ब्रांड कैंपेन, स्पॉन्सरशिप, विज्ञापन या मीडिया साझेदारी के लिए विषय में "Brand Campaign" लिखकर ${BRAND.email} पर संपर्क करें।` }
      ]
    }
  },
  {
    slug: 'editorial-policy',
    en: {
      title: 'Editorial Policy, Fact-Checking & Corrections',
      description: 'Read StrataDispatch editorial ethics, multi-source verification workflow, AI assistance disclosure, and transparent corrections policy.',
      sections: [
        { h: 'Verification, Sourcing & Human Oversight', p: 'Every summary on StrataDispatch attributes its primary source (official filings, YouTube broadcasts, or public RSS wires) and links directly to the original report. Automated ingestion is overseen by the publisher, and readers can report factual or attribution issues anytime via adityataylor1818@gmail.com.' },
        { h: 'AI-Assisted Translation & Summarization Transparency', p: 'StrataDispatch uses automated ingestion and bilingual summarization pipelines to accelerate breaking coverage across English and Hindi. All automated drafts follow strict anti-hallucination fact-retention rules.' },
        { h: 'Corrections Policy', p: 'When an error is identified, we update the article promptly, update its modification timestamp, and append an explicit correction note explaining what changed.' }
      ]
    },
    hi: {
      title: 'संपादकीय नीति, फैक्ट-चेकिंग और सुधार नीति',
      description: 'StrataDispatch की संपादकीय नैतिकता, बहु-स्रोत सत्यापन प्रक्रिया और पारदर्शी सुधार नीति पढ़ें।',
      sections: [
        { h: 'सत्यापन और स्रोत श्रेय', p: 'StrataDispatch पर प्रकाशित प्रत्येक रिपोर्ट प्राथमिक आधिकारिक दस्तावेजों, YouTube प्रसारण या विश्वसनीय सार्वजनिक फीड से तथ्यों, नामों, तिथियों और उद्धरणों को सुरक्षित रखती है और मूल स्रोत प्रमाण लिंक देती है।' },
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
        { h: '100% On-Device Data Storage (Zero Server PII)', p: 'StrataDispatch stores zero visitor personal data on our servers or databases. Your language preference (sd_lang), theme (sd_theme_mode), font size, cookie consent (sd_cookie_ok), and article reactions remain exclusively on your own device (browser localStorage).' },
        { h: 'India DPDP Act 2023 Compliance & Consent', p: `Under India's Digital Personal Data Protection (DPDP) Act 2023, analytics cookies remain denied by default until you click "Accept & Continue". Data Fiduciary contact: ${BRAND.grievanceOfficer} (${BRAND.email}). You can withdraw consent or erase all on-device data anytime via Settings → Delete My On-Device Data.` },
        { h: 'Children’s Privacy & Cross-Border Notice', p: 'StrataDispatch does not knowingly collect personal data from children under 18 (India DPDP) or under 13 (US COPPA). Any third-party embed (such as YouTube nocookie player or Google Analytics after consent) operates under its respective privacy terms.' }
      ]
    },
    hi: {
      title: 'गोपनीयता नीति और DPDP अधिनियम अनुपालन',
      description: 'StrataDispatch कुकीज़, भाषा प्राथमिकता, पाठक प्रतिक्रिया, Google AdSense और भारत DPDP अधिनियम 2023 अधिकारों की सुरक्षा कैसे करता है।',
      sections: [
        { h: 'न्यूनतम व 100% ऑन-डिवाइस डेटा (Zero Server PII)', p: 'StrataDispatch आपके सर्वर या डेटाबेस पर पाठकों का कोई भी व्यक्तिगत डेटा सेव नहीं करता। आपकी भाषा पसंद (sd_lang), थीम, फ़ॉन्ट आकार, कुकी सहमति और प्रतिक्रियाएं केवल आपके अपने डिवाइस (ब्राउज़र localStorage) पर सुरक्षित रहती हैं।' },
        { h: 'भारत DPDP अधिनियम 2023 अनुपालन और सहमति', p: `भारत के डिजिटल व्यक्तिगत डेटा संरक्षण (DPDP) अधिनियम 2023 के अनुसार, जब तक आप कुकी बैनर पर "स्वीकार करें" नहीं दबाते, Analytics कुकीज़ बंद रहती हैं। डेटा फिड्यूशियरी संपर्क: ${BRAND.grievanceOfficer} (${BRAND.email})। आप Settings → मेरा लोकल डेटा हटाएं से कभी भी पूरा डेटा मिटा सकते हैं।` },
        { h: 'बच्चों की गोपनीयता और तृतीय-पक्ष सेवाएं', p: 'हम 18 वर्ष से कम उम्र के बच्चों से जानबूझकर कोई व्यक्तिगत डेटा एकत्र नहीं करते। सहमति के बाद चलने वाला Google Analytics और YouTube nocookie प्लेयर अपनी संबंधित नीतियों के अंतर्गत कार्य करते हैं।' }
      ]
    }
  },
  {
    slug: 'terms-and-disclaimer',
    en: {
      title: 'Terms of Service & Legal Disclaimer',
      description: 'Terms of use, intellectual property rules, copyright respect, and editorial disclaimers for StrataDispatch.',
      sections: [
        { h: 'Intellectual Property, Fair Attribution & DMCA Safe-Harbor Policy', p: `StrataDispatch publishes concise curated summaries and bilingual translations with direct attribution links to original public sources. If you are a copyright owner and believe any summary or thumbnail infringes your rights, email ${BRAND.email} with: (1) identification of the copyrighted work, (2) the exact StrataDispatch URL, (3) your contact details, and (4) a good-faith authorization statement. Verified takedown requests are reviewed and removed within 24 hours, with counter-notice and repeat-infringer logs maintained.` },
        { h: 'General Information Disclaimer', p: 'News reports, market summaries, and policy coverage are provided for informational purposes only and do not constitute financial, medical, or legal advice.' },
        { h: 'User Conduct', p: 'Automated scraping that degrades server availability or abusive spam submissions through feedback forms are strictly prohibited.' }
      ]
    },
    hi: {
      title: 'सेवा की शर्तें और कानूनी अस्वीकरण',
      description: 'StrataDispatch के उपयोग की शर्तें, कॉपीराइट नियम और संपादकीय अस्वीकरण।',
      sections: [
        { h: 'बौद्धिक संपदा, कॉपीराइट और DMCA सूचना', p: `StrataDispatch पर प्रकाशित मौलिक लेख, सारांश और डिज़ाइन कॉपीराइट द्वारा सुरक्षित हैं। प्रत्येक रिपोर्ट मूल सार्वजनिक स्रोत को उचित श्रेय और लिंक देती है। किसी भी कॉपीराइट या DMCA अनुरोध के लिए ${BRAND.email} पर ईमेल करें।` },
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

export function slugifyTag(tag = '') {
  return String(tag)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'news';
}

export function generateSvgFallback(label = 'NEWS') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720" role="img" aria-label="${escapeHtml(label)}">
  <defs>
    <linearGradient id="g-fb" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#g-fb)"/>
  <text x="640" y="370" text-anchor="middle" fill="#e2e8f0" font-family="system-ui, -apple-system, sans-serif" font-size="38" font-weight="800" letter-spacing="4">STRATADISPATCH · ${escapeHtml(label.toUpperCase())}</text>
</svg>`;
}
