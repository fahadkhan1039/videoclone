import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCoinOrderSchema, insertGiveawayEntrySchema, tiktokProfileSchema } from "@shared/schema";
import { z } from "zod";
import crypto from "crypto";
import axios from "axios";
import velvPayRoutes from "./routes/velvpay.js";



// Enhanced TikTok profile verification using multiple data sources
async function verifyTikTokProfile(username: string) {
  try {
    // Remove @ symbol if present
    const cleanUsername = username.replace('@', '');
    
    // Try multiple data sources for better accuracy
    let profileData = await getTikTokProfileFromClaptools(cleanUsername);
    
    if (!profileData || !profileData.displayName) {
      profileData = await getTikTokProfileFromPicuki(cleanUsername);
    }
    
    if (!profileData || !profileData.displayName) {
      profileData = await getTikTokProfileFromDirect(cleanUsername);
    }
    
    // Return the best available data
    if (profileData) {
      return {
        username: `@${cleanUsername}`,
        displayName: profileData.displayName || cleanUsername,
        avatarUrl: profileData.avatarUrl || `/attached_assets/photo-output_1752340065769.png`,
        isVerified: profileData.isVerified || false,
        exists: true
      };
    }
    
    return {
      username: `@${cleanUsername}`,
      displayName: '',
      avatarUrl: `/attached_assets/photo-output_1752340065769.png`,
      isVerified: false,
      exists: false
    };
  } catch (error) {
    console.error('Error verifying TikTok profile:', error);
    return {
      username: `@${cleanUsername}`,
      displayName: '',
      avatarUrl: `/attached_assets/photo-output_1752340065769.png`,
      isVerified: false,
      exists: false
    };
  }
}

// Method 1: Try to get profile data from Claptools TikTok Analytics
async function getTikTokProfileFromClaptools(username: string) {
  try {
    console.log(`Trying Claptools API for ${username}`);
    
    // First, try their search/analysis page
    const searchUrl = `https://claptools.com/tiktok-analytics/@${username}`;
    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Referer': 'https://claptools.com/',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
      }
    });

    if (response.ok) {
      const html = await response.text();
      console.log(`Claptools response received for ${username}`);
      
      // Enhanced extraction patterns for Claptools
      const claptoolsPatterns = [
        // Look for profile name in analytics results
        /<h1[^>]*class="[^"]*profile[^"]*"[^>]*>([^<]+)<\/h1>/gi,
        /<h2[^>]*class="[^"]*name[^"]*"[^>]*>([^<]+)<\/h2>/gi,
        /<span[^>]*class="[^"]*username[^"]*"[^>]*>([^<@]+)<\/span>/gi,
        /<div[^>]*class="[^"]*profile[^"]*name[^"]*"[^>]*>([^<]+)<\/div>/gi,
        /<p[^>]*class="[^"]*display[^"]*name[^"]*"[^>]*>([^<]+)<\/p>/gi,
        // JSON-LD structured data
        /"name"\s*:\s*"([^"]+)"/gi,
        /"displayName"\s*:\s*"([^"]+)"/gi,
        // Meta tags
        /<meta[^>]*property="og:title"[^>]*content="([^"]*)"[^>]*>/i,
        /<meta[^>]*name="twitter:title"[^>]*content="([^"]*)"[^>]*>/i,
      ];
      
      for (const pattern of claptoolsPatterns) {
        const matches = html.match(pattern);
        if (matches) {
          for (const match of matches) {
            let extractedName = '';
            if (pattern.source.includes('content=')) {
              // Handle meta tags
              const contentMatch = match.match(/content="([^"]*)"/);
              if (contentMatch) extractedName = contentMatch[1];
            } else if (pattern.source.includes('":')) {
              // Handle JSON patterns
              const jsonMatch = match.match(/"([^"]+)"/);
              if (jsonMatch) extractedName = jsonMatch[1];
            } else {
              // Handle HTML element patterns
              const nameMatch = match.match(/>([^<]+)</);
              if (nameMatch) extractedName = nameMatch[1];
            }
            
            if (extractedName && extractedName.trim() !== username && extractedName.trim() !== `@${username}` && extractedName.length > 1) {
              const cleanName = extractedName.trim().replace(/[\r\n\t]/g, ' ');
              if (!cleanName.includes('Claptools') && !cleanName.includes('Analytics') && cleanName.length > 0) {
                console.log(`Claptools found: ${cleanName}`);
                const avatarUrl = extractAvatarFromHtml(html);
                const isVerified = html.includes('verified') || html.includes('checkmark') || html.includes('blue-tick');
                return { displayName: cleanName, avatarUrl, isVerified };
              }
            }
          }
        }
      }
    }
  } catch (error) {
    console.log('Claptools method failed:', error.message);
  }
  return null;
}

// Method 2: Try to get profile data from Picuki
async function getTikTokProfileFromPicuki(username: string) {
  try {
    console.log(`Trying Picuki for ${username}`);
    
    // Try multiple Picuki endpoints for TikTok data
    const picukiUrls = [
      `https://www.picuki.com/profile/${username}`,
      `https://www.picuki.com/@${username}`,
      `https://www.picuki.com/u/${username}`,
    ];
    
    for (const url of picukiUrls) {
      try {
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate, br',
            'Referer': 'https://www.picuki.com/',
            'Cache-Control': 'no-cache',
          }
        });

        if (response.ok) {
          const html = await response.text();
          console.log(`Picuki response received for ${username} at ${url}`);
          
          // Enhanced extraction patterns for Picuki
          const picukiPatterns = [
            // Picuki specific patterns for social media profiles
            /<h1[^>]*class="[^"]*profile[^"]*title[^"]*"[^>]*>([^<]+)<\/h1>/gi,
            /<h2[^>]*class="[^"]*fullname[^"]*"[^>]*>([^<]+)<\/h2>/gi,
            /<span[^>]*class="[^"]*real[^"]*name[^"]*"[^>]*>([^<]+)<\/span>/gi,
            /<div[^>]*class="[^"]*profile[^"]*info[^"]*"[^>]*>.*?<h[1-6][^>]*>([^<]+)<\/h[1-6]>/gis,
            /<strong[^>]*class="[^"]*display[^"]*name[^"]*"[^>]*>([^<]+)<\/strong>/gi,
            // Social media specific patterns
            /<title>([^@|]+)\s*(?:\(@\w+\))?\s*(?:\||•|-).*?Picuki/gi,
            /<meta[^>]*property="og:title"[^>]*content="([^@"]+)(?:\s*\(@\w+\))?"[^>]*>/i,
            /<meta[^>]*name="description"[^>]*content="([^@"]+)(?:\s*\(@\w+\))?[^"]*"[^>]*>/i,
            // JSON data patterns
            /"full_name"\s*:\s*"([^"]+)"/gi,
            /"display_name"\s*:\s*"([^"]+)"/gi,
            /"name"\s*:\s*"([^"]+)"/gi,
          ];
          
          for (const pattern of picukiPatterns) {
            const matches = html.match(pattern);
            if (matches) {
              for (const match of matches) {
                let extractedName = '';
                if (pattern.source.includes('content=')) {
                  // Handle meta tags
                  const contentMatch = match.match(/content="([^"]*)"/);
                  if (contentMatch) extractedName = contentMatch[1];
                } else if (pattern.source.includes('":')) {
                  // Handle JSON patterns
                  const jsonMatch = match.match(/"([^"]+)"/);
                  if (jsonMatch) extractedName = jsonMatch[1];
                } else if (pattern.source.includes('<title>')) {
                  // Handle title patterns
                  const titleMatch = match.match(/<title>([^<]+)</);
                  if (titleMatch) extractedName = titleMatch[1];
                } else {
                  // Handle HTML element patterns
                  const nameMatch = match.match(/>([^<]+)</);
                  if (nameMatch) extractedName = nameMatch[1];
                }
                
                if (extractedName && extractedName.trim() !== username && extractedName.trim() !== `@${username}` && extractedName.length > 1) {
                  const cleanName = extractedName.trim().replace(/[\r\n\t]/g, ' ');
                  // Filter out website names and generic terms
                  if (!cleanName.includes('Picuki') && !cleanName.includes('Instagram') && !cleanName.includes('TikTok') && cleanName.length > 0) {
                    console.log(`Picuki found: ${cleanName}`);
                    const avatarUrl = extractAvatarFromHtml(html);
                    const isVerified = html.includes('verified') || html.includes('checkmark') || html.includes('blue-tick');
                    return { displayName: cleanName, avatarUrl, isVerified };
                  }
                }
              }
            }
          }
        }
      } catch (urlError) {
        console.log(`Picuki URL ${url} failed:`, urlError.message);
        continue;
      }
    }
  } catch (error) {
    console.log('Picuki method failed:', error.message);
  }
  return null;
}

// Method 3: Direct TikTok scraping (fallback)
async function getTikTokProfileFromDirect(username: string) {
  try {
    console.log(`Trying direct TikTok for ${username}`);
    
    const profileUrl = `https://www.tiktok.com/@${username}`;
    const response = await fetch(profileUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'cross-site',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
      }
    });

    if (response.ok) {
      const html = await response.text();
      
      // Extract profile data from direct TikTok
      const displayName = extractDisplayNameFromHtml(html, username);
      const avatarUrl = extractAvatarFromHtml(html);
      const isVerified = html.includes('verified') || html.includes('checkmark');
      
      if (displayName && displayName !== username) {
        console.log(`Direct TikTok found: ${displayName}`);
        return { displayName, avatarUrl, isVerified };
      }
    }
  } catch (error) {
    console.log('Direct TikTok method failed:', error.message);
  }
  return null;
}

// Helper function to extract display names from HTML content
function extractDisplayNameFromHtml(html: string, username: string): string | null {
  // Multiple extraction patterns for different sites
  const patterns = [
    // TikTok specific patterns
    /<script[^>]*>window\.__UNIVERSAL_DATA_FOR_REHYDRATION__\s*=\s*({.*?})<\/script>/,
    /<script[^>]*>window\['SIGI_STATE'\]\s*=\s*({.*?})<\/script>/,
    
    // General HTML patterns
    /<title[^>]*>([^<]*)<\/title>/i,
    /<h1[^>]*>([^<@]+)<\/h1>/gi,
    /<h2[^>]*>([^<@]+)<\/h2>/gi,
    /<meta[^>]*name="description"[^>]*content="([^"]*)"[^>]*>/i,
    /<meta[^>]*property="og:title"[^>]*content="([^"]*)"[^>]*>/i,
    
    // Claptools specific patterns
    /<[^>]*class="[^"]*username[^"]*"[^>]*>([^<]+)<\/[^>]*>/gi,
    /<[^>]*class="[^"]*name[^"]*"[^>]*>([^<]+)<\/[^>]*>/gi,
    /<[^>]*data-username="[^"]*"[^>]*>([^<]+)<\/[^>]*>/gi,
    
    // Picuki specific patterns  
    /<[^>]*class="[^"]*profile[^"]*"[^>]*>([^<]+)<\/[^>]*>/gi,
    /<span[^>]*>([^<@]+)\s*\(@\w+\)<\/span>/gi,
    
    // Common social media patterns
    /<[^>]*data-e2e="profile-name"[^>]*>([^<]+)<\/[^>]*>/gi,
    /<[^>]*class="[^"]*display[^"]*name[^"]*"[^>]*>([^<]+)<\/[^>]*>/gi,
  ];

  for (const pattern of patterns) {
    try {
      if (pattern.source.includes('UNIVERSAL_DATA_FOR_REHYDRATION') || pattern.source.includes('SIGI_STATE')) {
        // Handle JSON data extraction
        const jsonMatch = html.match(pattern);
        if (jsonMatch) {
          try {
            const data = JSON.parse(jsonMatch[1]);
            const userDetail = data?.default?.UserModule?.users?.[username] || 
                             data?.UserModule?.users?.[username];
            if (userDetail && userDetail.nickname && userDetail.nickname !== username) {
              return userDetail.nickname;
            }
          } catch (e) {
            // Continue to next pattern
          }
        }
      } else {
        // Handle regular HTML patterns
        const matches = html.match(pattern);
        if (matches) {
          for (const match of matches) {
            let extractedName = '';
            
            if (pattern.source.includes('title') || pattern.source.includes('description') || pattern.source.includes('og:title')) {
              // Handle meta tags and titles
              const content = matches[1];
              if (content) {
                // Extract name from various title formats
                let nameMatch = content.match(/^([^@(]+)\s*\(@/);
                if (!nameMatch) nameMatch = content.match(/\|\s*([^|()]+)\s*\(/);
                if (!nameMatch) nameMatch = content.match(/^([^@(]+)\s+on\s+TikTok/i);
                if (!nameMatch) nameMatch = content.match(/@\w+\s*-\s*([^|]+)/);
                
                if (nameMatch && nameMatch[1].trim() !== username && nameMatch[1].trim() !== `@${username}`) {
                  extractedName = nameMatch[1].trim();
                }
              }
            } else {
              // Handle regular HTML elements
              const nameMatch = match.match(/>([^<@]+)</);
              if (nameMatch && nameMatch[1].trim() !== username && nameMatch[1].trim() !== `@${username}`) {
                extractedName = nameMatch[1].trim();
              }
            }
            
            if (extractedName && extractedName.length > 1 && extractedName !== username && extractedName !== `@${username}`) {
              // Clean up the extracted name
              extractedName = extractedName.replace(/[\r\n\t]/g, ' ').trim();
              if (extractedName.length > 0 && !extractedName.includes('TikTok') && !extractedName.includes('Make Your Day')) {
                return extractedName;
              }
            }
          }
        }
      }
    } catch (e) {
      // Continue to next pattern
    }
  }

  return null;
}

// Helper function to extract avatar URLs from HTML content  
function extractAvatarFromHtml(html: string): string | null {
  const avatarPatterns = [
    /<meta[^>]*property="og:image"[^>]*content="([^"]*)"[^>]*>/i,
    /<img[^>]*class="[^"]*avatar[^"]*"[^>]*src="([^"]*)"[^>]*>/i,
    /<img[^>]*class="[^"]*profile[^"]*"[^>]*src="([^"]*)"[^>]*>/i,
    /<img[^>]*data-src="([^"]*)"[^>]*>/i,
    /<img[^>]*src="([^"]*)"[^>]*class="[^"]*avatar[^"]*"[^>]*>/i,
  ];

  for (const pattern of avatarPatterns) {
    const match = html.match(pattern);
    if (match && match[1] && match[1].startsWith('http')) {
      return match[1];
    }
  }

  return null;
}



export async function registerRoutes(app: Express): Promise<Server> {
  // Admin API endpoints
  app.get('/api/admin/orders', async (req, res) => {
    try {
      // In production, add authentication middleware here
      const orders = await storage.getAllCoinOrders();
      res.json(orders);
    } catch (error) {
      console.error('Error fetching orders:', error);
      res.status(500).json({ message: 'Failed to fetch orders' });
    }
  });

  app.patch('/api/admin/orders/:id/status', async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const { status } = req.body;
      
      if (!orderId || !status) {
        return res.status(400).json({ message: 'Order ID and status are required' });
      }
      
      const validStatuses = ['pending', 'completed', 'failed'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }
      
      const updatedOrder = await storage.updateCoinOrderStatus(orderId, status);
      if (!updatedOrder) {
        return res.status(404).json({ message: 'Order not found' });
      }
      
      res.json({ message: 'Order status updated', order: updatedOrder });
    } catch (error) {
      console.error('Error updating order status:', error);
      res.status(500).json({ message: 'Failed to update order status' });
    }
  });





  // TikTok profile verification endpoint
  // VPI PAYMENT INTEGRATION ENDPOINTS
  // Will be implemented with VPI documentation
  
  app.post('/api/vpi/create-payment', async (req, res) => {
    // VPI payment creation endpoint - to be implemented
    res.json({
      success: false,
      message: 'VPI integration pending - awaiting documentation'
    });
  });

  // VPI webhook endpoint
  app.post('/api/webhook/vpi', (req, res) => {
    // VPI webhook handler - to be implemented
    res.json({
      success: false,
      message: 'VPI webhook pending - awaiting documentation'
    });
  });

  // VelvPay API routes
  app.use('/api/velvpay', velvPayRoutes);





  // TikTok profile verification endpoint
  app.get("/api/verify-tiktok/:username", async (req, res) => {
    try {
      const username = req.params.username;
      
      if (!username) {
        return res.status(400).json({ 
          message: "Username is required" 
        });
      }

      const profile = await verifyTikTokProfile(username);
      const validatedProfile = tiktokProfileSchema.parse(profile);
      
      res.json(validatedProfile);
    } catch (error) {
      console.error("Error verifying TikTok profile:", error);
      res.status(500).json({ 
        message: "Failed to verify TikTok profile" 
      });
    }
  });

  // Create coin order endpoint
  app.post("/api/orders", async (req, res) => {
    try {
      const validatedData = insertCoinOrderSchema.parse(req.body);
      
      // Check if transaction ref already exists to prevent duplicates
      const existingOrder = await storage.getCoinOrderByTransactionRef(validatedData.transactionRef);
      if (existingOrder) {
        return res.status(409).json({ 
          message: "Transaction already processed" 
        });
      }

      const order = await storage.createCoinOrder(validatedData);
      res.status(201).json({ 
        message: "Order created successfully", 
        order: {
          id: order.id,
          tiktokUsername: order.tiktokUsername,
          coinAmount: order.coinAmount,
          totalPrice: order.totalPrice,
          status: order.status,
          createdAt: order.createdAt
        }
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      
      console.error("Error creating coin order:", error);
      res.status(500).json({ 
        message: "Internal server error" 
      });
    }
  });

  // Get order by ID endpoint
  app.get("/api/orders/:id", async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      if (isNaN(orderId)) {
        return res.status(400).json({ 
          message: "Invalid order ID" 
        });
      }

      const order = await storage.getCoinOrder(orderId);
      if (!order) {
        return res.status(404).json({ 
          message: "Order not found" 
        });
      }

      res.json({
        id: order.id,
        tiktokUsername: order.tiktokUsername,
        coinAmount: order.coinAmount,
        totalPrice: order.totalPrice,
        status: order.status,
        createdAt: order.createdAt
      });
    } catch (error) {
      console.error("Error fetching order:", error);
      res.status(500).json({ 
        message: "Internal server error" 
      });
    }
  });

  // Update order status endpoint (for payment webhooks if needed)
  app.patch("/api/orders/:id/status", async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      if (isNaN(orderId)) {
        return res.status(400).json({ 
          message: "Invalid order ID" 
        });
      }

      const { status } = req.body;
      if (!status || typeof status !== "string") {
        return res.status(400).json({ 
          message: "Status is required and must be a string" 
        });
      }

      const updatedOrder = await storage.updateCoinOrderStatus(orderId, status);
      if (!updatedOrder) {
        return res.status(404).json({ 
          message: "Order not found" 
        });
      }

      res.json({
        message: "Order status updated successfully",
        order: {
          id: updatedOrder.id,
          status: updatedOrder.status
        }
      });
    } catch (error) {
      console.error("Error updating order status:", error);
      res.status(500).json({ 
        message: "Internal server error" 
      });
    }
  });



  // Duplicate webhook endpoint removed - using the main one above

  // Create giveaway entry endpoint
  app.post("/api/giveaway", async (req, res) => {
    try {
      const validatedData = insertGiveawayEntrySchema.parse(req.body);
      
      // Check if username already entered
      const existingEntry = await storage.getGiveawayEntry(validatedData.tiktokUsername);
      if (existingEntry) {
        return res.status(409).json({ 
          message: "You have already entered the giveaway!" 
        });
      }

      const entry = await storage.createGiveawayEntry(validatedData);
      res.status(201).json({ 
        message: "Successfully entered into giveaway!", 
        entry: {
          id: entry.id,
          tiktokUsername: entry.tiktokUsername,
          createdAt: entry.createdAt
        }
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      
      console.error("Error creating giveaway entry:", error);
      res.status(500).json({ 
        message: "Internal server error" 
      });
    }
  });

  // Get all giveaway entries endpoint (for admin)
  app.get("/api/giveaway", async (req, res) => {
    try {
      const entries = await storage.getAllGiveawayEntries();
      res.json({
        message: "Giveaway entries retrieved successfully",
        count: entries.length,
        entries: entries.map(entry => ({
          id: entry.id,
          tiktokUsername: entry.tiktokUsername,
          createdAt: entry.createdAt
        }))
      });
    } catch (error) {
      console.error("Error fetching giveaway entries:", error);
      res.status(500).json({ 
        message: "Internal server error" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
