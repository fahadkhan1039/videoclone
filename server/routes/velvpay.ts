import { Router, Request, Response } from "express";
import { z } from "zod";
import { velvPayClient, type WebhookPayload } from "../lib/velvpay.js";

const router = Router();

// Validation schemas
const initiatePaymentSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  amount: z.union([ // Modified to accept string or number
    z.number().positive("Amount must be positive"),
    z.string().transform((val) => {
      const num = parseFloat(val);
      if (isNaN(num) || num <= 0) {
        throw new Error("Amount must be a positive number");
      }
      return num;
    })
  ]),
  redirectUrl: z.string().url("Valid redirect URL is required"),
  senderEmail: z.string().email("Valid sender email is required").optional(),
  receiverEmail: z.string().email("Valid receiver email is required").optional()
});

const createVirtualAccountSchema = z.object({
  amount: z.union([
    z.number().positive("Amount must be positive"),
    z.string().transform((val) => {
      const num = parseFloat(val);
      if (isNaN(num) || num <= 0) {
        throw new Error("Amount must be a positive number");
      }
      return num;
    })
  ]),
  email: z.string().email("Valid email is required"),
  validityTime: z.number().min(1).max(1440).optional() // 1 minute to 24 hours
});

const checkStatusSchema = z.object({
  reference: z.string().min(1, "Reference is required")
});

/**
 * POST /api/velvpay/initiate-payment
 * Initiate payment and get payment link
 */
router.post("/initiate-payment", async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validatedData = initiatePaymentSchema.parse(req.body);
    
    console.log("💰 Initiating payment:", {
      title: validatedData.title,
      amount: validatedData.amount,
      redirectUrl: validatedData.redirectUrl
    });
    
    // Call VelvPay API
    const result = await velvPayClient.initiatePayment({
      title: validatedData.title,
      description: validatedData.description,
      amount: validatedData.amount,
      redirectUrl: validatedData.redirectUrl
    });
    
    console.log("✅ Payment initiated successfully:", result);
    
    res.json({
      status: "success",
      message: "Payment initiated successfully",
      data: {
        paymentLink: result.paymentLink,
        transactionId: result.transactionId,
        status: result.status
      }
    });
    
  } catch (error: any) {
    console.error("❌ Payment initiation error:", error);
    
    if (error.name === "ZodError") {
      return res.status(400).json({
        status: "error",
        message: "Validation failed",
        errors: error.errors
      });
    }
    
    res.status(500).json({
      status: "error",
      message: error.message || "Failed to initiate payment"
    });
  }
});

/**
 * POST /api/velvpay/create-virtual-account
 * Create virtual account for payment collection
 */
router.post("/create-virtual-account", async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validatedData = createVirtualAccountSchema.parse(req.body);
    
    console.log("🏦 Creating virtual account:", {
      amount: validatedData.amount,
      email: validatedData.email
    });
    
    // Call VelvPay API
    const result = await velvPayClient.createVirtualAccount({
      amount: validatedData.amount,
      email: validatedData.email
    });
    
    console.log("✅ Virtual account created successfully:", result);
    
    res.json({
      status: "success",
      message: "Virtual account created successfully",
      data: {
        accountNumber: result.accountNumber,
        bankName: result.bankName,
        expiryTime: result.expiryTime,
        amount: result.amount,
        status: result.status
      }
    });
    
  } catch (error: any) {
    console.error("❌ Virtual account creation error:", error);
    
    if (error.name === "ZodError") {
      return res.status(400).json({
        status: "error",
        message: "Validation failed",
        errors: error.errors
      });
    }
    
    res.status(500).json({
      status: "error",
      message: error.message || "Failed to create virtual account"
    });
  }
});

/**
 * POST /api/velvpay/check-status
 * Check the status of a payment or fund request
 */
router.post("/check-status", async (req: Request, res: Response) => {
  try {
    const validatedData = checkStatusSchema.parse(req.body);
    
    console.log("🔍 Checking payment status:", validatedData);
    
    const statusData = await velvPayClient.checkFundRequestStatus(validatedData.reference);
    
    res.json({
      status: "success",
      message: "Payment status retrieved successfully",
      data: statusData
    });
  } catch (error: any) {
    console.error("❌ Payment status check failed:", error);
    res.status(500).json({
      status: "error",
      message: error.message || "Failed to check payment status"
    });
  }
});

/**
 * POST /api/velvpay/webhook
 * Handle webhook notifications from VelvPay
 */
router.post("/webhook", async (req: Request, res: Response) => {
  try {
    const webhookData = req.body as WebhookPayload;
    
    console.log("🔔 VelvPay Webhook received:", {
      status: webhookData.status,
      transactionId: webhookData.data?.transactionId,
      amount: webhookData.data?.amount
    });
    
    // Verify webhook signature (if implemented by VelvPay)
    const signature = req.headers["x-velvpay-signature"] as string;
    if (signature && !velvPayClient.verifyWebhookSignature(webhookData, signature)) {
      console.error("❌ Invalid webhook signature");
      return res.status(401).json({
        status: "error",
        message: "Invalid signature"
      });
    }
    
    // Process webhook based on status
    switch (webhookData.status) {
      case "success":
        console.log("✅ Payment successful:", webhookData.data);
        // TODO: Update your database with successful payment
        // await updatePaymentStatus(webhookData.data.transactionId, "completed");
        break;
        
      case "pending":
        console.log("⏳ Payment pending:", webhookData.data);
        // TODO: Update your database with pending payment
        // await updatePaymentStatus(webhookData.data.transactionId, "pending");
        break;
        
      case "failed":
        console.log("❌ Payment failed:", webhookData.data);
        // TODO: Update your database with failed payment
        // await updatePaymentStatus(webhookData.data.transactionId, "failed");
        break;
        
      default:
        console.log("❓ Unknown webhook status:", webhookData.status);
    }
    
    // Send success response to VelvPay
    res.json({
      status: "success",
      message: "Webhook processed successfully"
    });
    
  } catch (error: any) {
    console.error("❌ Webhook processing error:", error);
    
    res.status(500).json({
      status: "error",
      message: "Failed to process webhook"
    });
  }
});

/**
 * GET /api/velvpay/health
 * Health check endpoint
 */
router.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "success",
    message: "VelvPay integration is healthy",
    timestamp: new Date().toISOString()
  });
});

export default router; 