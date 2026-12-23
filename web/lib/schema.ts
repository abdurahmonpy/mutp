import { sql } from 'drizzle-orm'
import {
  boolean, index, integer, jsonb, pgTable, primaryKey, real, serial, text, timestamp, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core'
import type { Block } from './blocks.ts'
import type { Answers, Question } from './quiz.ts'

const created = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const at = (name: string) => timestamp(name, { withTimezone: true })

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  phone: text('phone').notNull().unique(), // 998901234567
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['student', 'teacher', 'admin'] }).notNull().default('student'),
  phoneVerified: boolean('phone_verified').notNull().default(false),
  telegramChatId: text('telegram_chat_id'),
  createdAt: created(),
})

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: at('expires_at').notNull(),
}, t => [index().on(t.userId)])

/** Telegram botda telefonni tasdiqlash: sayt havola beradi, bot kontaktni solishtiradi. */
export const phoneChecks = pgTable('phone_checks', {
  token: text('token').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  purpose: text('purpose', { enum: ['verify', 'reset'] }).notNull(),
  chatId: text('chat_id'),
  confirmedAt: at('confirmed_at'),
  expiresAt: at('expires_at').notNull(),
})

export const throttle = pgTable('throttle', {
  key: text('key').primaryKey(),
  hits: integer('hits').notNull(),
  resetAt: at('reset_at').notNull(),
})

export const files = pgTable('files', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: integer('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // public: logotip, muqova. course: dars fayllari. receipt: to'lov cheklari
  access: text('access', { enum: ['public', 'course', 'receipt'] }).notNull(),
  courseId: integer('course_id'),
  name: text('name').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  createdAt: created(),
})

export const schools = pgTable('schools', {
  id: serial('id').primaryKey(),
  ownerId: integer('owner_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  handle: text('handle').notNull().unique(),
  name: text('name').notNull(),
  headline: text('headline').notNull().default(''),
  about: text('about').notNull().default(''),
  telegram: text('telegram').notNull().default(''),
  palette: text('palette').notNull().default('anor'),
  logoId: uuid('logo_id'),
  cardNumber: text('card_number').notNull().default(''),
  cardHolder: text('card_holder').notNull().default(''),
  approved: boolean('approved').notNull().default(false),
  createdAt: created(),
})

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  schoolId: integer('school_id').notNull().references(() => schools.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary').notNull().default(''),
  description: text('description').notNull().default(''),
  outcomes: jsonb('outcomes').$type<string[]>().notNull().default([]),
  category: text('category').notNull().default(''),
  level: text('level').notNull().default(''),
  coverId: uuid('cover_id'),
  status: text('status', { enum: ['draft', 'published'] }).notNull().default('draft'),
  unlisted: boolean('unlisted').notNull().default(false),
  sequential: boolean('sequential').notNull().default(false),
  seatLimit: integer('seat_limit'),
  createdAt: created(),
}, t => [index().on(t.schoolId)])

export const tariffs = pgTable('tariffs', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id').notNull().references(() => courses.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  price: integer('price').notNull(), // so'm
  oldPrice: integer('old_price'),
  description: text('description').notNull().default(''),
}, t => [index().on(t.courseId)])

export const modules = pgTable('modules', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id').notNull().references(() => courses.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  position: integer('position').notNull(),
}, t => [index().on(t.courseId)])

export const lessons = pgTable('lessons', {
  id: serial('id').primaryKey(),
  moduleId: integer('module_id').notNull().references(() => modules.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  position: integer('position').notNull(),
  blocks: jsonb('blocks').$type<Block[]>().notNull().default([]),
  questions: jsonb('questions').$type<Question[]>().notNull().default([]),
  passPercent: integer('pass_percent').notNull().default(70),
  maxAttempts: integer('max_attempts').notNull().default(0), // 0 = cheksiz
  freePreview: boolean('free_preview').notNull().default(false),
}, t => [index().on(t.moduleId)])

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id').notNull().references(() => courses.id, { onDelete: 'restrict' }),
  studentId: integer('student_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tariffName: text('tariff_name').notNull(), // tarif keyin o'zgarsa ham saqlanadi
  amount: integer('amount').notNull(),
  receiptId: uuid('receipt_id').notNull(),
  status: text('status', { enum: ['pending', 'approved', 'rejected'] }).notNull().default('pending'),
  rejectReason: text('reject_reason').notNull().default(''),
  createdAt: created(),
  reviewedAt: at('reviewed_at'),
}, t => [
  uniqueIndex('one_pending_order').on(t.courseId, t.studentId).where(sql`${t.status} = 'pending'`),
  index().on(t.studentId),
])

export const enrollments = pgTable('enrollments', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id').notNull().references(() => courses.id, { onDelete: 'restrict' }),
  studentId: integer('student_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  certificateCode: text('certificate_code').unique(),
  completedAt: at('completed_at'),
  createdAt: created(),
}, t => [uniqueIndex().on(t.courseId, t.studentId), index().on(t.studentId)])

export const progress = pgTable('progress', {
  enrollmentId: integer('enrollment_id').notNull().references(() => enrollments.id, { onDelete: 'cascade' }),
  lessonId: integer('lesson_id').notNull().references(() => lessons.id, { onDelete: 'cascade' }),
  createdAt: created(),
}, t => [primaryKey({ columns: [t.enrollmentId, t.lessonId] })])

export type LongAnswer = { id: string; question: string; answer: string }

export const attempts = pgTable('attempts', {
  id: serial('id').primaryKey(),
  enrollmentId: integer('enrollment_id').notNull().references(() => enrollments.id, { onDelete: 'cascade' }),
  lessonId: integer('lesson_id').notNull().references(() => lessons.id, { onDelete: 'cascade' }),
  answers: jsonb('answers').$type<Answers>().notNull(),
  correct: integer('correct').notNull(),
  total: integer('total').notNull(),
  score: real('score').notNull(),
  pending: boolean('pending').notNull().default(false),
  longAnswers: jsonb('long_answers').$type<LongAnswer[]>().notNull().default([]),
  comment: text('comment').notNull().default(''),
  createdAt: created(),
}, t => [
  uniqueIndex('one_pending_attempt').on(t.enrollmentId, t.lessonId).where(sql`${t.pending}`),
  index().on(t.lessonId),
])

export const comments = pgTable('comments', {
  id: serial('id').primaryKey(),
  lessonId: integer('lesson_id').notNull().references(() => lessons.id, { onDelete: 'cascade' }),
  authorId: integer('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  parentId: integer('parent_id'),
  text: text('text').notNull(),
  createdAt: created(),
}, t => [index().on(t.lessonId)])

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  href: text('href').notNull(),
  readAt: at('read_at'),
  createdAt: created(),
}, t => [index().on(t.userId)])

export type User = typeof users.$inferSelect
export type School = typeof schools.$inferSelect
export type Course = typeof courses.$inferSelect
export type Lesson = typeof lessons.$inferSelect
export type Tariff = typeof tariffs.$inferSelect
