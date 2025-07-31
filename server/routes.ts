import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertPlayerSchema, insertPaymentSchema, insertSessionSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'client/public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only .png, .jpg, .jpeg and .pdf format allowed!'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Dashboard routes
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard statistics" });
    }
  });

  app.get("/api/dashboard/upcoming-renewals", async (req, res) => {
    try {
      const renewals = await storage.getUpcomingRenewals();
      res.json(renewals);
    } catch (error) {
      console.error("Error fetching upcoming renewals:", error);
      res.status(500).json({ message: "Failed to fetch upcoming renewals" });
    }
  });

  app.get("/api/dashboard/recent-activities", async (req, res) => {
    try {
      const activities = await storage.getRecentActivities();
      res.json(activities);
    } catch (error) {
      console.error("Error fetching recent activities:", error);
      res.status(500).json({ message: "Failed to fetch recent activities" });
    }
  });

  app.get("/api/dashboard/renewal-notifications", async (req, res) => {
    try {
      const notifications = await storage.getRenewalNotifications();
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching renewal notifications:", error);
      res.status(500).json({ message: "Failed to fetch renewal notifications" });
    }
  });

  // Player routes
  app.get("/api/players", async (req, res) => {
    try {
      const { activity } = req.query;
      let players;
      
      if (activity && typeof activity === 'string') {
        players = await storage.getPlayersByActivity(activity);
      } else {
        players = await storage.getPlayers();
      }
      
      res.json(players);
    } catch (error) {
      console.error("Error fetching players:", error);
      res.status(500).json({ message: "Failed to fetch players" });
    }
  });

  app.get("/api/players/:id", async (req, res) => {
    try {
      const player = await storage.getPlayer(req.params.id);
      if (!player) {
        return res.status(404).json({ message: "Player not found" });
      }
      
      // Get player documents and payments
      const documents = await storage.getPlayerDocuments(player.id);
      const payments = await storage.getPlayerPayments(player.id);
      const sessions = await storage.getPlayerSessions(player.id);
      
      res.json({
        ...player,
        documents,
        payments,
        sessions
      });
    } catch (error) {
      console.error("Error fetching player:", error);
      res.status(500).json({ message: "Failed to fetch player details" });
    }
  });

  app.post("/api/players", upload.fields([
    { name: 'idDocument', maxCount: 1 },
    { name: 'medicalForm', maxCount: 1 }
  ]), async (req, res) => {
    try {
      // Parse subscription date and calculate renewal date (subscription date + 1 month)
      const subscriptionDate = new Date(req.body.subscriptionDate);
      const renewalDate = new Date(subscriptionDate);
      renewalDate.setMonth(renewalDate.getMonth() + 1);

      // Validate player data
      const playerData = insertPlayerSchema.parse({
        fullName: req.body.fullName,
        dateOfBirth: req.body.dateOfBirth,
        phoneNumber: req.body.phoneNumber || null,
        email: req.body.email || null,
        activity: req.body.activity,
        subscriptionDate: subscriptionDate,
        renewalDate: renewalDate,
        totalSessionsAllowed: parseInt(req.body.totalSessionsAllowed) || 8,
        monthlySubscriptionFee: Array.isArray(req.body.subscriptionFee) ? req.body.subscriptionFee[0] : (req.body.subscriptionFee || "200"),
        discountPercentage: Array.isArray(req.body.discountPercentage) ? req.body.discountPercentage[0] : (req.body.discountPercentage || "0"),
        specialNotes: req.body.specialNotes || null,
      });

      const player = await storage.createPlayer(playerData);

      // Handle file uploads
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      
      if (files.idDocument) {
        const file = files.idDocument[0];
        await storage.createPlayerDocument({
          playerId: player.id,
          documentType: 'id',
          fileName: file.originalname,
          filePath: `/uploads/${file.filename}`,
          fileSize: file.size,
          mimeType: file.mimetype,
        });
      }

      if (files.medicalForm) {
        const file = files.medicalForm[0];
        await storage.createPlayerDocument({
          playerId: player.id,
          documentType: 'medical_form',
          fileName: file.originalname,
          filePath: `/uploads/${file.filename}`,
          fileSize: file.size,
          mimeType: file.mimetype,
        });
      }

      // Create initial payment record if amount paid is provided and > 0
      const subscriptionFee = Array.isArray(req.body.subscriptionFee) ? req.body.subscriptionFee[0] : (req.body.subscriptionFee || "200");
      const amountPaidInput = Array.isArray(req.body.amountPaid) ? req.body.amountPaid[0] : (req.body.amountPaid || '0');
      const amountPaid = parseFloat(amountPaidInput);
      
      if (subscriptionFee && amountPaid > 0) {
        const paymentData = {
          playerId: player.id,
          subscriptionFee: subscriptionFee,
          amountPaid: amountPaid.toString(),
          remainingBalance: (parseFloat(subscriptionFee) - amountPaid).toString(),
          paymentMethod: Array.isArray(req.body.paymentMethod) ? req.body.paymentMethod[0] : (req.body.paymentMethod || 'cash'),
          description: 'Initial subscription payment',
        };

        await storage.createPayment(paymentData);
      }

      res.status(201).json(player);
    } catch (error) {
      console.error("Error creating player:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to create player" });
    }
  });

  app.put("/api/players/:id", async (req, res) => {
    try {
      // Convert date strings to Date objects and calculate renewal date if subscription date is provided
      let updateData = { ...req.body };
      
      if (req.body.subscriptionDate) {
        updateData.subscriptionDate = new Date(req.body.subscriptionDate);
        const renewalDate = new Date(updateData.subscriptionDate);
        renewalDate.setMonth(renewalDate.getMonth() + 1);
        updateData.renewalDate = renewalDate;
      }
      
      if (req.body.subscriptionEndDate) {
        updateData.subscriptionEndDate = new Date(req.body.subscriptionEndDate);
      }
      
      if (req.body.pausedDate) {
        updateData.pausedDate = new Date(req.body.pausedDate);
      }

      const playerData = insertPlayerSchema.partial().parse(updateData);
      const player = await storage.updatePlayer(req.params.id, playerData);
      
      if (!player) {
        return res.status(404).json({ message: "Player not found" });
      }
      
      res.json(player);
    } catch (error) {
      console.error("Error updating player:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to update player" });
    }
  });

  // Player renewal route
  app.post("/api/players/:id/renew", async (req, res) => {
    try {
      const { id } = req.params;
      const { 
        subscriptionFee, 
        totalSessionsAllowed, 
        subscriptionStartDate,
        subscriptionEndDate,
        amountPaid = 0, 
        paymentMethod = 'cash', 
        description = 'Subscription renewal' 
      } = req.body;
      
      // Get current player
      const currentPlayer = await storage.getPlayer(id);
      if (!currentPlayer) {
        return res.status(404).json({ message: "Player not found" });
      }
      
      // Use provided dates or calculate new dates
      const newSubscriptionDate = subscriptionStartDate ? new Date(subscriptionStartDate) : new Date();
      const newRenewalDate = subscriptionEndDate ? new Date(subscriptionEndDate) : (() => {
        const calculated = new Date(newSubscriptionDate);
        calculated.setMonth(calculated.getMonth() + 1);
        return calculated;
      })();
      
      // Reset player data for renewal
      const renewalData = {
        subscriptionDate: newSubscriptionDate,
        renewalDate: newRenewalDate,
        subscriptionEndDate: newRenewalDate, // Use the renewal date as end date
        subscriptionStatus: 'active' as any,
        sessionsAttended: 0,
        totalSessionsAllowed: totalSessionsAllowed || currentPlayer.totalSessionsAllowed,
        monthlySubscriptionFee: subscriptionFee || currentPlayer.monthlySubscriptionFee,
        pausedDate: null,
        pauseReason: null,
        updatedAt: new Date()
      };
      
      // Update player
      const updatedPlayer = await storage.updatePlayer(id, renewalData);
      
      // Calculate current subscription balance first
      const currentSubscriptionFee = parseFloat(currentPlayer.monthlySubscriptionFee || "0");
      const currentPayments = await storage.getPlayerPayments(id);
      const totalPaidForCurrent = currentPayments.reduce((sum: number, payment: any) => 
        sum + parseFloat(payment.amountPaid || "0"), 0);
      const currentRemainingBalance = Math.max(0, currentSubscriptionFee - totalPaidForCurrent);
      
      // Validation: If there's remaining balance and no payment provided, require payment
      if (currentRemainingBalance > 0 && parseFloat(amountPaid) === 0) {
        return res.status(400).json({ 
          message: `Cannot renew subscription. Outstanding balance of $${currentRemainingBalance.toFixed(2)} must be paid first. Minimum payment required: $${currentRemainingBalance.toFixed(2)}`,
          outstandingBalance: currentRemainingBalance,
          minimumPayment: currentRemainingBalance
        });
      }
      
      // Validation: If payment is less than remaining balance, require full remaining amount
      if (currentRemainingBalance > 0 && parseFloat(amountPaid) < currentRemainingBalance) {
        return res.status(400).json({ 
          message: `Payment of $${parseFloat(amountPaid).toFixed(2)} is insufficient. Outstanding balance of $${currentRemainingBalance.toFixed(2)} must be paid in full to renew. Minimum payment required: $${currentRemainingBalance.toFixed(2)}`,
          outstandingBalance: currentRemainingBalance,
          minimumPayment: currentRemainingBalance,
          providedPayment: parseFloat(amountPaid)
        });
      }
      
      // Create payment record if amount paid is provided
      if (amountPaid > 0) {
        // If there's an outstanding balance from current subscription, pay that first
        if (currentRemainingBalance > 0) {
          const amountForCurrentBalance = Math.min(parseFloat(amountPaid), currentRemainingBalance);
          const amountForNewSubscription = Math.max(0, parseFloat(amountPaid) - currentRemainingBalance);
          
          // Create payment for current subscription balance
          if (amountForCurrentBalance > 0) {
            const currentBalancePayment = {
              playerId: id,
              subscriptionFee: currentPlayer.monthlySubscriptionFee,
              amountPaid: amountForCurrentBalance.toString(),
              remainingBalance: Math.max(0, currentRemainingBalance - amountForCurrentBalance).toString(),
              paymentMethod: paymentMethod,
              description: "Payment for previous subscription balance",
            };
            await storage.createPayment(currentBalancePayment);
          }
          
          // Create payment for new subscription if there's remaining amount
          if (amountForNewSubscription > 0) {
            const newSubscriptionPayment = {
              playerId: id,
              subscriptionFee: renewalData.monthlySubscriptionFee,
              amountPaid: amountForNewSubscription.toString(),
              remainingBalance: (parseFloat(renewalData.monthlySubscriptionFee) - amountForNewSubscription).toString(),
              paymentMethod: paymentMethod,
              description: "Payment for new subscription period",
            };
            await storage.createPayment(newSubscriptionPayment);
          }
        } else {
          // No outstanding balance, payment goes to new subscription
          const paymentData = {
            playerId: id,
            subscriptionFee: renewalData.monthlySubscriptionFee,
            amountPaid: amountPaid.toString(),
            remainingBalance: (parseFloat(renewalData.monthlySubscriptionFee) - parseFloat(amountPaid)).toString(),
            paymentMethod: paymentMethod,
            description: "Payment for new subscription period",
          };
          await storage.createPayment(paymentData);
        }
      }
      
      res.json(updatedPlayer);
    } catch (error) {
      console.error("Error renewing player subscription:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to renew subscription" });
    }
  });

  app.delete("/api/players/:id", async (req, res) => {
    try {
      const success = await storage.deletePlayer(req.params.id);
      
      if (!success) {
        return res.status(404).json({ message: "Player not found" });
      }
      
      res.json({ message: "Player deleted successfully" });
    } catch (error) {
      console.error("Error deleting player:", error);
      res.status(500).json({ message: "Failed to delete player" });
    }
  });

  // Payment routes
  app.get("/api/payments", async (req, res) => {
    try {
      const playerId = req.query.playerId as string;
      if (playerId) {
        // Fetch payments for specific player
        const payments = await storage.getPlayerPayments(playerId);
        res.json(payments);
      } else {
        // Fetch all payments
        const payments = await storage.getPayments();
        res.json(payments);
      }
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  app.post("/api/payments", async (req, res) => {
    try {
      const paymentData = insertPaymentSchema.parse(req.body);
      const payment = await storage.createPayment(paymentData);
      res.status(201).json(payment);
    } catch (error) {
      console.error("Error creating payment:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to create payment" });
    }
  });

  app.post("/api/payments/additional", async (req, res) => {
    try {
      const { playerId, amountPaid, paymentMethod, description } = req.body;

      // Get player to access subscription fee
      const player = await storage.getPlayerById(playerId);
      if (!player) {
        return res.status(404).json({ message: "Player not found" });
      }

      // Get all payments for this player to calculate total paid
      const playerPayments = await storage.getPlayerPayments(playerId);
      
      // Use player's monthly subscription fee as the baseline
      const subscriptionFee = parseFloat(player.monthlySubscriptionFee);
      
      // Calculate total paid so far
      const totalPaidSoFar = playerPayments.reduce((sum: number, payment: any) => {
        return sum + parseFloat(payment.amountPaid);
      }, 0);
      
      const newAmountPaid = parseFloat(amountPaid);
      const newTotalPaid = totalPaidSoFar + newAmountPaid;
      const newRemainingBalance = Math.max(0, subscriptionFee - newTotalPaid);

      // Validate that the new payment doesn't exceed subscription fee
      if (newTotalPaid > subscriptionFee) {
        return res.status(400).json({ 
          message: `Payment amount exceeds subscription fee. Maximum payment allowed: $${(subscriptionFee - totalPaidSoFar).toFixed(2)}` 
        });
      }

      // Generate receipt number
      const receiptNumber = `RCT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const paymentData = {
        playerId: playerId,
        subscriptionFee: subscriptionFee.toString(),
        amountPaid: newAmountPaid.toString(),
        remainingBalance: newRemainingBalance.toString(),
        paymentMethod: paymentMethod,
        description: description || 'Additional subscription payment',
        receiptNumber: receiptNumber,
      };

      const payment = await storage.createPayment(paymentData);
      res.status(201).json(payment);
    } catch (error) {
      console.error("Error creating additional payment:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to create payment" });
    }
  });

  // Session routes
  app.get("/api/sessions", async (req, res) => {
    try {
      const sessions = await storage.getAllSessions();
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ message: "Failed to fetch sessions" });
    }
  });

  app.post("/api/sessions", async (req, res) => {
    try {
      // Convert date strings to Date objects before validation
      const sessionData = {
        playerId: req.body.playerId,
        sessionDate: new Date(req.body.sessionDate),
        scheduledStartTime: new Date(req.body.scheduledStartTime), 
        scheduledEndTime: new Date(req.body.scheduledEndTime),
        instructorName: req.body.instructorName || null,
        notes: req.body.notes || null,
        attendanceStatus: req.body.attendanceStatus || 'present',
        sessionStatus: req.body.sessionStatus || 'scheduled',
        actualStartTime: req.body.actualStartTime ? new Date(req.body.actualStartTime) : null,
        actualEndTime: req.body.actualEndTime ? new Date(req.body.actualEndTime) : null,
      };
      
      const session = await storage.createSession(sessionData);
      res.json(session);
    } catch (error: any) {
      console.error("Error creating session:", error);
      res.status(500).json({ message: "Failed to create session" });
    }
  });

  app.post("/api/sessions/:sessionId/attendance", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const { playerId, status, notes } = req.body;
      
      const session = await storage.markAttendance(sessionId, status, notes);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      
      res.json(session);
    } catch (error) {
      console.error("Error marking attendance:", error);
      res.status(500).json({ message: "Failed to mark attendance" });
    }
  });

  app.get("/api/sessions/player/:playerId", async (req, res) => {
    try {
      const { playerId } = req.params;
      const sessions = await storage.getPlayerSessions(playerId);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching player sessions:", error);
      res.status(500).json({ message: "Failed to fetch player sessions" });
    }
  });

  app.get("/api/payments/player/:playerId", async (req, res) => {
    try {
      const payments = await storage.getPlayerPayments(req.params.playerId);
      res.json(payments);
    } catch (error) {
      console.error("Error fetching player payments:", error);
      res.status(500).json({ message: "Failed to fetch player payments" });
    }
  });

  // Dashboard API routes
  app.get("/api/dashboard/renewal-notifications", async (req, res) => {
    try {
      const notifications = await storage.getRenewalNotifications();
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching renewal notifications:", error);
      res.status(500).json({ message: "Failed to fetch renewal notifications" });
    }
  });

  app.get("/api/dashboard/upcoming-renewals", async (req, res) => {
    try {
      const renewals = await storage.getUpcomingRenewals();
      res.json(renewals);
    } catch (error) {
      console.error("Error fetching upcoming renewals:", error);
      res.status(500).json({ message: "Failed to fetch upcoming renewals" });
    }
  });

  app.get("/api/dashboard/recent-activities", async (req, res) => {
    try {
      const activities = await storage.getRecentActivities();
      res.json(activities);
    } catch (error) {
      console.error("Error fetching recent activities:", error);
      res.status(500).json({ message: "Failed to fetch recent activities" });
    }
  });

  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });





  app.put("/api/sessions/:id", async (req, res) => {
    try {
      const sessionData = insertSessionSchema.partial().parse(req.body);
      const session = await storage.updateSession(req.params.id, sessionData);
      
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      
      res.json(session);
    } catch (error) {
      console.error("Error updating session:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to update session" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
