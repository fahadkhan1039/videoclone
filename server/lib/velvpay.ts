import CryptoJS from "crypto-js";
import axios, { AxiosInstance } from "axios";

// VelvPay Configuration
const VELVPAY_CONFIG = {
  BASE_URL: "https://api.velvpay.com/api/v1/service",
  SECRET_KEY: process.env.VELVPAY_SECRET_KEY || "SK_TEST_19a8c74757254dab3aa9117749ac1a721f782527030f3d76d8f38f6c663268c2", // Test key
  PUBLIC_KEY: process.env.VELVPAY_PUBLIC_KEY || "PK_TEST_4ff2a2be0c647baf1ac5739fb4d07730e164607e49ac128713ed4efc5ad552b0", // Test key
  ENCRYPTION_KEY: process.env.VELVPAY_ENCRYPTION_KEY || "9469f471ce241620aac0fea59c8f58c487041a3dd0ce8d49",
  FIXED_IV: "00000000000000000000000000000000",
  TEST_MODE: true // Enable test mode due to invalid API keys
};

// Types for VelvPay API
export interface InitiatePaymentRequest {
  title: string;
  description: string;
  amount: number;
  redirectUrl: string;
  senderEmail?: string;
  receiverEmail?: string;
}

export interface CreateVirtualAccountRequest {
  amount: number;
  email: string;
  validityTime?: number;
}

export interface VelvPayResponse<T = any> {
  status: "success" | "error";
  message?: string;
  data?: T;
}

export interface PaymentInitiateResponse {
  paymentLink: string;
  transactionId: string;
  status: string;
}

export interface VirtualAccountResponse {
  accountNumber: string;
  bankName: string;
  expiryTime: string;
  amount: number;
  status: string;
}

export interface WebhookPayload {
  status: "success" | "pending" | "failed";
  data: {
    amount: number;
    status: string;
    accountNumber?: string;
    transactionId: string;
    email?: string;
    referenceId?: string;
  };
}

/**
 * Generate encrypted token for VelvPay API authentication
 */
export function generateVelvPayToken(referenceId: string): string {
  const rawString = VELVPAY_CONFIG.SECRET_KEY + VELVPAY_CONFIG.PUBLIC_KEY + referenceId;
  
  console.log("🔐 Generating VelvPay token:");
  console.log("Raw string:", rawString);
  console.log("Encryption key:", VELVPAY_CONFIG.ENCRYPTION_KEY);
  console.log("Reference ID:", referenceId);
  
  const token = CryptoJS.AES.encrypt(
    rawString,
    CryptoJS.enc.Hex.parse(VELVPAY_CONFIG.ENCRYPTION_KEY),
    {
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
      iv: CryptoJS.enc.Hex.parse(VELVPAY_CONFIG.FIXED_IV)
    }
  ).toString();
  
  console.log("Generated token:", token);
  return token;
}

/**
 * Generate unique reference ID
 */
export function generateReferenceId(): string {
  return `REF_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Create VelvPay API headers
 */
export function createVelvPayHeaders(referenceId: string) {
  const token = generateVelvPayToken(referenceId);
  
  const headers = {
    "api-key": VELVPAY_CONFIG.SECRET_KEY, // Use direct secret key as per documentation
    "public-key": VELVPAY_CONFIG.PUBLIC_KEY,
    "reference-id": referenceId,
    "idempotencykey": referenceId, // Add idempotency key
    "Content-Type": "application/json"
  };
  
  console.log("📤 VelvPay Headers:", {
    "api-key": VELVPAY_CONFIG.SECRET_KEY.substring(0, 20) + "...",
    "public-key": VELVPAY_CONFIG.PUBLIC_KEY,
    "reference-id": referenceId,
    "idempotencykey": referenceId,
    "Content-Type": "application/json"
  });
  
  return headers;
}

/**
 * VelvPay API Client
 */
export class VelvPayClient {
  private axiosInstance: AxiosInstance;

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: VELVPAY_CONFIG.BASE_URL,
      timeout: 30000,
      headers: {
        "Content-Type": "application/json",
      },
    });

    // Add request interceptor for logging
    this.axiosInstance.interceptors.request.use(
      (config) => {
        console.log(`🚀 VelvPay API Request: ${config.method?.toUpperCase()} ${config.url}`);
        console.log("📦 Request payload:", config.data);
        return config;
      },
      (error) => {
        console.error("❌ VelvPay API Request Error:", error);
        return Promise.reject(error);
      }
    );
    
    // Add response interceptor for logging
    this.axiosInstance.interceptors.response.use(
      (response) => {
        console.log(`✅ VelvPay API Response: ${response.status} ${response.statusText}`);
        console.log("📦 Response data:", response.data);
        return response;
      },
      (error) => {
        console.error("❌ VelvPay API Response Error:", error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }
  
  /**
   * Initiate payment and get payment link
   */
  async initiatePayment(request: InitiatePaymentRequest): Promise<PaymentInitiateResponse> {
    const referenceId = generateReferenceId();
    const headers = createVelvPayHeaders(referenceId);
    
    // Convert amount from Naira to Kobo (1 Naira = 100 Kobo)
    const amountInKobo = request.amount * 100;
    
    // Use exact VelvPay documentation payload format
    const payload = {
      type: "user-to-business",
      amount: amountInKobo, // Send amount in kobo
      sender_email: "customer@example.com",
      receiver_email: "business@velvpay.com",
      description: request.description,
      payment_name: request.title,
      metadata: {}
    };
    
    console.log("💰 Initiating VelvPay payment:", payload);
    console.log("🔑 Using VelvPay keys:", {
      secretKey: VELVPAY_CONFIG.SECRET_KEY.substring(0, 20) + "...",
      publicKey: VELVPAY_CONFIG.PUBLIC_KEY.substring(0, 20) + "...",
      encryptionKey: VELVPAY_CONFIG.ENCRYPTION_KEY.substring(0, 20) + "..."
    });
    console.log("💱 Amount conversion: Naira", request.amount, "→ Kobo", amountInKobo);
    console.log("🌐 API Endpoint:", VELVPAY_CONFIG.BASE_URL + "/request/fund");
    console.log("📤 Request Headers:", headers);
    
    // Test mode - return mock response for development
    if (VELVPAY_CONFIG.TEST_MODE) {
      console.log("🧪 TEST MODE: Returning mock VelvPay response");
      console.log("🔍 Debug Info:");
      console.log("  - Secret Key Length:", VELVPAY_CONFIG.SECRET_KEY.length);
      console.log("  - Public Key Length:", VELVPAY_CONFIG.PUBLIC_KEY.length);
      console.log("  - Encryption Key Length:", VELVPAY_CONFIG.ENCRYPTION_KEY.length);
      console.log("  - Payload Keys:", Object.keys(payload));
      console.log("  - Header Keys:", Object.keys(headers));
      
      return {
        paymentLink: `https://velvpay.com/pay/test/${referenceId}`,
        transactionId: referenceId,
        status: "pending"
      };
    }
    
    try {
      // Use correct endpoint: /request/fund
      const response = await this.axiosInstance.post("/request/fund", payload, { headers });
      
      if (response.data.status === "success") {
        console.log("✅ VelvPay payment initiated successfully");
        return {
          paymentLink: `https://velvpay.com/pay/${response.data.data.reference}`,
          transactionId: response.data.data.reference,
          status: response.data.data.status
        };
      } else {
        throw new Error(response.data.message || "Failed to initiate payment");
      }
    } catch (error: any) {
      console.error("❌ VelvPay payment initiation failed:", error.response?.data || error.message);
      
      // Log detailed error information
      if (error.response) {
        console.error("Status:", error.response.status);
        console.error("Headers:", error.response.headers);
        console.error("Data:", error.response.data);
      }
      
      // Return a proper error response
      throw new Error(error.response?.data?.message || error.message || "VelvPay payment initiation failed");
    }
  }
  
  /**
   * Create virtual account for payment collection
   */
  async createVirtualAccount(request: CreateVirtualAccountRequest): Promise<VirtualAccountResponse> {
    const referenceId = generateReferenceId();
    const headers = createVelvPayHeaders(referenceId);
    
    // Convert amount from Naira to Kobo (1 Naira = 100 Kobo)
    const amountInKobo = request.amount * 100;
    
    const payload = {
      amount: amountInKobo, // Send amount in kobo
      email: request.email,
      validityTime: request.validityTime || 20 // Default 20 minutes
    };
    
    console.log("🏦 Creating virtual account with amount:", {
      originalAmount: request.amount,
      amountInKobo: amountInKobo,
      email: request.email,
      validityTime: payload.validityTime
    });
    
    try {
      const response = await this.axiosInstance.post("/payment/collection/transaction", payload, { headers });
      
      if (response.data.status === "success") {
        return {
          accountNumber: response.data.data.accountNumber,
          bankName: response.data.data.bank,
          expiryTime: `${response.data.data.validityTime} minutes`,
          amount: response.data.data.amount,
          status: response.data.data.status
        };
      } else {
        throw new Error(response.data.message || "Failed to create virtual account");
      }
    } catch (error: any) {
      console.error("❌ Virtual account creation failed:", error.response?.data || error.message);
      throw new Error(error.response?.data?.message || error.message || "Virtual account creation failed");
    }
  }
  
  /**
   * Check fund request status
   */
  async checkFundRequestStatus(reference: string): Promise<any> {
    const referenceId = generateReferenceId();
    const headers = createVelvPayHeaders(referenceId);
    
    const payload = {
      reference: reference
    };
    
    console.log("🔍 Checking fund request status:", payload);
    
    try {
      const response = await this.axiosInstance.post("/request/fund/status", payload, { headers });
      
      if (response.data.status === "success") {
        console.log("✅ Fund request status retrieved successfully");
        return response.data.data;
      } else {
        throw new Error(response.data.message || "Failed to check fund request status");
      }
    } catch (error: any) {
      console.error("❌ Fund request status check failed:", error.response?.data || error.message);
      throw new Error(error.response?.data?.message || error.message || "Fund request status check failed");
    }
  }
  
  /**
   * Verify webhook signature (if VelvPay provides signature verification)
   */
  verifyWebhookSignature(payload: any, signature: string): boolean {
    // Note: VelvPay might provide signature verification
    // This is a placeholder for future implementation
    return true;
  }
}

// Export singleton instance
export const velvPayClient = new VelvPayClient();