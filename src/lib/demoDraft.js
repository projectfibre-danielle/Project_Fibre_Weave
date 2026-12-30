// Local-only sample draft for the pre-sign-up "Try the Editor" sandbox (/try).
// Pre-populates realistic sett, reed, width, length, and yarn colors so visitors
// can immediately explore the Reed Sley Plan and Yardage Calculator with zero account.

const SHAFTS = 4;
const TREADLES = 6;
const WARP_ENDS = 24;
const WEFT_PICKS = 24;

const THREADING_SEQ = [0, 1, 2, 3, 2, 1];
const TIE_UP = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [0, 2],
  [1, 3],
];

// Clean 3-color warp stripe so the Yarns Used yardage breakdown stays crisp and readable.
const WARP_PLUM = '#5b3a63';
const WARP_MAUVE = '#b37a9c';
const WARP_ROSE = '#e8b4c8';
const WEFT_CREAM = '#f7ece1';

function buildWarpColors(ends) {
  return Array.from({ length: ends }, (_, e) => {
    const pos = e % 12;
    if (pos < 4) return WARP_PLUM;
    if (pos < 8) return WARP_MAUVE;
    return WARP_ROSE;
  });
}

export function buildDemoDraft() {
  const threading = Array.from({ length: WARP_ENDS }, (_, e) => {
    const row = Array(SHAFTS).fill(false);
    row[THREADING_SEQ[(WARP_ENDS - 1 - e) % THREADING_SEQ.length]] = true;
    return row;
  });

  const tieUp = TIE_UP.map((tiedShafts) => {
    const row = Array(SHAFTS).fill(false);
    tiedShafts.forEach((s) => {
      row[s] = true;
    });
    return row;
  });

  const tieUpStates = tieUp.map((row) => row.map((v) => (v ? 1 : 0)));

  const treadling = Array.from({ length: WEFT_PICKS }, (_, p) => {
    const row = Array(TREADLES).fill(false);
    row[p % TREADLES] = true;
    return row;
  });

  return {
    title: 'Point Twill Scarf (Demo)',
    notes:
      'Try editing the threading, tie-up, treadling, colors, or sett values above — the Reed Sley Plan and Yardage Calculator update live right in your browser. Nothing is saved or sent to a server in demo mode.',
    state: {
      shafts: SHAFTS,
      treadles: TREADLES,
      warpEnds: WARP_ENDS,
      weftPicks: WEFT_PICKS,
      threading,
      tieUp,
      tieUpStates,
      treadling,
      treadleLayers: Array(TREADLES).fill('T'),
      warpColors: buildWarpColors(WARP_ENDS),
      weftColors: Array(WEFT_PICKS).fill(WEFT_CREAM),
      threadingBrackets: [],
      treadlingBrackets: [],
    },
    projectNotes: {
      epi: '12',
      ppi: '12',
      reed_dpi: '10',
      reed_length: '15',
      double_width: false,
      fold_side: 'left',
      cell_display_mode: 'box',
      planned_width: '8',
      planned_length: '60',
      fringe: '',
      loom_waste: '20',
      take_up: '10',
      threading_repeats: '',
      threading_repeat_mode: 'auto',
      custom_threading_repeat: '',
      non_repeated_warp_ends: '',
      treadling_repeats: '',
      treadling_repeat_mode: 'auto',
      units: 'in',
      take_up_mode: 'percent',
      // Multi-project warp planning (OFF by default; toggle ON in Project Notes to explore Towels + Tea Towels)
      multi_project_enabled: false,
      outer_fringe_start: '4',
      outer_fringe_end: '4',
      divider_mode: 'fixed',
      divider_length: '4',
      warp_projects: [
        {
          id: 'demo_hand_towels',
          name: 'Hand Towels',
          quantity: '2',
          ppi: '12',
          planned_length: '28',
          take_up: '10',
          take_up_mode: 'percent',
          treadling_repeat_mode: 'auto',
          treadling_repeats: '',
          notes: 'Hemstitch both ends before cutting. Leave a 4" fixed gap between towels for 2" fringe per side; machine wash warm and press while damp.',
          sett_source: 'draft',
          sett_preset_id: '',
          colorway_notes: 'Use the main plum/mauve/rose draft stripe with natural cream weft for clean contrast.',
        },
        {
          id: 'demo_tea_towels',
          name: 'Tea Towels',
          quantity: '4',
          ppi: '14',
          planned_length: '20',
          take_up: '10',
          take_up_mode: 'percent',
          treadling_repeat_mode: 'auto',
          treadling_repeats: '',
          notes: 'Weave tighter at 14 PPI for a crisp tea towel hand. Turn under double 1/2" hems and add a twill-tape hanging loop.',
          sett_source: 'preset',
          sett_preset_id: 'demo_coastal_linen',
          colorway_notes: 'Optional plaid border idea: pair coastal slate accents at the hem bands without changing the threading.',
        },
      ],
      sett_config: {
        warpSett: [
          { id: 'demo_s1', color: WARP_PLUM, count: 4, name: 'Plum' },
          { id: 'demo_s2', color: WARP_MAUVE, count: 4, name: 'Mauve' },
          { id: 'demo_s3', color: WARP_ROSE, count: 4, name: 'Rose' },
        ],
        weftSett: [
          { id: 'demo_w1', color: WEFT_CREAM, count: 12, name: 'Natural Cream' },
        ],
        warpMode: 'exact',
        weftMode: 'exact',
        mirrorWeft: false,
        activePresetId: '',
      },
      yarn_details: [
        { color: WARP_PLUM, name: 'Plum Cotton (Sample)', fiber: 'Cotton', construction: '2-ply' },
        { color: WARP_MAUVE, name: 'Mauve Cotton (Sample)', fiber: 'Cotton', construction: '2-ply' },
        { color: WARP_ROSE, name: 'Rose Cotton (Sample)', fiber: 'Cotton', construction: '2-ply' },
        { color: WEFT_CREAM, name: 'Natural Cream (Sample)', fiber: 'Cotton', construction: '2-ply' },
      ],
    },
  };
}
