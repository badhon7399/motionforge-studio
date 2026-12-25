export type CaptionKitTexture =
  | 'kit'
  | 'cotton-paper'
  | 'parchment'
  | 'chalkboard'
  | 'carved-stone'
  | 'newsprint'
  | 'dossier-dark'
  | 'velvet-gold'
  | 'cinema-35mm';

export type CaptionKitBg =
  | 'kit'
  | 'aged-cream'
  | 'warm-ochre'
  | 'slate-green'
  | 'charcoal-ink'
  | 'deep-obsidian'
  | 'monument-slate'
  | 'archival-blue';

export interface CaptionKitSpec {
  id: string;
  nameEn: string;
  nameBn: string;
  era: string;
  sampleSmallEn: string;
  sampleMainEn: string;
  sampleSmallBn: string;
  sampleMainBn: string;
  bg: string;
  bg2: string;
  textColor: string;
  smallColor: string;
  accentColor: string;
  fontEn: string;
  fontBn: string;
  texture: Exclude<CaptionKitTexture, 'kit'>;
  style:
    | 'letterpress'
    | 'calligraphy'
    | 'manuscript'
    | 'notebook'
    | 'gazette'
    | 'verdict'
    | 'typewriter'
    | 'classified'
    | 'rubber-stamp'
    | 'carved-stone'
    | 'nawab-gold'
    | 'freedom-poster'
    | 'old-cinema'
    | 'blackboard'
    | 'wood-type';
  useCases: string;
}

export const CAPTION_KITS: CaptionKitSpec[] = [
  {
    id: 'first-press-1778',
    nameEn: 'First Press',
    nameBn: 'প্রথম ছাপা',
    era: '1778 to 1830',
    sampleSmallEn: 'Hooghly in Bengal',
    sampleMainEn: 'Printed 1778',
    sampleSmallBn: 'হুগলি, বাংলা',
    sampleMainBn: 'ছাপার অক্ষর',
    bg: '#DDD7C5',
    bg2: '#C9C0AA',
    textColor: '#1E1A16',
    smallColor: '#5B4D3F',
    accentColor: '#7A3E24',
    fontEn: '700 72px "LiberationSerifBold", Georgia, serif',
    fontBn: '700 68px "NotoSerifBengali", serif',
    texture: 'cotton-paper',
    style: 'letterpress',
    useCases: 'Early print history, colonial era titles, archival chapter cards',
  },
  {
    id: 'company-letter',
    nameEn: 'Company Letter',
    nameBn: 'কোম্পানির চিঠি',
    era: '1750 to 1850',
    sampleSmallEn: 'East India Dispatch',
    sampleMainEn: 'Terms of Peace',
    sampleSmallBn: 'ঐতিহাসিক দলিল',
    sampleMainBn: 'সন্ধির শর্ত',
    bg: '#E3DFD3',
    bg2: '#CFC8B7',
    textColor: '#2B241E',
    smallColor: '#695B4A',
    accentColor: '#8B5A2B',
    fontEn: 'italic 700 70px "LiberationSerifItalic", Georgia, serif',
    fontBn: '700 66px "NotoSerifBengali", serif',
    texture: 'cotton-paper',
    style: 'calligraphy',
    useCases: 'Treaties, diplomatic correspondence, historical quotes',
  },
  {
    id: 'manuscript-puthi',
    nameEn: 'Manuscript (Puthi)',
    nameBn: 'পুঁথি',
    era: 'Before 1800',
    sampleSmallEn: 'The Sultanate',
    sampleMainEn: 'Tales of Gaur',
    sampleSmallBn: 'প্রাচীন বাংলা',
    sampleMainBn: 'গৌড়ের কথা',
    bg: '#D5B06B',
    bg2: '#B58940',
    textColor: '#2B1B0E',
    smallColor: '#5C3918',
    accentColor: '#8A2B17',
    fontEn: '700 74px "LiberationSerifBold", Georgia, serif',
    fontBn: '700 68px "NotoSerifBengali", serif',
    texture: 'parchment',
    style: 'manuscript',
    useCases: 'Medieval chronicles, sultanate stories, folklore & heritage',
  },
  {
    id: 'poet-notebook',
    nameEn: "Poet's Notebook",
    nameBn: 'কবির খাতা',
    era: '1880 to 1940',
    sampleSmallEn: 'Personal diary',
    sampleMainEn: 'My own words',
    sampleSmallBn: 'ব্যক্তিগত দিনলিপি',
    sampleMainBn: 'আমার কথা',
    bg: '#EAE7DD',
    bg2: '#D8D4C5',
    textColor: '#1E3A6D',
    smallColor: '#4A628A',
    accentColor: '#2563EB',
    fontEn: 'italic 700 68px "LiberationSerifItalic", Georgia, serif',
    fontBn: '700 64px "NotoSerifBengali", serif',
    texture: 'cotton-paper',
    style: 'notebook',
    useCases: 'Memoirs, personal letters, literary documentaries',
  },
  {
    id: 'gazette-newsprint',
    nameEn: 'Gazette / Newsprint',
    nameBn: 'সংবাদপত্র',
    era: '1920 to 1980',
    sampleSmallEn: '15 August 1947',
    sampleMainEn: 'Bengal Divided',
    sampleSmallBn: '১৫ আগস্ট ১৯৪৭',
    sampleMainBn: 'দেশভাগ',
    bg: '#DCD8CE',
    bg2: '#C7C2B5',
    textColor: '#161616',
    smallColor: '#4A4742',
    accentColor: '#161616',
    fontEn: '700 72px "LiberationSerifBold", Georgia, serif',
    fontBn: '700 68px "NotoSerifBengali", serif',
    texture: 'newsprint',
    style: 'gazette',
    useCases: 'Breaking historical events, headline reveals, partition stories',
  },
  {
    id: 'masthead-verdict',
    nameEn: 'Masthead / Verdict',
    nameBn: 'পত্রিকার নাম',
    era: '1930 to 1970',
    sampleSmallEn: 'In the High Court',
    sampleMainEn: 'The Verdict',
    sampleSmallBn: 'আদালত',
    sampleMainBn: 'রায় ঘোষণা',
    bg: '#E2DFD7',
    bg2: '#CECAC0',
    textColor: '#18181B',
    smallColor: '#52525B',
    accentColor: '#991B1B',
    fontEn: '700 74px "LiberationSerifBold", Georgia, serif',
    fontBn: '700 70px "NotoSerifBengali", serif',
    texture: 'newsprint',
    style: 'verdict',
    useCases: 'Court rulings, tribunal chapters, official proclamations',
  },
  {
    id: 'typed-file',
    nameEn: 'Typed File',
    nameBn: 'টাইপড নথি',
    era: '1950 to 1980',
    sampleSmallEn: 'Case Dossier #409',
    sampleMainEn: 'Witness unnamed',
    sampleSmallBn: 'গোপন নথি নং ৪০৯',
    sampleMainBn: 'সাক্ষীর নাম নেই',
    bg: '#DFDDD6',
    bg2: '#CBC8BD',
    textColor: '#22211E',
    smallColor: '#57534E',
    accentColor: '#B91C1C',
    fontEn: '400 60px "SpecialElite", monospace',
    fontBn: '700 60px "NotoSansBengali", sans-serif',
    texture: 'cotton-paper',
    style: 'typewriter',
    useCases: 'Declassified intelligence, Cold War files, witness statements',
  },
  {
    id: 'classified-wire',
    nameEn: 'Classified Wire',
    nameBn: 'গোপন বার্তা',
    era: '1960 to Present',
    sampleSmallEn: 'EMERGENCY DIRECTIVE',
    sampleMainEn: 'Border Closed',
    sampleSmallBn: 'জরুরি নির্দেশনা',
    sampleMainBn: 'সীমান্ত বন্ধ',
    bg: '#1A1C20',
    bg2: '#0F1115',
    textColor: '#F3F4F6',
    smallColor: '#F59E0B',
    accentColor: '#EF4444',
    fontEn: '700 66px "JetBrainsMono", monospace',
    fontBn: '700 64px "NotoSansBengali", sans-serif',
    texture: 'dossier-dark',
    style: 'classified',
    useCases: 'Geopolitics, espionage, security briefings, modern thrillers',
  },
  {
    id: 'rubber-stamp',
    nameEn: 'Rubber Stamp',
    nameBn: 'সিলমোহর',
    era: '1950 to 1971',
    sampleSmallEn: 'OFFICIAL ACTION',
    sampleMainEn: 'REFUSED',
    sampleSmallBn: 'দাপ্তরিক আদেশ',
    sampleMainBn: 'নাকচ',
    bg: '#DCD6C6',
    bg2: '#C8C0AC',
    textColor: '#B91C1C',
    smallColor: '#7F1D1D',
    accentColor: '#B91C1C',
    fontEn: '400 78px "Anton", Impact, sans-serif',
    fontBn: '700 74px "NotoSansBengali", sans-serif',
    texture: 'cotton-paper',
    style: 'rubber-stamp',
    useCases: 'Rejections, declassification slams, censored/approved beats',
  },
  {
    id: 'carved-stone',
    nameEn: 'Carved Stone',
    nameBn: 'খোদাই পাথর',
    era: 'Memorial / Monument',
    sampleSmallEn: 'IN REMEMBRANCE',
    sampleMainEn: 'THE FALLEN',
    sampleSmallBn: 'অমর একুশে',
    sampleMainBn: 'শহীদ মিনার',
    bg: '#5B626D',
    bg2: '#3E444E',
    textColor: '#E5E7EB',
    smallColor: '#CBD5E1',
    accentColor: '#94A3B8',
    fontEn: '700 70px "LiberationSerifBold", Georgia, serif',
    fontBn: '700 66px "NotoSerifBengali", serif',
    texture: 'carved-stone',
    style: 'carved-stone',
    useCases: 'Memorials, monuments, solemn historical tributes',
  },
  {
    id: 'nawab-gold',
    nameEn: 'Nawab Gold',
    nameBn: 'স্বর্ণালি মোহর',
    era: 'Royal / Imperial',
    sampleSmallEn: 'ROYAL COURT OF BENGAL',
    sampleMainEn: 'Murshidabad',
    sampleSmallBn: 'বাংলার নবাব',
    sampleMainBn: 'সিংহাসন',
    bg: '#161419',
    bg2: '#0B090D',
    textColor: '#E8C56A',
    smallColor: '#B89545',
    accentColor: '#F5D076',
    fontEn: '700 72px "LiberationSerifBold", Georgia, serif',
    fontBn: '700 68px "NotoSerifBengali", serif',
    texture: 'velvet-gold',
    style: 'nawab-gold',
    useCases: 'Dynasties, empires, wealth & luxury documentary chapters',
  },
  {
    id: 'freedom-poster',
    nameEn: 'Freedom Poster',
    nameBn: 'মুক্তি পোস্টার',
    era: '1965 to 1975',
    sampleSmallEn: 'PEOPLE RISING',
    sampleMainEn: 'FREEDOM',
    sampleSmallBn: 'মুক্তিযুদ্ধ',
    sampleMainBn: 'স্বাধীনতা',
    bg: '#2A3548',
    bg2: '#171E2C',
    textColor: '#F8FAFC',
    smallColor: '#FBBF24',
    accentColor: '#3CF0FF',
    fontEn: '400 84px "Anton", Impact, sans-serif',
    fontBn: '700 74px "NotoSansBengali", sans-serif',
    texture: 'dossier-dark',
    style: 'freedom-poster',
    useCases: 'Movements, revolutions, bold poster statements',
  },
  {
    id: 'old-cinema',
    nameEn: 'Old Cinema',
    nameBn: 'পুরনো সিনেমা',
    era: '1950 to 1980',
    sampleSmallEn: 'A 35MM PRESENTATION',
    sampleMainEn: 'Silver Screen',
    sampleSmallBn: 'চলচ্চিত্র ইতিহাস',
    sampleMainBn: 'রুপালি পর্দা',
    bg: '#2A1D12',
    bg2: '#140D07',
    textColor: '#F3D092',
    smallColor: '#D4A359',
    accentColor: '#F59E0B',
    fontEn: 'italic 700 74px "LiberationSerifItalic", Georgia, serif',
    fontBn: '700 68px "NotoSerifBengali", serif',
    texture: 'cinema-35mm',
    style: 'old-cinema',
    useCases: 'Cinema history, vintage television, nostalgic retrospectives',
  },
  {
    id: 'blackboard-chalk',
    nameEn: 'Blackboard',
    nameBn: 'ব্ল্যাকবোর্ড',
    era: '1900 to 1990',
    sampleSmallEn: 'Total cost',
    sampleMainEn: '30 Million',
    sampleSmallBn: 'মোট ব্যয়',
    sampleMainBn: '৩ কোটি টাকা',
    bg: '#1A2D26',
    bg2: '#0F1B17',
    textColor: '#ECF2EE',
    smallColor: '#A7C4B8',
    accentColor: '#FDE68A',
    fontEn: '700 74px "LiberationSerifBold", Georgia, serif',
    fontBn: '700 68px "NotoSerifBengali", serif',
    texture: 'chalkboard',
    style: 'blackboard',
    useCases: 'Explaining sums, economics, schoolrooms, statistical reveals',
  },
  {
    id: 'wood-type-1971',
    nameEn: 'Wood Type / Date Slate',
    nameBn: 'কাঠের ছাপ',
    era: '1940 to 1975',
    sampleSmallEn: 'ARCHIVAL DATE',
    sampleMainEn: '26 March 1971',
    sampleSmallBn: 'ঐতিহাসিক দিন',
    sampleMainBn: '২৬ মার্চ ১৯৭১',
    bg: '#1E1C1A',
    bg2: '#12100E',
    textColor: '#F5EFE2',
    smallColor: '#EAB308',
    accentColor: '#EF4444',
    fontEn: '700 68px "JetBrainsMono", monospace',
    fontBn: '700 64px "NotoSansBengali", sans-serif',
    texture: 'dossier-dark',
    style: 'wood-type',
    useCases: 'Key dates, currency amounts (500 Rupees / ৫০০ টাকা), timeline anchors',
  },
];

export const CAPTION_BG_OVERRIDES: Record<Exclude<CaptionKitBg, 'kit'>, [string, string]> = {
  'aged-cream': ['#DDD7C5', '#C7BFA9'],
  'warm-ochre': ['#D5B06B', '#B08338'],
  'slate-green': ['#1A2D26', '#0E1A16'],
  'charcoal-ink': ['#1B1E24', '#0F1116'],
  'deep-obsidian': ['#121016', '#070609'],
  'monument-slate': ['#58606B', '#3A4049'],
  'archival-blue': ['#1D2C45', '#101929'],
};
