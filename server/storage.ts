import { nanoid } from "nanoid";
import { 
  players, 
  playerDocuments, 
  payments, 
  paymentHistory,
  sessions,
  users,
  type Player, 
  type InsertPlayer,
  type PlayerDocument,
  type InsertPlayerDocument,
  type Payment,
  type InsertPayment,
  type PaymentHistory,
  type InsertPaymentHistory,
  type Session,
  type InsertSession,
  type User,
  type InsertUser
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, sql, and, gte, lte, count } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Players
  getPlayer(id: string): Promise<Player | undefined>;
  getPlayerById(id: string): Promise<Player | undefined>;
  getPlayers(): Promise<Player[]>;
  getPlayersByActivity(activity: string): Promise<Player[]>;
  createPlayer(player: InsertPlayer): Promise<Player>;
  updatePlayer(id: string, player: Partial<InsertPlayer>): Promise<Player | undefined>;
  deletePlayer(id: string): Promise<boolean>;
  
  // Player Documents
  getPlayerDocuments(playerId: string): Promise<PlayerDocument[]>;
  createPlayerDocument(document: InsertPlayerDocument): Promise<PlayerDocument>;
  deletePlayerDocument(id: string): Promise<boolean>;
  
  // Payments
  getPayment(id: string): Promise<Payment | undefined>;
  getPayments(): Promise<Payment[]>;
  getPlayerPayments(playerId: string): Promise<Payment[]>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: string, payment: Partial<InsertPayment>): Promise<Payment | undefined>;
  
  // Payment History
  getPlayerPaymentHistory(playerId: string): Promise<PaymentHistory[]>;
  archivePlayerPayments(playerId: string, subscriptionPeriodStart: Date, subscriptionPeriodEnd: Date): Promise<void>;
  clearPlayerCurrentPayments(playerId: string): Promise<void>;
  
  // Sessions
  getPlayerSessions(playerId: string): Promise<Session[]>;
  getAllSessions(): Promise<Session[]>;
  createSession(session: InsertSession): Promise<Session>;
  updateSession(id: string, session: Partial<InsertSession>): Promise<Session | undefined>;
  markAttendance(sessionId: string, attendanceStatus: string, notes?: string): Promise<Session | undefined>;
  
  // Dashboard Statistics
  getDashboardStats(): Promise<{
    totalPlayers: number;
    activeSubscriptions: number;
    pendingPayments: string;
    monthlyRevenue: string;
    playersByActivity: Array<{ activity: string; count: number }>;
  }>;
  
  // Reports
  getUpcomingRenewals(): Promise<Array<Player & { sessionsLeft: number }>>;
  getRecentActivities(): Promise<Array<{
    type: string;
    description: string;
    timestamp: Date;
    playerId?: string;
    playerName?: string;
  }>>;
  getRenewalNotifications(): Promise<Array<{
    playerId: string;
    playerName: string;
    activity: string;
    renewalDate: Date;
    daysUntilRenewal: number;
    sessionsLeft: number;
    subscriptionStatus: string;
    reason: 'sessions_low' | 'renewal_due';
  }>>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = nanoid();
    await db.insert(users).values({ ...insertUser, id });
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getPlayer(id: string): Promise<Player | undefined> {
    const [player] = await db.select().from(players).where(eq(players.id, id));
    return player || undefined;
  }

  async getPlayerById(id: string): Promise<Player | undefined> {
    const [player] = await db.select().from(players).where(eq(players.id, id));
    return player || undefined;
  }

  async getPlayers(): Promise<Player[]> {
    await this.updateExpiredSubscriptions();
    return await db.select().from(players).orderBy(desc(players.createdAt));
  }

  async getPlayersByActivity(activity: string): Promise<Player[]> {
    await this.updateExpiredSubscriptions();
    return await db.select().from(players).where(eq(players.activity, activity as any));
  }

  async createPlayer(insertPlayer: InsertPlayer): Promise<Player> {
    const id = nanoid();
    await db.insert(players).values({
      ...insertPlayer,
      id,
      renewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    } as any);
    const [player] = await db.select().from(players).where(eq(players.id, id));
    return player;
  }

  async updatePlayer(id: string, playerUpdate: Partial<InsertPlayer>): Promise<Player | undefined> {
    await db
      .update(players)
      .set({ ...playerUpdate, updatedAt: new Date() })
      .where(eq(players.id, id));
    const [player] = await db.select().from(players).where(eq(players.id, id));
    return player || undefined;
  }

  async deletePlayer(id: string): Promise<boolean> {
    const result = await db.delete(players).where(eq(players.id, id));
    return (result[0]?.affectedRows ?? 0) > 0;
  }

  async getPlayerDocuments(playerId: string): Promise<PlayerDocument[]> {
    return await db.select().from(playerDocuments).where(eq(playerDocuments.playerId, playerId));
  }

  async getPlayerDocument(id: string): Promise<PlayerDocument | null> {
    const [doc] = await db.select().from(playerDocuments).where(eq(playerDocuments.id, id));
    return doc || null;
  }

  async createPlayerDocument(document: InsertPlayerDocument): Promise<PlayerDocument> {
    const id = nanoid();
    await db.insert(playerDocuments).values({ ...document, id } as any);
    const [doc] = await db.select().from(playerDocuments).where(eq(playerDocuments.id, id));
    return doc;
  }

  async deletePlayerDocument(id: string): Promise<boolean> {
    const result = await db.delete(playerDocuments).where(eq(playerDocuments.id, id));
    return (result[0]?.affectedRows ?? 0) > 0;
  }

  async getPayment(id: string): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.id, id));
    return payment || undefined;
  }

  async getPayments(): Promise<Payment[]> {
    return await db
      .select({
        id: payments.id,
        playerId: payments.playerId,
        subscriptionFee: payments.subscriptionFee,
        amountPaid: payments.amountPaid,
        remainingBalance: payments.remainingBalance,
        paymentMethod: payments.paymentMethod,
        paymentStatus: payments.paymentStatus,
        paymentDate: payments.paymentDate,
        receiptNumber: payments.receiptNumber,
        description: payments.description,
        createdAt: payments.createdAt,
        playerName: players.fullName,
        activity: players.activity,
      })
      .from(payments)
      .leftJoin(players, eq(payments.playerId, players.id))
      .orderBy(desc(payments.createdAt));
  }

  async getPlayerPayments(playerId: string): Promise<Payment[]> {
    return await db.select().from(payments).where(eq(payments.playerId, playerId)).orderBy(desc(payments.createdAt));
  }

  async createPayment(insertPayment: InsertPayment): Promise<Payment> {
    const id = nanoid();
    const receiptNumber = `E1-${new Date().getFullYear()}-${Date.now()}`;
    await db.insert(payments).values({
      ...insertPayment,
      id,
      receiptNumber,
    } as any);
    const [payment] = await db.select().from(payments).where(eq(payments.id, id));
    return payment;
  }

  async updatePayment(id: string, paymentUpdate: Partial<InsertPayment>): Promise<Payment | undefined> {
    await db
      .update(payments)
      .set(paymentUpdate)
      .where(eq(payments.id, id));
    const [payment] = await db.select().from(payments).where(eq(payments.id, id));
    return payment || undefined;
  }

  async getPlayerSessions(playerId: string): Promise<Session[]> {
    return await db.select().from(sessions).where(eq(sessions.playerId, playerId)).orderBy(desc(sessions.sessionDate));
  }

  async getAllSessions(): Promise<Session[]> {
    return await db
      .select({
        id: sessions.id,
        playerId: sessions.playerId,
        sessionDate: sessions.sessionDate,
        scheduledStartTime: sessions.scheduledStartTime,
        scheduledEndTime: sessions.scheduledEndTime,
        actualStartTime: sessions.actualStartTime,
        actualEndTime: sessions.actualEndTime,
        attendanceStatus: sessions.attendanceStatus,
        sessionStatus: sessions.sessionStatus,
        instructorName: sessions.instructorName,
        notes: sessions.notes,
        createdAt: sessions.createdAt,
        playerName: players.fullName,
        activity: players.activity,
      })
      .from(sessions)
      .leftJoin(players, eq(sessions.playerId, players.id))
      .orderBy(desc(sessions.sessionDate));
  }

  async createSession(session: InsertSession): Promise<Session> {
    const id = nanoid();
    await db.insert(sessions).values({ ...session, id } as any);
    const [sess] = await db.select().from(sessions).where(eq(sessions.id, id));
    
    // Update player's sessions attended count if attendance is marked as present OR late
    const attendanceStatus = (session as any).attendanceStatus;
    if (sess && (attendanceStatus === 'present' || attendanceStatus === 'late')) {
      await db
        .update(players)
        .set({ 
          sessionsAttended: sql`${players.sessionsAttended} + 1`,
          updatedAt: new Date()
        })
        .where(eq(players.id, sess.playerId));
    }
    
    return sess;
  }

  async updateSession(id: string, sessionUpdate: Partial<InsertSession>): Promise<Session | undefined> {
    const [existingSession] = await db.select().from(sessions).where(eq(sessions.id, id));
    
    await db
      .update(sessions)
      .set(sessionUpdate)
      .where(eq(sessions.id, id));
      
    const [selectedSession] = await db.select().from(sessions).where(eq(sessions.id, id));

    if (existingSession && selectedSession) {
      const oldStatus = existingSession.attendanceStatus;
      const newStatus = selectedSession.attendanceStatus;
      // Both 'present' and 'late' count as attended
      const wasAttended = oldStatus === 'present' || oldStatus === 'late';
      const isAttended = newStatus === 'present' || newStatus === 'late';

      if (!wasAttended && isAttended) {
        await db.update(players)
          .set({ sessionsAttended: sql`${players.sessionsAttended} + 1`, updatedAt: new Date() })
          .where(eq(players.id, existingSession.playerId));
      } else if (wasAttended && !isAttended) {
        await db.update(players)
          .set({ sessionsAttended: sql`GREATEST(0, ${players.sessionsAttended} - 1)`, updatedAt: new Date() })
          .where(eq(players.id, existingSession.playerId));
      }
    }

    return selectedSession || undefined;
  }

  async markAttendance(sessionId: string, attendanceStatus: string, notes?: string): Promise<Session | undefined> {
    const [existingSession] = await db.select().from(sessions).where(eq(sessions.id, sessionId));

    // 'present' and 'late' both mark the session as attended
    const isAttendedStatus = attendanceStatus === 'present' || attendanceStatus === 'late';

    await db
      .update(sessions)
      .set({ 
        attendanceStatus: attendanceStatus as any,
        sessionStatus: isAttendedStatus ? 'attended' : 'missed' as any,
        notes: notes,
      })
      .where(eq(sessions.id, sessionId));
      
    const [session] = await db.select().from(sessions).where(eq(sessions.id, sessionId));

    if (existingSession && session) {
      const oldStatus = existingSession.attendanceStatus;
      const newStatus = session.attendanceStatus;
      // Both 'present' and 'late' count as attended
      const wasAttended = oldStatus === 'present' || oldStatus === 'late';
      const nowAttended = newStatus === 'present' || newStatus === 'late';

      if (!wasAttended && nowAttended) {
        await db.update(players)
          .set({ sessionsAttended: sql`${players.sessionsAttended} + 1`, updatedAt: new Date() })
          .where(eq(players.id, session.playerId));
      } else if (wasAttended && !nowAttended) {
        await db.update(players)
          .set({ sessionsAttended: sql`GREATEST(0, ${players.sessionsAttended} - 1)`, updatedAt: new Date() })
          .where(eq(players.id, session.playerId));
      }
    }

    return session || undefined;
  }

  // Auto-update subscription statuses based on end dates
  private async updateExpiredSubscriptions(): Promise<void> {
    const now = new Date();
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    // Mark as expired: subscriptionEndDate has passed and still active
    await db
      .update(players)
      .set({ subscriptionStatus: 'expired' as any, updatedAt: new Date() })
      .where(
        and(
          sql`${players.subscriptionEndDate} < ${now}`,
          sql`${players.subscriptionEndDate} IS NOT NULL`,
          sql`${players.subscriptionStatus} IN ('active', 'renewal_due')`
        )
      );

    // Mark as renewal_due: subscriptionEndDate is within 3 days and still active
    await db
      .update(players)
      .set({ subscriptionStatus: 'renewal_due' as any, updatedAt: new Date() })
      .where(
        and(
          sql`${players.subscriptionEndDate} >= ${now}`,
          sql`${players.subscriptionEndDate} <= ${threeDaysFromNow}`,
          sql`${players.subscriptionEndDate} IS NOT NULL`,
          eq(players.subscriptionStatus, 'active')
        )
      );
  }

  async getDashboardStats() {
    // Auto-update subscription statuses before computing stats
    await this.updateExpiredSubscriptions();

    const totalPlayersResult = await db.select({ count: count() }).from(players);
    const totalPlayers = totalPlayersResult[0].count;

    const activeSubscriptionsResult = await db
      .select({ count: count() })
      .from(players)
      .where(eq(players.subscriptionStatus, 'active'));
    const activeSubscriptions = activeSubscriptionsResult[0].count;

    const pendingPaymentsResult = await db
      .select({ 
        total: sql<string>`COALESCE(CAST(SUM(${payments.remainingBalance}) AS CHAR), '0')`
      })
      .from(payments)
      .where(sql`${payments.remainingBalance} > 0`);
    const pendingPayments = pendingPaymentsResult[0].total || '0';

    const monthlyRevenueResult = await db
      .select({ 
        total: sql<string>`COALESCE(CAST(SUM(${payments.amountPaid}) AS CHAR), '0')`
      })
      .from(payments)
      .where(gte(payments.paymentDate, new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
    const monthlyRevenue = monthlyRevenueResult[0].total || '0';

    const playersByActivityResult = await db
      .select({
        activity: players.activity,
        count: count()
      })
      .from(players)
      .groupBy(players.activity);

    return {
      totalPlayers,
      activeSubscriptions,
      pendingPayments,
      monthlyRevenue,
      playersByActivity: playersByActivityResult,
    };
  }

  async getUpcomingRenewals(): Promise<Array<Player & { sessionsLeft: number }>> {
    // Auto-update statuses first
    await this.updateExpiredSubscriptions();

    const upcomingRenewals = await db
      .select()
      .from(players)
      .where(
        and(
          lte(players.renewalDate, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)), // Within 7 days
          sql`${players.subscriptionStatus} IN ('active', 'renewal_due')`
        )
      )
      .orderBy(asc(players.renewalDate));

    return upcomingRenewals.map((player: any) => ({
      ...player,
      sessionsLeft: Math.max(0, player.totalSessionsAllowed - player.sessionsAttended)
    }));
  }

  async getRecentActivities() {
    // Get recent player registrations
    const recentPlayers = await db
      .select({
        id: players.id,
        fullName: players.fullName,
        activity: players.activity,
        createdAt: players.createdAt
      })
      .from(players)
      .orderBy(desc(players.createdAt))
      .limit(5);

    // Get recent payments
    const recentPayments = await db
      .select({
        id: payments.id,
        playerId: payments.playerId,
        amountPaid: payments.amountPaid,
        createdAt: payments.createdAt
      })
      .from(payments)
      .innerJoin(players, eq(payments.playerId, players.id))
      .orderBy(desc(payments.createdAt))
      .limit(5);

    const activities = [
      ...recentPlayers.map((player: any) => ({
        type: 'registration',
        description: `New player registration: ${player.fullName}`,
        timestamp: player.createdAt,
        playerId: player.id,
        playerName: player.fullName
      })),
      ...recentPayments.map((payment: any) => ({
        type: 'payment',
        description: `Payment received: $${payment.amountPaid}`,
        timestamp: payment.createdAt,
        playerId: payment.playerId,
        playerName: ''
      }))
    ];

    return activities
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 10);
  }

  async getRenewalNotifications() {
    // Auto-update statuses first
    await this.updateExpiredSubscriptions();

    // Get all active + renewal_due + expired players that need attention
    const allActivePlayers = await db
      .select()
      .from(players)
      .where(sql`${players.subscriptionStatus} IN ('active', 'renewal_due', 'expired')`)
      .orderBy(asc(players.renewalDate));

    const now = new Date();
    const notifications: any[] = [];

    for (const player of allActivePlayers) {
      const renewalDate = player.renewalDate ? new Date(player.renewalDate) : null;
      const endDate = player.subscriptionEndDate ? new Date(player.subscriptionEndDate) : renewalDate;
      const referenceDate = endDate || renewalDate;
      const daysUntilRenewal = referenceDate
        ? Math.ceil((referenceDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        : 0;
      const sessionsLeft = Math.max(0, player.totalSessionsAllowed - player.sessionsAttended);
      
      // Only show notifications for players who actually need renewal or have low sessions
      let shouldNotify = false;
      let reason: 'sessions_low' | 'renewal_due' = 'sessions_low';

      // Expired subscriptions always show
      if (player.subscriptionStatus === 'expired' || daysUntilRenewal < 0) {
        shouldNotify = true;
        reason = 'renewal_due';
      }
      // Renewal due status or within 3 days
      else if (player.subscriptionStatus === 'renewal_due' || daysUntilRenewal <= 3) {
        shouldNotify = true;
        reason = 'renewal_due';
      }
      // Sessions critically low (3 or fewer)
      else if (sessionsLeft <= 3) {
        shouldNotify = true;
        reason = 'sessions_low';
      }

      if (shouldNotify) {
        notifications.push({
          playerId: player.id,
          playerName: player.fullName,
          activity: player.activity,
          renewalDate: player.renewalDate,
          daysUntilRenewal,
          sessionsLeft,
          subscriptionStatus: player.subscriptionStatus,
          reason
        });
      }
    }

    // Sort by urgency: renewal_due first, then by days/sessions
    notifications.sort((a, b) => {
      if (a.reason === 'renewal_due' && b.reason !== 'renewal_due') return -1;
      if (b.reason === 'renewal_due' && a.reason !== 'renewal_due') return 1;
      
      if (a.reason === 'renewal_due') {
        return a.daysUntilRenewal - b.daysUntilRenewal;
      } else {
        return a.sessionsLeft - b.sessionsLeft;
      }
    });

    return notifications;
  }

  // Payment History methods
  async getPlayerPaymentHistory(playerId: string): Promise<PaymentHistory[]> {
    return await db
      .select()
      .from(paymentHistory)
      .where(eq(paymentHistory.playerId, playerId))
      .orderBy(desc(paymentHistory.archivedAt));
  }

  async archivePlayerPayments(playerId: string, subscriptionPeriodStart: Date, subscriptionPeriodEnd: Date): Promise<void> {
    // Get all current payments for the player
    const currentPayments = await db
      .select()
      .from(payments)
      .where(eq(payments.playerId, playerId));

    // Archive each payment
    for (const payment of currentPayments) {
      const id = nanoid();
      await db.insert(paymentHistory).values({
        id,
        playerId: payment.playerId,
        subscriptionFee: payment.subscriptionFee,
        amountPaid: payment.amountPaid,
        remainingBalance: payment.remainingBalance,
        paymentMethod: payment.paymentMethod,
        paymentStatus: payment.paymentStatus,
        paymentDate: payment.paymentDate,
        description: payment.description,
        receiptNumber: payment.receiptNumber,
        subscriptionPeriodStart,
        subscriptionPeriodEnd,
        createdAt: payment.createdAt,
      });
    }
  }

  async clearPlayerCurrentPayments(playerId: string): Promise<void> {
    await db
      .delete(payments)
      .where(eq(payments.playerId, playerId));
  }
}

export const storage = new DatabaseStorage();
