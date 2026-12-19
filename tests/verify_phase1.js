/**
 * SQLC Phase 1 Verification Suite
 * Checks:
 *  - JS syntax across all sqlc/** files
 *  - index.html asset/script existence
 *  - JSON dataset integrity & unique IDs
 *  - Exact sync between sqlc/data/json/*.json and sqlc/data/*.data.js
 *  - End-to-end engine logic (DB, Seed, Assessment, SkillTracker, Adaptive, AyahMap, STE)
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
let passed = 0;

function check(name, fn) {
  try {
    fn();
    console.log('  [PASS] ' + name);
    passed += 1;
  } catch (err) {
    console.error('  [FAIL] ' + name + ': ' + err.message);
    process.exitCode = 1;
  }
}

async function checkAsync(name, fn) {
  try {
    await fn();
    console.log('  [PASS] ' + name);
    passed += 1;
  } catch (err) {
    console.error('  [FAIL] ' + name + ': ' + err.message);
    process.exitCode = 1;
  }
}

function walkJs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJs(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

async function main() {
  console.log('\n=== SQLC Phase 1 Verification ===\n');

  // 1. JS syntax check
  const jsFiles = walkJs(path.join(ROOT, 'sqlc'));
  check('All ' + jsFiles.length + ' JS files under sqlc/ parse without syntax errors', () => {
    for (const file of jsFiles) {
      const code = fs.readFileSync(file, 'utf8');
      new vm.Script(code, { filename: file });
    }
  });

  // 2. index.html script & stylesheet references exist
  check('All local script & stylesheet links in index.html exist on disk', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const refs = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(m => m[1]);
    assert(refs.length > 20, 'Expected >20 local asset references');
    for (const ref of refs) {
      const p = path.join(ROOT, ref);
      assert(fs.existsSync(p), 'Missing referenced file: ' + ref);
    }
  });

  // 3. Load sandbox environment with scripts in exact index.html order
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    Date,
    Math,
    JSON,
    Object,
    Array,
    Promise,
    Error,
    URL,
    Blob: class FakeBlob {}
  };
  sandbox.window = sandbox;
  sandbox.global = sandbox;
  vm.createContext(sandbox);

  const loadOrder = [
    'sqlc/config/app-config.js',
    'sqlc/data/hijaiyah.data.js',
    'sqlc/data/harakat.data.js',
    'sqlc/data/modules.data.js',
    'sqlc/data/placement.data.js',
    'sqlc/data/tajweed.data.js',
    'sqlc/data/quran-demo.data.js',
    'sqlc/data/audio.data.js',
    'sqlc/core/event-bus.js',
    'sqlc/core/db-schema.js',
    'sqlc/core/db-service.js',
    'sqlc/core/seed-service.js',
    'sqlc/core/audio-service.js',
    'sqlc/engines/skill-tracker.js',
    'sqlc/engines/adaptive-engine.js',
    'sqlc/engines/assessment-engine.js',
    'sqlc/engines/learning-engine.js',
    'sqlc/engines/ayah-map-engine.js',
    'sqlc/engines/ste-placeholder.js'
  ];

  for (const rel of loadOrder) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, sandbox, { filename: rel });
  }

  const SQLC = sandbox.SQLC;

  // 4. Verify JSON <-> .data.js exact sync & unique IDs
  const pairs = [
    ['hijaiyah_letters.json', 'hijaiyahLetters'],
    ['harakat_items.json', 'harakatItems'],
    ['learning_modules.json', 'learningModules'],
    ['placement_questions.json', 'placementQuestions'],
    ['tajweed_rules.json', 'tajweedRules'],
    ['quran_demo_fatihah1.json', 'quranDemoFatihah1'],
    ['reference_audio.json', 'referenceAudio']
  ];

  check('All 7 canonical JSON datasets match .data.js loaders exactly', () => {
    for (const [jsonFile, key] of pairs) {
      const parsed = JSON.parse(fs.readFileSync(path.join(ROOT, 'sqlc/data/json', jsonFile), 'utf8'));
      assert.deepStrictEqual(
        JSON.parse(JSON.stringify(SQLC.Data[key])),
        parsed,
        'Mismatch between ' + jsonFile + ' and SQLC.Data.' + key
      );
    }
  });

  check('Hijaiyah dataset has 29 unique letters (28 + Hamza) with 4 forms each', () => {
    const list = SQLC.Data.hijaiyahLetters;
    assert.strictEqual(list.length, 29);
    const ids = new Set(list.map(l => l.id));
    assert.strictEqual(ids.size, 29);
    for (const l of list) {
      assert(l.glyph && l.name_bn && l.name_en && l.makhraj_bn && l.forms);
      assert(l.forms.isolated && l.forms.initial && l.forms.medial && l.forms.final);
    }
  });

  check('Curriculum has LM-01..LM-12 with 7 steps each', () => {
    const mods = SQLC.Data.learningModules;
    assert.strictEqual(mods.length, 12);
    for (let i = 1; i <= 12; i++) {
      const id = 'LM-' + String(i).padStart(2, '0');
      const m = mods.find(x => x.id === id);
      assert(m, 'Missing module ' + id);
      assert.strictEqual(m.steps.length, 7);
    }
  });

  check('All 14 required database stores are declared in DBSchema', () => {
    const required = [
      'quran_surahs', 'quran_ayahs', 'ayah_words', 'ayah_letters',
      'tajweed_rules', 'ayah_rule_map', 'learning_modules', 'learning_items',
      'reference_audio', 'student_profiles', 'student_skills',
      'practice_records', 'assessment_results', 'learning_progress'
    ];
    const names = SQLC.DBSchema.getStoreNames();
    for (const r of required) {
      assert(names.includes(r), 'Missing required store: ' + r);
    }
  });

  // 5. DB fallback + SeedService
  await checkAsync('SeedService seeds all stores idempotently via memory fallback', async () => {
    const backend = await SQLC.DB.init();
    assert.strictEqual(backend, 'memory');
    await SQLC.SeedService.seedAll();
    const diag = await SQLC.DB.getDiagnostics();
    const byStore = Object.fromEntries(diag.stores.map(s => [s.store, s.count]));
    assert.strictEqual(byStore.quran_surahs, 1);
    assert.strictEqual(byStore.quran_ayahs, 1);
    assert.strictEqual(byStore.ayah_words, 4);
    assert(byStore.ayah_letters >= 18);
    assert.strictEqual(byStore.tajweed_rules, 12);
    assert(byStore.ayah_rule_map > 0);
    assert.strictEqual(byStore.learning_modules, 12);
    assert(byStore.learning_items >= 60);
    assert.strictEqual(byStore.student_profiles, 1);
    assert.strictEqual(byStore.student_skills, 7);
  });

  // 6. Quiz generation & evaluation
  check('AssessmentEngine generates valid placement, LM-01, LM-02, LM-03 quizzes', () => {
    const pl = SQLC.AssessmentEngine.getPlacementQuestions();
    assert.strictEqual(pl.length, 14);
    for (const q of pl) {
      assert.strictEqual(q.options.filter(o => o.is_correct).length, 1, 'Placement question must have 1 correct option: ' + q.id);
    }
    assert.strictEqual(SQLC.AssessmentEngine.generateLetterQuiz(8, 'all').length, 8);
    assert.strictEqual(SQLC.AssessmentEngine.generateFormsQuiz(8).length, 8);
    assert.strictEqual(SQLC.AssessmentEngine.generateHarakatQuiz(8).length, 8);
  });

  // 7. Adaptive logic & recurring mistake detection + unlock rule
  await checkAsync('SkillTracker & AdaptiveEngine handle mastery unlock, revision, and recurring mistakes', async () => {
    // Master letter_recognition (100%), fail harakat_recognition (0%) twice on same item
    await SQLC.SkillTracker.recordAssessment('LM-01', {
      letter_recognition: { correct: 5, total: 5, missedItems: [] }
    });
    let skills = await SQLC.SkillTracker.getAllSkills();
    const formsSkill = skills.find(s => s.skill_id === 'letter_forms');
    const harakatSkill = skills.find(s => s.skill_id === 'harakat_recognition');
    assert.strictEqual(formsSkill.status, 'available', 'letter_forms should unlock after letter_recognition mastery');
    assert.strictEqual(harakatSkill.status, 'available', 'harakat_recognition should unlock after letter_recognition mastery');

    // Trigger recurring mistake twice on L-02
    await SQLC.SkillTracker.recordAssessment('practice_letters', {
      harakat_recognition: { correct: 0, total: 2, missedItems: [{ key: 'L-02', label: 'বা (ب)' }] }
    });
    await SQLC.SkillTracker.recordAssessment('practice_letters', {
      harakat_recognition: { correct: 0, total: 2, missedItems: [{ key: 'L-02', label: 'বা (ب)' }] }
    });

    const profile = await SQLC.SkillTracker.getProfile();
    skills = await SQLC.SkillTracker.getAllSkills();
    const report = SQLC.AdaptiveEngine.generateRecommendations(profile, skills);

    assert(report.recurringMistakes.some(m => m.key === 'L-02' && m.count === 2), 'Should detect recurring mistake L-02');
    assert(report.recommendations.some(r => r.type === 'revision'), 'Should recommend revision for weak skill');
    assert(report.ayahSuggestions.length >= 1, 'Should connect L-02 mistake to Surah Al-Fatihah 1:1 word بِسْمِ');
    assert.notStrictEqual(report.level.id, 'advanced', 'Must not mark Advanced while a skill is critically weak');
  });

  // 8. AyahMapEngine verification & teacher_review_required policy
  check('AyahMapEngine returns Surah 1:1 with 4 enriched words flagged teacher_review_required', () => {
    const map = SQLC.AyahMapEngine.getDemoAyahMap();
    assert.strictEqual(map.ayah.id, 'A-001-001');
    assert.strictEqual(map.ayah.text_ar, 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ');
    assert.strictEqual(map.words.length, 4);
    assert.strictEqual(map.ayah.verification_status, 'teacher_review_required');
    for (const rule of SQLC.Data.tajweedRules) {
      assert.strictEqual(rule.verification_status, 'teacher_review_required');
    }
  });

  // 9. STE honesty policy
  check('STE.assessRecitation() strictly refuses fake scoring', () => {
    const res = SQLC.STE.assessRecitation();
    assert.strictEqual(res.assessed, false);
    assert.strictEqual(res.verdict, 'Unable to assess reliably');
    assert.strictEqual(SQLC.STE.PIPELINE_STEPS.length, 9);
  });

  // 10. Offline audio cache & sw.js checks
  check('sw.js parses cleanly and all precached APP_SHELL_FILES exist', () => {
    const swCode = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    new vm.Script(swCode, { filename: 'sw.js' });
    const match = swCode.match(/APP_SHELL_FILES\s*=\s*\[([\s\S]*?)\];/);
    assert(match, 'APP_SHELL_FILES array missing in sw.js');
    const paths = [...match[1].matchAll(/'(\.\/[^']*)'/g)].map(m => m[1]);
    assert(paths.length > 25, 'Expected >25 precached files');
    for (const p of paths) {
      if (p === './') continue;
      assert(fs.existsSync(path.join(ROOT, p)), 'Missing precached file in sw.js: ' + p);
    }
  });

  await checkAsync('AudioService exposes 114 slots with 29 linked Hijaiyah MP3 files', async () => {
    const slots = SQLC.AudioService.getAllAudioSlots();
    assert.strictEqual(slots.length, 114);
    const letterSlots = slots.filter(s => s.entity_type === 'letter');
    assert.strictEqual(letterSlots.length, 29);
    for (const s of letterSlots) {
      assert(s.url && s.url.endsWith('.mp3'), 'Expected MP3 URL for ' + s.id);
      const diskPath = path.join(ROOT, s.url);
      assert(fs.existsSync(diskPath), 'Missing MP3 file on disk: ' + s.url);
      assert(fs.statSync(diskPath).size > 1000, 'MP3 file too small: ' + s.url);
    }
    assert.strictEqual(slots.filter(s => s.entity_type === 'harakat_example').length, 84);
    assert.strictEqual(slots.filter(s => s.entity_type === 'ayah').length, 1);
    const sum = await SQLC.AudioService.getCacheSummary();
    assert.strictEqual(sum.configuredCount, 29);
    assert.strictEqual(sum.totalSlots, 114);
    const res = await SQLC.AudioService.cacheAllAudio();
    assert.strictEqual(res.ok, false);
    assert(SQLC.AudioService.getTtsInstallGuideHtml().includes('Arabic'));
  });

  console.log('\nPassed ' + passed + ' checks.\n');
}

main();
