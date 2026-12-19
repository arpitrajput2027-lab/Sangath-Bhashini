export type LocalizedText = { en: string; hi: string };

export type GovernmentScheme = {
  id: string;
  title: LocalizedText;
  region: LocalizedText;
  department: LocalizedText;
  summary: LocalizedText;
  eligibility: LocalizedText;
  benefit: LocalizedText;
  documents: LocalizedText;
  application: LocalizedText;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt?: string;
};

export const governmentSchemes: GovernmentScheme[] = [
  {
    id: 'ignoaps-central',
    title: {
      en: 'Indira Gandhi National Old Age Pension Scheme (IGNOAPS)',
      hi: 'इंदिरा गांधी राष्ट्रीय वृद्धावस्था पेंशन योजना (IGNOAPS)',
    },
    region: { en: 'Central Government', hi: 'केंद्र सरकार' },
    department: {
      en: 'Ministry of Rural Development',
      hi: 'ग्रामीण विकास मंत्रालय',
    },
    summary: {
      en: 'A social security pension scheme for older adults from Below Poverty Line (BPL) households.',
      hi: 'गरीबी रेखा से नीचे (BPL) के परिवारों के वृद्ध लोगों के लिए सामाजिक सुरक्षा पेंशन योजना।',
    },
    eligibility: {
      en: 'The myScheme listing says applicants must be 60 years or older and belong to a BPL household.',
      hi: 'myScheme की सूची के अनुसार आवेदक की उम्र 60 वर्ष या उससे अधिक हो और वे BPL परिवार से हों।',
    },
    benefit: {
      en: 'The myScheme listing states ₹200 per month for ages 60–79 and ₹500 per month from age 80. State or Union Territory contributions may affect the total pension.',
      hi: 'myScheme की सूची में 60–79 वर्ष के लिए ₹200 प्रति माह और 80 वर्ष या उससे अधिक उम्र के लिए ₹500 प्रति माह बताया गया है। राज्य या केंद्र शासित प्रदेश का अतिरिक्त योगदान कुल पेंशन बदल सकता है।',
    },
    documents: {
      en: 'The listing does not provide a complete document checklist. Confirm required documents with the official source or local authority.',
      hi: 'इस सूची में ज़रूरी दस्तावेज़ों की पूरी जानकारी नहीं है। आधिकारिक स्रोत या स्थानीय कार्यालय से दस्तावेज़ों की पुष्टि करें।',
    },
    application: {
      en: 'Open the official listing to check the current application route for your area. Sangath does not submit applications.',
      hi: 'अपने क्षेत्र में आवेदन का मौजूदा तरीका जानने के लिए आधिकारिक सूची खोलें। Sangath आवेदन जमा नहीं करता।',
    },
    sourceName: 'myScheme · Ministry of Rural Development',
    sourceUrl: 'https://www.myscheme.gov.in/search/ministry/Ministry%20Of%20Rural%20Development',
  },
  {
    id: 'ignoaps-maharashtra',
    title: {
      en: 'Indira Gandhi National Old Age Pension Scheme (Maharashtra)',
      hi: 'इंदिरा गांधी राष्ट्रीय वृद्धावस्था पेंशन योजना (महाराष्ट्र)',
    },
    region: { en: 'Maharashtra', hi: 'महाराष्ट्र' },
    department: {
      en: 'Social Justice & Special Assistance Department, Government of Maharashtra',
      hi: 'सामाजिक न्याय एवं विशेष सहायता विभाग, महाराष्ट्र सरकार',
    },
    summary: {
      en: 'Maharashtra’s listing describes monthly pension support for eligible older adults from BPL households.',
      hi: 'महाराष्ट्र की सूची में पात्र BPL परिवारों के वृद्ध लोगों के लिए मासिक पेंशन सहायता बताई गई है।',
    },
    eligibility: {
      en: 'The myScheme Maharashtra listing says applicants must be 65 years or older and from a BPL household.',
      hi: 'myScheme की महाराष्ट्र सूची के अनुसार आवेदक की उम्र 65 वर्ष या उससे अधिक हो और वे BPL परिवार से हों।',
    },
    benefit: {
      en: 'The myScheme Maharashtra listing states ₹600 per month. Confirm the current payable amount with the official source.',
      hi: 'myScheme की महाराष्ट्र सूची में ₹600 प्रति माह बताया गया है। अभी मिलने वाली राशि की पुष्टि आधिकारिक स्रोत से करें।',
    },
    documents: {
      en: 'The listing does not provide a complete document checklist. Confirm required documents with the official source or local authority.',
      hi: 'इस सूची में ज़रूरी दस्तावेज़ों की पूरी जानकारी नहीं है। आधिकारिक स्रोत या स्थानीय कार्यालय से दस्तावेज़ों की पुष्टि करें।',
    },
    application: {
      en: 'Open the official listing to check the current application route for Maharashtra. Sangath does not submit applications.',
      hi: 'महाराष्ट्र में आवेदन का मौजूदा तरीका जानने के लिए आधिकारिक सूची खोलें। Sangath आवेदन जमा नहीं करता।',
    },
    sourceName: 'myScheme · Maharashtra',
    sourceUrl: 'https://www.myscheme.gov.in/search/state/Maharashtra',
  },
];
