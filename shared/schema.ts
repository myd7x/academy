import { sql, relations } from "drizzle-orm";
import { 
  mysqlTable, 
  text, 
  varchar, 
  timestamp, 
  datetime,
  int as integer, 
  decimal, 
  boolean,
  date,
  mysqlEnum
} from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enum Values
export const ACTIVITY_VALUES = [
  'karate', 'kickboxing', 'football', 'swimming', 'zumba', 'aerobics', 'crossfit', 'gymnastics', 'quran_memorization', 'kindergarten'
] as const;

export const PAYMENT_METHOD_VALUES = [
  'cash', 'visa', 'bank_transfer'
] as const;

export const PAYMENT_STATUS_VALUES = [
  'pending', 'completed', 'overdue', 'cancelled'
] as const;

export const SUBSCRIPTION_STATUS_VALUES = [
  'active', 'paused', 'expired', 'renewal_due', 'cancelled'
] as const;

export const SESSION_STATUS_VALUES = [
  'scheduled', 'attended', 'missed', 'cancelled'
] as const;

export const ATTENDANCE_STATUS_VALUES = [
  'present', 'absent', 'late', 'excused'
] as const;

// Users table for admin authentication
export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`(UUID())`),
  username: varchar("username", { length: 255 }).notNull().unique(),
  password: text("password").notNull(), // Hashed password
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Players table
export const players = mysqlTable("players", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`(UUID())`),
  fullName: text("full_name").notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  phoneNumber: text("phone_number"),
  email: text("email"),
  activity: mysqlEnum("activity", ACTIVITY_VALUES).notNull(),
  subscriptionDate: timestamp("subscription_date").notNull().defaultNow(),
  subscriptionEndDate: datetime("subscription_end_date", { mode: 'date' }),
  renewalDate: datetime("renewal_date", { mode: 'date' }).notNull(),
  subscriptionStatus: mysqlEnum("subscription_status", SUBSCRIPTION_STATUS_VALUES).notNull().default('active'),
  pausedDate: datetime("paused_date", { mode: 'date' }),
  pauseReason: text("pause_reason"),
  totalSessionsAllowed: integer("total_sessions_allowed").notNull().default(8),
  sessionsAttended: integer("sessions_attended").notNull().default(0),
  monthlySubscriptionFee: decimal("monthly_subscription_fee", { precision: 10, scale: 2 }).notNull().default('100'),
  discountPercentage: decimal("discount_percentage", { precision: 5, scale: 2 }).default('0'),
  specialNotes: text("special_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Player documents table
export const playerDocuments = mysqlTable("player_documents", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`(UUID())`),
  playerId: varchar("player_id", { length: 36 }).notNull().references(() => players.id, { onDelete: 'cascade' }),
  documentType: text("document_type").notNull(),
  fileName: text("file_name").notNull(),
  filePath: text("file_path").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: text("mime_type").notNull(),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
});

// Payments table
export const payments = mysqlTable("payments", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`(UUID())`),
  playerId: varchar("player_id", { length: 36 }).notNull().references(() => players.id, { onDelete: 'cascade' }),
  subscriptionFee: decimal("subscription_fee", { precision: 10, scale: 2 }).notNull(),
  amountPaid: decimal("amount_paid", { precision: 10, scale: 2 }).notNull(),
  remainingBalance: decimal("remaining_balance", { precision: 10, scale: 2 }).notNull().default('0'),
  paymentMethod: mysqlEnum("payment_method", PAYMENT_METHOD_VALUES).notNull(),
  paymentStatus: mysqlEnum("payment_status", PAYMENT_STATUS_VALUES).notNull().default('completed'),
  paymentDate: timestamp("payment_date").notNull().defaultNow(),
  description: text("description"),
  receiptNumber: text("receipt_number").notNull().default(''),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Payment History/Archive table for old payment records
export const paymentHistory = mysqlTable("payment_history", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`(UUID())`),
  playerId: varchar("player_id", { length: 36 }).notNull().references(() => players.id, { onDelete: 'cascade' }),
  subscriptionFee: decimal("subscription_fee", { precision: 10, scale: 2 }).notNull(),
  amountPaid: decimal("amount_paid", { precision: 10, scale: 2 }).notNull(),
  remainingBalance: decimal("remaining_balance", { precision: 10, scale: 2 }).notNull().default('0'),
  paymentMethod: mysqlEnum("payment_method", PAYMENT_METHOD_VALUES).notNull(),
  paymentStatus: mysqlEnum("payment_status", PAYMENT_STATUS_VALUES).notNull().default('completed'),
  paymentDate: timestamp("payment_date").notNull().defaultNow(),
  description: text("description"),
  receiptNumber: text("receipt_number").notNull().default(''),
  subscriptionPeriodStart: datetime("subscription_period_start", { mode: 'date' }).notNull(),
  subscriptionPeriodEnd: datetime("subscription_period_end", { mode: 'date' }).notNull(),
  archivedAt: timestamp("archived_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Sessions table
export const sessions = mysqlTable("sessions", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`(UUID())`),
  playerId: varchar("player_id", { length: 36 }).notNull().references(() => players.id, { onDelete: 'cascade' }),
  sessionDate: datetime("session_date", { mode: 'date' }).notNull(),
  scheduledStartTime: datetime("scheduled_start_time", { mode: 'date' }).notNull(),
  scheduledEndTime: datetime("scheduled_end_time", { mode: 'date' }).notNull(),
  actualStartTime: datetime("actual_start_time", { mode: 'date' }),
  actualEndTime: datetime("actual_end_time", { mode: 'date' }),
  attendanceStatus: mysqlEnum("attendance_status", ATTENDANCE_STATUS_VALUES).notNull().default('present'),
  sessionStatus: mysqlEnum("session_status", SESSION_STATUS_VALUES).notNull().default('scheduled'),
  instructorName: text("instructor_name"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Relations
export const playersRelations = relations(players, ({ many }) => ({
  documents: many(playerDocuments),
  payments: many(payments),
  paymentHistory: many(paymentHistory),
  sessions: many(sessions),
}));

export const playerDocumentsRelations = relations(playerDocuments, ({ one }) => ({
  player: one(players, {
    fields: [playerDocuments.playerId],
    references: [players.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  player: one(players, {
    fields: [payments.playerId],
    references: [players.id],
  }),
}));

export const paymentHistoryRelations = relations(paymentHistory, ({ one }) => ({
  player: one(players, {
    fields: [paymentHistory.playerId],
    references: [players.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  player: one(players, {
    fields: [sessions.playerId],
    references: [players.id],
  }),
}));

// Types
export type User = typeof users.$inferSelect;
export const insertUserSchema = createInsertSchema(users);
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Player = typeof players.$inferSelect;
export const insertPlayerSchema = createInsertSchema(players).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  sessionsAttended: true,
  subscriptionStatus: true,
} as any);
export type InsertPlayer = z.infer<typeof insertPlayerSchema>;

export type PlayerDocument = typeof playerDocuments.$inferSelect;
export const insertPlayerDocumentSchema = createInsertSchema(playerDocuments);
export type InsertPlayerDocument = z.infer<typeof insertPlayerDocumentSchema>;

export type Payment = typeof payments.$inferSelect;
export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
  receiptNumber: true,
} as any);
export type InsertPayment = z.infer<typeof insertPaymentSchema>;

export type PaymentHistory = typeof paymentHistory.$inferSelect;
export const insertPaymentHistorySchema = createInsertSchema(paymentHistory).omit({
  id: true,
  createdAt: true,
  archivedAt: true,
} as any);
export type InsertPaymentHistory = z.infer<typeof insertPaymentHistorySchema>;

export type Session = typeof sessions.$inferSelect;
export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
} as any);
export type InsertSession = z.infer<typeof insertSessionSchema>;

// Activity display mapping
export const ACTIVITY_DISPLAY = {
  karate: { emoji: '🥋', label: 'Karate' },
  kickboxing: { emoji: '🥊', label: 'Kickboxing' },
  football: { emoji: '⚽', label: 'Football' },
  swimming: { emoji: '🏊🏼', label: 'Swimming' },
  zumba: { emoji: '💃', label: 'Zumba' },
  aerobics: { emoji: '🏋🏻‍♂️', label: 'Aerobics' },
  crossfit: { emoji: '🏋🏻‍♂️', label: 'CrossFit' },
  gymnastics: { emoji: '👯‍♀️', label: 'Gymnastics' },
  quran_memorization: { emoji: '📖', label: 'Quran Memorization' },
  kindergarten: { emoji: '🎒', label: 'Kindergarten' },
} as const;
