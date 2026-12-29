import type { ThemeId, ThemeOption } from '../types/print';

export interface PosterPreset {
  id: string;
  label: string;
  headlineTop: string;
  badgeText: string;
  headlineBottom: string;
  tagline: string;
  description: string;
  eventDate: string;
  schoolName: string;
  eventTime: string;
  infoLabel: string;
  contactInfo: string;
}

export const EVENT_PRESETS: PosterPreset[] = [
  {
    id: 'first-day',
    label: 'First Day',
    headlineTop: 'BACK',
    badgeText: 'TO',
    headlineBottom: 'SCHOOL',
    tagline: 'GET READY FOR A FRESH START!',
    description:
      'New adventures, new friends, and endless learning opportunities await!',
    eventDate: 'SEP 02',
    schoolName: 'OAKRIDGE ELEMENTARY SCHOOL',
    eventTime: '9:00 AM',
    infoLabel: 'More information:',
    contactInfo: 'www.oakridge-school.edu',
  },
  {
    id: 'open-house',
    label: 'Open House',
    headlineTop: 'OPEN',
    badgeText: 'OUR',
    headlineBottom: 'HOUSE',
    tagline: 'MEET THE TEACHERS & EXPLORE!',
    description:
      'Tour classrooms, preview the year ahead, and connect with our school families.',
    eventDate: 'SEP 12',
    schoolName: 'OAKRIDGE ELEMENTARY SCHOOL',
    eventTime: '6:00 PM',
    infoLabel: 'RSVP & details:',
    contactInfo: 'www.oakridge-school.edu/open-house',
  },
  {
    id: 'orientation',
    label: 'Orientation',
    headlineTop: 'WELCOME',
    badgeText: 'TO',
    headlineBottom: 'CAMPUS',
    tagline: 'NEW STUDENT ORIENTATION DAY',
    description:
      'Pick up class schedules, tour the halls, and start the semester with confidence!',
    eventDate: 'AUG 28',
    schoolName: 'MAPLEWOOD MIDDLE SCHOOL',
    eventTime: '10:00 AM',
    infoLabel: 'Questions? Contact:',
    contactInfo: 'office@maplewood-school.edu',
  },
  {
    id: 'supply-drop',
    label: 'Supply Drop',
    headlineTop: 'SUPPLY',
    badgeText: 'DAY',
    headlineBottom: 'DROP-OFF',
    tagline: 'UNPACK EARLY & SAY HELLO!',
    description:
      'Bring your classroom supplies, find your desk, and greet your homeroom teacher.',
    eventDate: 'AUG 29',
    schoolName: 'SUNNYSIDE ELEMENTARY',
    eventTime: '2:00 PM',
    infoLabel: 'Supply checklist:',
    contactInfo: 'www.sunnyside-elem.edu/lists',
  },
];

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black & white line-art poster for low-ink printing',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#1E293B]', 'bg-[#94A3B8]'],
  },
  {
    id: 'classroom-sky',
    name: 'Classroom Sky',
    description: 'Sky blue, sunny yellow & coral full-color poster',
    isPro: true,
    swatchClasses: ['bg-[#5CC5F2]', 'bg-[#F8B61B]', 'bg-[#C95742]'],
  },
  {
    id: 'chalkboard-classic',
    name: 'Chalkboard Classic',
    description: 'Deep green slate board with bright chalk accents',
    isPro: true,
    swatchClasses: ['bg-[#22332C]', 'bg-[#F4D35E]', 'bg-[#E57A65]'],
  },
  {
    id: 'warm-notebook',
    name: 'Warm Notebook',
    description: 'Cream graph paper with navy, ochre & terracotta tones',
    isPro: true,
    swatchClasses: ['bg-[#FAF4E8]', 'bg-[#23476A]', 'bg-[#E59A24]'],
  },
];

export interface PosterThemePalette {
  isLineArt: boolean;
  pageFill: string;
  gridStroke: string;
  headlineTopFill: string;
  headlineTopStroke: string;
  headlineTopShadow: string;
  headlineBottomFill: string;
  headlineBottomStroke: string;
  headlineBottomShadow: string;
  badgeFill: string;
  badgeStroke: string;
  badgeTextFill: string;
  taglineFill: string;
  descriptionFill: string;
  pillLeftFill: string;
  pillLeftText: string;
  pillCenterFill: string;
  pillCenterText: string;
  pillRightFill: string;
  pillRightText: string;
  pillStroke: string;
  infoLabelFill: string;
  contactFill: string;
  // Floating doodles
  planeLight: string;
  planeDark: string;
  planeStroke: string;
  trailStroke: string;
  starburstStroke: string;
  swirlStroke: string;
  miniPencilBody: string;
  miniPencilStripe: string;
  miniPencilWood: string;
  miniPencilEraser: string;
  miniPencilFerrule: string;
  miniPencilTip: string;
  miniPencilTrail: string;
  // Bottom scene
  cloudBackFill: string;
  cloudMidFill: string;
  cloudFrontFill: string;
  cloudStroke: string;
  puffFill: string;
  starFill: string;
  starStroke: string;
  bigPencilTop: string;
  bigPencilMid: string;
  bigPencilBottom: string;
  bigPencilWood: string;
  bigPencilTip: string;
  bigPencilEraser: string;
  bigPencilFerrule: string;
  bigPencilStroke: string;
  // Characters
  girlSkin: string;
  girlHair: string;
  girlShirt: string;
  girlSkirt: string;
  girlBag: string;
  girlShoe: string;
  boySkin: string;
  boyHair: string;
  boyShirt: string;
  boyPants: string;
  boyBag: string;
  boyShoe: string;
  kidInk: string;
  cheekFill: string;
  mouthFill: string;
  // Clock & notebooks
  clockBody: string;
  clockFace: string;
  clockRim: string;
  clockBell: string;
  clockHands: string;
  clockInk: string;
  notebookBack: string;
  notebookFront: string;
  notebookLabel: string;
  notebookSpiral: string;
  notebookInk: string;
  // Typography
  displayFont: string;
  bodyFont: string;
  metaFont: string;
  watermarkFill: string;
}

export const POSTER_THEMES: Record<ThemeId, PosterThemePalette> = {
  'ink-saver': {
    isLineArt: true,
    pageFill: '#FFFFFF',
    gridStroke: '#E8EDF2',
    headlineTopFill: '#FFFFFF',
    headlineTopStroke: '#18181B',
    headlineTopShadow: '#18181B',
    headlineBottomFill: '#F1F5F9',
    headlineBottomStroke: '#18181B',
    headlineBottomShadow: '#18181B',
    badgeFill: '#18181B',
    badgeStroke: '#18181B',
    badgeTextFill: '#FFFFFF',
    taglineFill: '#18181B',
    descriptionFill: '#334155',
    pillLeftFill: '#18181B',
    pillLeftText: '#FFFFFF',
    pillCenterFill: '#FFFFFF',
    pillCenterText: '#18181B',
    pillRightFill: '#F1F5F9',
    pillRightText: '#18181B',
    pillStroke: '#18181B',
    infoLabelFill: '#334155',
    contactFill: '#18181B',
    planeLight: '#FFFFFF',
    planeDark: '#CBD5E1',
    planeStroke: '#18181B',
    trailStroke: '#64748B',
    starburstStroke: '#334155',
    swirlStroke: '#475569',
    miniPencilBody: '#FFFFFF',
    miniPencilStripe: '#CBD5E1',
    miniPencilWood: '#F8FAFC',
    miniPencilEraser: '#E2E8F0',
    miniPencilFerrule: '#CBD5E1',
    miniPencilTip: '#18181B',
    miniPencilTrail: '#64748B',
    cloudBackFill: '#F1F5F9',
    cloudMidFill: '#FFFFFF',
    cloudFrontFill: '#FFFFFF',
    cloudStroke: '#475569',
    puffFill: '#F8FAFC',
    starFill: '#FFFFFF',
    starStroke: '#18181B',
    bigPencilTop: '#FFFFFF',
    bigPencilMid: '#F8FAFC',
    bigPencilBottom: '#E2E8F0',
    bigPencilWood: '#FFFFFF',
    bigPencilTip: '#18181B',
    bigPencilEraser: '#CBD5E1',
    bigPencilFerrule: '#E2E8F0',
    bigPencilStroke: '#18181B',
    girlSkin: '#FFFFFF',
    girlHair: '#334155',
    girlShirt: '#E2E8F0',
    girlSkirt: '#FFFFFF',
    girlBag: '#CBD5E1',
    girlShoe: '#334155',
    boySkin: '#F1F5F9',
    boyHair: '#1E293B',
    boyShirt: '#FFFFFF',
    boyPants: '#475569',
    boyBag: '#E2E8F0',
    boyShoe: '#334155',
    kidInk: '#18181B',
    cheekFill: '#CBD5E1',
    mouthFill: '#18181B',
    clockBody: '#FFFFFF',
    clockFace: '#FFFFFF',
    clockRim: '#E2E8F0',
    clockBell: '#CBD5E1',
    clockHands: '#18181B',
    clockInk: '#18181B',
    notebookBack: '#E2E8F0',
    notebookFront: '#FFFFFF',
    notebookLabel: '#F1F5F9',
    notebookSpiral: '#18181B',
    notebookInk: '#18181B',
    displayFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
    watermarkFill: '#7B8694',
  },
  'classroom-sky': {
    isLineArt: false,
    pageFill: '#FBFDFE',
    gridStroke: '#EAF1F6',
    headlineTopFill: '#5CC5F2',
    headlineTopStroke: '#1C2430',
    headlineTopShadow: '#161D27',
    headlineBottomFill: '#F8B61B',
    headlineBottomStroke: '#1C2430',
    headlineBottomShadow: '#161D27',
    badgeFill: '#C95742',
    badgeStroke: '#A74330',
    badgeTextFill: '#FFFFFF',
    taglineFill: '#24292F',
    descriptionFill: '#3B4450',
    pillLeftFill: '#C95742',
    pillLeftText: '#FFFFFF',
    pillCenterFill: '#64C8F2',
    pillCenterText: '#1A2430',
    pillRightFill: '#F8B61B',
    pillRightText: '#1A2430',
    pillStroke: '#1E242B',
    infoLabelFill: '#3B4450',
    contactFill: '#1F2937',
    planeLight: '#76D0F7',
    planeDark: '#3FA4D6',
    planeStroke: '#1E242B',
    trailStroke: '#64748B',
    starburstStroke: '#F8B61B',
    swirlStroke: '#ED7BA3',
    miniPencilBody: '#F8B61B',
    miniPencilStripe: '#E39A0F',
    miniPencilWood: '#F5D3A8',
    miniPencilEraser: '#F07FA5',
    miniPencilFerrule: '#CBD5E1',
    miniPencilTip: '#2B303A',
    miniPencilTrail: '#F4C578',
    cloudBackFill: '#4FAFE3',
    cloudMidFill: '#6BC9F4',
    cloudFrontFill: '#83D4F8',
    cloudStroke: '#4FAFE3',
    puffFill: '#C8ECFC',
    starFill: '#FBC22C',
    starStroke: '#E39A0F',
    bigPencilTop: '#FCD14D',
    bigPencilMid: '#F8B61B',
    bigPencilBottom: '#E09714',
    bigPencilWood: '#F4D5B0',
    bigPencilTip: '#23272F',
    bigPencilEraser: '#D3523D',
    bigPencilFerrule: '#C9D2DB',
    bigPencilStroke: '#B57410',
    girlSkin: '#FDE0C8',
    girlHair: '#5B3726',
    girlShirt: '#D6453A',
    girlSkirt: '#F6E8CF',
    girlBag: '#4BAEE3',
    girlShoe: '#D6453A',
    boySkin: '#B6764E',
    boyHair: '#2C2627',
    boyShirt: '#4BAEE3',
    boyPants: '#283C54',
    boyBag: '#F9C332',
    boyShoe: '#3A82C4',
    kidInk: '#2B2524',
    cheekFill: '#F5A598',
    mouthFill: '#9A2E2A',
    clockBody: '#F9C42B',
    clockFace: '#FFFDF7',
    clockRim: '#F7B41A',
    clockBell: '#59B7E7',
    clockHands: '#F2A914',
    clockInk: '#253242',
    notebookBack: '#F8B61B',
    notebookFront: '#EE8595',
    notebookLabel: '#F9F0DB',
    notebookSpiral: '#2D3748',
    notebookInk: '#2D3748',
    displayFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
    watermarkFill: '#7B8694',
  },
  'chalkboard-classic': {
    isLineArt: false,
    pageFill: '#22332C',
    gridStroke: '#2E433A',
    headlineTopFill: '#9EDAF4',
    headlineTopStroke: '#F7FBF8',
    headlineTopShadow: '#131E1A',
    headlineBottomFill: '#F5D35E',
    headlineBottomStroke: '#FFFDF5',
    headlineBottomShadow: '#131E1A',
    badgeFill: '#E2725B',
    badgeStroke: '#F9D6CE',
    badgeTextFill: '#FFFFFF',
    taglineFill: '#F6F9F6',
    descriptionFill: '#D4E1DA',
    pillLeftFill: '#E2725B',
    pillLeftText: '#FFFFFF',
    pillCenterFill: '#2E453B',
    pillCenterText: '#F8FAF8',
    pillRightFill: '#F5D35E',
    pillRightText: '#1A2722',
    pillStroke: '#D8E5DE',
    infoLabelFill: '#C9D8D0',
    contactFill: '#F6F9F6',
    planeLight: '#A8DFF5',
    planeDark: '#6BAFD0',
    planeStroke: '#F1F7F4',
    trailStroke: '#9BB4A8',
    starburstStroke: '#F5D35E',
    swirlStroke: '#F29BB5',
    miniPencilBody: '#F5D35E',
    miniPencilStripe: '#D9B13D',
    miniPencilWood: '#F2D8B7',
    miniPencilEraser: '#F29BB5',
    miniPencilFerrule: '#CBD5E1',
    miniPencilTip: '#F8FAF8',
    miniPencilTrail: '#DCE7E1',
    cloudBackFill: '#2A4037',
    cloudMidFill: '#344E43',
    cloudFrontFill: '#3E5B4F',
    cloudStroke: '#6D8D7F',
    puffFill: '#4B6B5E',
    starFill: '#F5D35E',
    starStroke: '#FFF8D6',
    bigPencilTop: '#F9E184',
    bigPencilMid: '#F5D35E',
    bigPencilBottom: '#D6AE3B',
    bigPencilWood: '#F2D9B8',
    bigPencilTip: '#1A2621',
    bigPencilEraser: '#E2725B',
    bigPencilFerrule: '#D1DCD6',
    bigPencilStroke: '#F3F7F4',
    girlSkin: '#FCE2CC',
    girlHair: '#4E3022',
    girlShirt: '#E2725B',
    girlSkirt: '#F5ECDA',
    girlBag: '#8ACCEB',
    girlShoe: '#E2725B',
    boySkin: '#BC7C53',
    boyHair: '#1D1A1B',
    boyShirt: '#8ACCEB',
    boyPants: '#23364C',
    boyBag: '#F5D35E',
    boyShoe: '#6FB5DB',
    kidInk: '#1A2420',
    cheekFill: '#F2A39A',
    mouthFill: '#9A2E2A',
    clockBody: '#F5D35E',
    clockFace: '#F9FBF8',
    clockRim: '#E0B940',
    clockBell: '#8ACCEB',
    clockHands: '#D69A22',
    clockInk: '#18241F',
    notebookBack: '#F5D35E',
    notebookFront: '#EB8F9F',
    notebookLabel: '#F9F5E8',
    notebookSpiral: '#E5EFEA',
    notebookInk: '#18241F',
    displayFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
    watermarkFill: '#9BB4A8',
  },
  'warm-notebook': {
    isLineArt: false,
    pageFill: '#FAF4E8',
    gridStroke: '#EAE0CC',
    headlineTopFill: '#274C70',
    headlineTopStroke: '#1A3046',
    headlineTopShadow: '#D9CBB0',
    headlineBottomFill: '#E59A24',
    headlineBottomStroke: '#2B241E',
    headlineBottomShadow: '#2B241E',
    badgeFill: '#C45B3E',
    badgeStroke: '#8F3C26',
    badgeTextFill: '#FFFDF8',
    taglineFill: '#233547',
    descriptionFill: '#4C433B',
    pillLeftFill: '#C45B3E',
    pillLeftText: '#FFFDF8',
    pillCenterFill: '#274C70',
    pillCenterText: '#FFFDF8',
    pillRightFill: '#E59A24',
    pillRightText: '#231D17',
    pillStroke: '#231D17',
    infoLabelFill: '#5C5147',
    contactFill: '#233547',
    planeLight: '#73A2BD',
    planeDark: '#48748E',
    planeStroke: '#233547',
    trailStroke: '#8A7B68',
    starburstStroke: '#E59A24',
    swirlStroke: '#C45B3E',
    miniPencilBody: '#E59A24',
    miniPencilStripe: '#C77F15',
    miniPencilWood: '#EED0A7',
    miniPencilEraser: '#D97B6C',
    miniPencilFerrule: '#C6C2B8',
    miniPencilTip: '#2B241E',
    miniPencilTrail: '#C7A97C',
    cloudBackFill: '#5D8A73',
    cloudMidFill: '#78A68E',
    cloudFrontFill: '#94BEA7',
    cloudStroke: '#4D7560',
    puffFill: '#E7F0EA',
    starFill: '#F2B83B',
    starStroke: '#B87B14',
    bigPencilTop: '#F3C052',
    bigPencilMid: '#E59A24',
    bigPencilBottom: '#C57B14',
    bigPencilWood: '#EFD0A8',
    bigPencilTip: '#272320',
    bigPencilEraser: '#C45B3E',
    bigPencilFerrule: '#C9C4BA',
    bigPencilStroke: '#7A4D0D',
    girlSkin: '#FBE0C6',
    girlHair: '#543424',
    girlShirt: '#C45B3E',
    girlSkirt: '#F5E7CE',
    girlBag: '#48748E',
    girlShoe: '#C45B3E',
    boySkin: '#B4744B',
    boyHair: '#2A2422',
    boyShirt: '#3B6A94',
    boyPants: '#233547',
    boyBag: '#E59A24',
    boyShoe: '#274C70',
    kidInk: '#2B231E',
    cheekFill: '#EBA092',
    mouthFill: '#943228',
    clockBody: '#E59A24',
    clockFace: '#FFFBF2',
    clockRim: '#CE8417',
    clockBell: '#3B6A94',
    clockHands: '#C45B3E',
    clockInk: '#233547',
    notebookBack: '#E59A24',
    notebookFront: '#D87D70',
    notebookLabel: '#FAF4E8',
    notebookSpiral: '#233547',
    notebookInk: '#233547',
    displayFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Times", Georgia, serif',
    metaFont: '"Times", Georgia, serif',
    watermarkFill: '#8A7B68',
  },
};
