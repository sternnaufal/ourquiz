import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/** Institusi / bimbel mitra. Startup (OurQuiz) = role "admin", bukan institusi. */
export const institutions = sqliteTable("institutions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type", { enum: ["institution", "bimbel"] }).notNull().default("institution"),
  status: text("status", { enum: ["active", "suspended"] }).notNull().default("active"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

/** Kontrak kerjasama. Kontrak aktif terbaru menentukan tier institusi. */
export const contracts = sqliteTable(
  "contracts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    institutionId: integer("institution_id")
      .notNull()
      .references(() => institutions.id, { onDelete: "cascade" }),
    tier: text("tier", { enum: ["biasa", "premium"] }).notNull().default("biasa"),
    startsAt: text("starts_at").notNull(),
    endsAt: text("ends_at"),
    status: text("status", { enum: ["active", "cancelled"] }).notNull().default("active"),
    /** Harga dasar dari OurQuiz per murid (opsional, untuk tagihan manual). */
    basePrice: integer("base_price"),
    /** Harga jual bimbel ke murid (opsional). */
    resalePrice: integer("resale_price"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    institutionIdx: index("contracts_institution_idx").on(table.institutionId),
  }),
);

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["student", "admin", "institution_admin"] }).notNull().default("student"),
  /** Legacy. Status premium sebenarnya diturunkan di lib/membership.ts. */
  plan: text("plan", { enum: ["free", "premium"] }).notNull().default("free"),
  /** Institusi tempat user bergabung (null = user mandiri tanpa institusi). */
  institutionId: integer("institution_id").references(() => institutions.id, { onDelete: "set null" }),
  /** Premium personal (via OTP) - berlaku sampai tanggal ini, tidak tergantung institusi. */
  premiumUntil: text("premium_until"),
  targetExam: text("target_exam").notNull().default("UTBK-SNBT"),
  streakDays: integer("streak_days").notNull().default(1),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const subjects = sqliteTable("subjects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category", { enum: ["UTBK-SNBT", "Olimpiade", "Perkuliahan", "Umum"] })
    .notNull()
    .default("UTBK-SNBT"),
  description: text("description").notNull(),
  partnerName: text("partner_name").notNull().default("Tim Kurasi Mitra Pendidik OurQuiz"),
  isPremium: integer("is_premium", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const topics = sqliteTable(
  "topics",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
  },
  (table) => ({
    subjectIdx: index("topics_subject_idx").on(table.subjectId),
  }),
);

export const bankQuestions = sqliteTable(
  "bank_questions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    topicId: integer("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    difficulty: text("difficulty", { enum: ["mudah", "sedang", "hots"] })
      .notNull()
      .default("mudah"),
    isRemedial: integer("is_remedial", { mode: "boolean" }).notNull().default(false),
    isPremium: integer("is_premium", { mode: "boolean" }).notNull().default(false),
    text: text("text").notNull(),
    optionA: text("option_a").notNull(),
    optionB: text("option_b").notNull(),
    optionC: text("option_c").notNull(),
    optionD: text("option_d").notNull(),
    correctOption: text("correct_option", { enum: ["A", "B", "C", "D"] }).notNull(),
    explanation: text("explanation").notNull(),
    conceptHint: text("concept_hint").notNull().default(""),
    partnerAuthor: text("partner_author").notNull().default("Mitra Pendidik OurQuiz"),
    /** null = soal milik OurQuiz (Startup). */
    ownerInstitutionId: integer("owner_institution_id").references(() => institutions.id, {
      onDelete: "set null",
    }),
    /** public = semua; closed = hanya pemilik; exclusive = pemilik + user ber-OTP eksklusif. */
    visibility: text("visibility", { enum: ["public", "closed", "exclusive"] })
      .notNull()
      .default("public"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    ownerIdx: index("bank_questions_owner_idx").on(table.ownerInstitutionId),
    subjectDiffIdx: index("bank_questions_subject_diff_idx").on(table.subjectId, table.difficulty),
    topicIdx: index("bank_questions_topic_idx").on(table.topicId),
  }),
);

export const practiceSessions = sqliteTable(
  "practice_sessions",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    topicId: integer("topic_id").references(() => topics.id, { onDelete: "set null" }),
    mode: text("mode", { enum: ["adaptive", "remedial_focus", "custom"] })
      .notNull()
      .default("adaptive"),
    initialDifficulty: text("initial_difficulty", { enum: ["mudah", "sedang", "hots"] })
      .notNull()
      .default("mudah"),
    currentDifficulty: text("current_difficulty", { enum: ["mudah", "sedang", "hots"] })
      .notNull()
      .default("mudah"),
    inRemedialMode: integer("in_remedial_mode", { mode: "boolean" }).notNull().default(false),
    remedialTopicId: integer("remedial_topic_id"),
    remedialStreak: integer("remedial_streak").notNull().default(0),
    returnDifficulty: text("return_difficulty", { enum: ["mudah", "sedang", "hots"] }),
    consecutiveWrongOnTopic: integer("consecutive_wrong_on_topic").notNull().default(0),
    lastWrongTopicId: integer("last_wrong_topic_id"),
    levelWindowAnswered: integer("level_window_answered").notNull().default(0),
    levelWindowCorrect: integer("level_window_correct").notNull().default(0),
    targetQuestions: integer("target_questions").notNull().default(10),
    answeredCount: integer("answered_count").notNull().default(0),
    correctCount: integer("correct_count").notNull().default(0),
    status: text("status", { enum: ["in_progress", "completed"] })
      .notNull()
      .default("in_progress"),
    startedAt: text("started_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    completedAt: text("completed_at"),
  },
  (table) => ({
    userStartedIdx: index("practice_sessions_user_idx").on(table.userId, table.startedAt),
  }),
);

export const practiceAnswers = sqliteTable(
  "practice_answers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sessionId: text("session_id")
      .notNull()
      .references(() => practiceSessions.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questionId: integer("question_id")
      .notNull()
      .references(() => bankQuestions.id, { onDelete: "cascade" }),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    topicId: integer("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    difficulty: text("difficulty", { enum: ["mudah", "sedang", "hots"] }).notNull(),
    wasRemedial: integer("was_remedial", { mode: "boolean" }).notNull().default(false),
    selectedOption: text("selected_option", { enum: ["A", "B", "C", "D"] }).notNull(),
    isCorrect: integer("is_correct", { mode: "boolean" }).notNull(),
    timeSpentSec: integer("time_spent_sec").notNull().default(20),
    transitionType: text("transition_type", {
      enum: ["none", "level_up", "level_down", "remedial_entered", "remedial_completed"],
    })
      .notNull()
      .default("none"),
    transitionMessage: text("transition_message"),
    answeredAt: text("answered_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    sessionIdx: index("practice_answers_session_idx").on(table.sessionId),
    userTopicIdx: index("practice_answers_user_topic_idx").on(table.userId, table.topicId),
  }),
);

/**
 * Kode OTP.
 *  - premium_personal  : premium personal (tanpa institusi) selama durationDays
 *  - institution_join  : bergabung ke institusi (premium otomatis jika kontrak premium)
 *  - exclusive         : akses soal eksklusif milik institusi
 */
export const otpCodes = sqliteTable(
  "otp_codes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    /** HMAC-SHA256 dari kode (kode asli hanya ditampilkan sekali saat dibuat). */
    codeHash: text("code_hash").notNull().unique(),
    /** 4 karakter terakhir, untuk identifikasi di daftar. */
    codeHint: text("code_hint").notNull().default(""),
    type: text("type", { enum: ["premium_personal", "institution_join", "exclusive"] }).notNull(),
    institutionId: integer("institution_id").references(() => institutions.id, { onDelete: "cascade" }),
    durationDays: integer("duration_days"),
    maxUses: integer("max_uses").notNull().default(1),
    usedCount: integer("used_count").notNull().default(0),
    expiresAt: text("expires_at"),
    revoked: integer("revoked", { mode: "boolean" }).notNull().default(false),
    createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    institutionIdx: index("otp_codes_institution_idx").on(table.institutionId),
  }),
);

export const otpRedemptions = sqliteTable(
  "otp_redemptions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    otpId: integer("otp_id")
      .notNull()
      .references(() => otpCodes.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    redeemedAt: text("redeemed_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    uniq: uniqueIndex("otp_redemptions_uq").on(table.otpId, table.userId),
  }),
);

/** Pembatasan percobaan OTP salah per user. */
export const otpAttempts = sqliteTable("otp_attempts", {
  userId: integer("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  failedCount: integer("failed_count").notNull().default(0),
  windowStartedAt: text("window_started_at").notNull(),
  lockedUntil: text("locked_until"),
});

/** Akses user ke soal eksklusif milik institusi (didapat via OTP "exclusive"). */
export const exclusiveAccess = sqliteTable(
  "exclusive_access",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    institutionId: integer("institution_id")
      .notNull()
      .references(() => institutions.id, { onDelete: "cascade" }),
    grantedAt: text("granted_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    uniq: uniqueIndex("exclusive_access_uq").on(table.userId, table.institutionId),
  }),
);

export type Difficulty = typeof bankQuestions.$inferSelect.difficulty;
export type UserRole = typeof users.$inferSelect.role;
export type UserPlan = typeof users.$inferSelect.plan;
export type SubjectCategory = typeof subjects.$inferSelect.category;
