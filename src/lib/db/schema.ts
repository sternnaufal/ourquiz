import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["student", "admin"] }).notNull().default("student"),
  plan: text("plan", { enum: ["free", "premium"] }).notNull().default("free"),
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
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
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

export type Difficulty = typeof bankQuestions.$inferSelect.difficulty;
export type UserRole = typeof users.$inferSelect.role;
export type UserPlan = typeof users.$inferSelect.plan;
export type SubjectCategory = typeof subjects.$inferSelect.category;
