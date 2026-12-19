# SQLC Database Schema Reference (Phase 1)

এই ডাটাবেস আর্কিটেকচারটি বর্তমানে ব্রাউজার/Android WebView-এ **IndexedDB** (এবং IndexedDB বন্ধ থাকলে স্বয়ংক্রিয়ভাবে **LocalStorage** ফলব্যাক) ব্যবহার করে। প্রতিটি টেবিল/স্টোরে **স্থির ইউনিক আইডি (`id`)** রয়েছে, যাতে ভবিষ্যতে **SQLite** বা ক্লাউড ডাটাবেসে সহজেই স্থানান্তর করা যায়।

## 14 Core Stores

| # | Store / Table | Primary Key | Indexes | Group | Purpose |
|---|---|---|---|---|---|
| 1 | `quran_surahs` | `id` (`S-001`) | `by_number` (unique) | Quran | সূরার মেটাডেটা |
| 2 | `quran_ayahs` | `id` (`A-001-001`) | `by_surah` | Quran | আয়াতের যাচাইকৃত টেক্সট ও অনুবাদ |
| 3 | `ayah_words` | `id` (`W-001-001-01`) | `by_ayah` | Quran | আয়াতের শব্দ-ভিত্তিক বিশ্লেষণ |
| 4 | `ayah_letters` | `id` (`W-001-001-01-AL-01`) | `by_word`, `by_letter` | Quran | শব্দের ভেতরের প্রতিটি হরফ ও হরকত |
| 5 | `tajweed_rules` | `id` (`TJ-01`..`TJ-12`) | `by_category` | Quran | তাজবীদের নিয়ম (`teacher_review_required` ফ্ল্যাগসহ) |
| 6 | `ayah_rule_map` | `id` (`MAP-...`) | `by_ayah`, `by_rule` | Quran | আয়াত/শব্দের সাথে তাজবীদ নিয়মের ম্যাপিং |
| 7 | `learning_modules` | `id` (`LM-01`..`LM-12`) | `by_order`, `by_skill` | Curriculum | ১২টি মডিউলের কাঠামো ও ধাপ |
| 8 | `learning_items` | `id` (`ITEM-...`) | `by_module`, `by_type` | Curriculum | হিজাইয়া হরফ, যুক্ত রূপ ও হরকত আইটেম |
| 9 | `reference_audio` | `id` (`AUD-...`) | `by_entity` | Curriculum | যাচাইকৃত ক্বারী অডিও স্লট (ফেজ ১-এ `url: null`) |
| 10 | `student_profiles` | `id` (`student_default`) | — | Student | শিক্ষার্থীর প্রোফাইল, বর্তমান স্তর ও প্লেসমেন্ট স্ট্যাটাস |
| 11 | `student_skills` | `id` (`{student}__{skill}`) | `by_student`, `by_skill` | Student | প্রতিটি দক্ষতার আলাদা স্কোর, ভুলের হিসাব, লক/আনলক স্ট্যাটাস |
| 12 | `practice_records` | `id` (`PRC_...`) | `by_student`, `by_module` | Student | প্রতিটি অনুশীলনের লগ |
| 13 | `assessment_results` | `id` (`ASM_...`) | `by_student`, `by_type` | Student | প্লেসমেন্ট ও মডিউল মূল্যায়নের বিস্তারিত ফলাফল |
| 14 | `learning_progress` | `id` (`{student}__{module}`) | `by_student`, `by_module` | Student | ৭-ধাপ মডিউল অগ্রগতি |

## 2 Utility Stores

| # | Store / Table | Primary Key | Indexes | Purpose |
|---|---|---|---|---|
| 15 | `bookmarks` | `id` (`BM__{type}__{entityId}`) | `by_type` | সংরক্ষিত হরফ ও আয়াত |
| 16 | `app_settings` | `id` (`global`) | — | ভাষা মোড, আরবি ফন্ট স্কেল ও TTS সেটিংস |

## Verification Policy
- `quran_demo_fatihah1.json` ও `tajweed_rules.json`-এর প্রতিটি তাজবীদ ম্যাপিংয়ে `verification_status: "teacher_review_required"` রাখা হয়েছে।
- `reference_audio.json`-এ কোনো ভুয়া অডিও লিংক নেই; প্রকৃত যাচাইকৃত ক্বারীর অডিও যুক্ত হলে `url`, `reciter`, এবং `license` পূরণ করতে হবে।
