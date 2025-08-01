import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Coins, Gift, ShoppingCart, MessageCircle, CreditCard } from "lucide-react";
import type { InsertCoinOrder, TikTokProfile } from "@shared/schema";
import coinImage from "@assets/IMG_7720_1752274414225.webp";
import cartIcon from "@assets/knockout_1752331023879.png";

// TransactPay is now handled server-side

export default function Home() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [username, setUsername] = useState("@");
  const [coinAmount, setCoinAmount] = useState("500");
  const [giveawayUsername, setGiveawayUsername] = useState("@");
  const [validationMessage, setValidationMessage] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedProfile, setVerifiedProfile] = useState<TikTokProfile | null>(null);
  const [orderDetails, setOrderDetails] = useState<{
    tiktokUsername: string;
    coinAmount: number;
    totalPrice: number;
    transactionRef: string;
  } | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  // Payment state variables removed - developer will add as needed
  
  // Telegram support button state
  const [telegramPos, setTelegramPos] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [telegramVisible, setTelegramVisible] = useState(true);
  const telegramRef = useRef<HTMLDivElement>(null);

  // Payment is now handled server-side

  const queryClient = useQueryClient();

  // TikTok username verification
  const verifyTikTokProfile = async (usernameInput: string) => {
    if (!usernameInput || usernameInput === "@" || usernameInput.length <= 1) {
      setVerifiedProfile(null);
      return;
    }

    setIsVerifying(true);
    try {
      const cleanUsername = usernameInput.replace('@', '');
      const response = await fetch(`/api/verify-tiktok/${cleanUsername}`);
      
      if (response.ok) {
        const profile: TikTokProfile = await response.json();
        setVerifiedProfile(profile);
        
        if (!profile.exists) {
          setValidationMessage("Username not found on TikTok");
        } else {
          setValidationMessage("");
        }
      } else {
        setVerifiedProfile(null);
        setValidationMessage("Could not verify username");
      }
    } catch (error) {
      setVerifiedProfile(null);
      setValidationMessage("Verification failed");
    } finally {
      setIsVerifying(false);
    }
  };

  // Auto-verify when username changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      verifyTikTokProfile(username);
    }, 1000); // Delay to avoid too many requests

    return () => clearTimeout(timeoutId);
  }, [username]);

  const createOrderMutation = useMutation({
    mutationFn: async (order: InsertCoinOrder) => {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create order');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      // Remove body class now that everything is complete
      document.body.classList.remove('squad-modal-open');
      setIsProcessingPayment(false);
      
      // Navigate to success page with order details
      if (orderDetails) {
        // Store order details in sessionStorage for success page
        sessionStorage.setItem('orderDetails', JSON.stringify(orderDetails));
        
        // Show final success toast
        toast({
          title: "🎉 Order Complete!",
          description: `${orderDetails.coinAmount} coins delivered to ${orderDetails.tiktokUsername}`,
        });
        
        // Navigate to success page quickly
        setTimeout(() => {
          setLocation('/success');
        }, 500);
      } else {
        // Fallback if no order details
        toast({
          title: "Success!",
          description: `Coins delivered to your account`,
        });
      }
      
      setIsFormOpen(false);
      setUsername("@");
      setCoinAmount("500");
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Order Failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const giveawayMutation = useMutation({
    mutationFn: async (data: { username: string }) => {
      const response = await fetch('/api/giveaway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to enter giveaway');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "You're in!",
        description: "Giveaway entry successful! Check our Telegram channel daily to see if you won 100 free coins!",
      });
      setGiveawayUsername("@");
    },
    onError: (error: Error) => {
      toast({
        title: "Entry Failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const calculatePrice = (coins: number) => {
    return coins * 17;
  };

  const handleFormSubmit = async () => {
    if (!username.startsWith('@') || username.length <= 1) {
      toast({
        title: "Invalid Username",
        description: "Enter your TikTok username starting with @",
        variant: "destructive",
      });
      return;
    }

    const coins = parseInt(coinAmount);
    if (coins < 100 || coins > 50000) {
      toast({
        title: "Invalid Amount",
        description: "Choose between 100 and 50,000 coins",
        variant: "destructive",
      });
      return;
    }

    const amount = calculatePrice(coins);
    const transactionRef = `tiktok_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const customerEmail = `${username.replace('@', '')}@tiktokcoins.temp`;

    try {
      setIsProcessingPayment(true);
      
      console.log('Creating payment order:', {
        username,
        coins, 
        amount,
        reference: transactionRef
      });

      // Create order in database first
      const orderResponse = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tiktokUsername: username,
          coinAmount: coins,
          totalPrice: amount * 100,
          transactionRef: transactionRef
        })
      });

      if (!orderResponse.ok) {
        throw new Error('Failed to create order');
      }

      // Store order details for success page
      const orderData = {
        tiktokUsername: username,
        coinAmount: coins,
        totalPrice: amount * 100,
        transactionRef: transactionRef,
      };
      setOrderDetails(orderData);

      // VELVPAY PAYMENT INTEGRATION
      const customerName = verifiedProfile?.displayName || username.replace('@', '');
      
      console.log('Initiating VelvPay payment:', {
        title: `TikTok Coins - ${coins} coins`,
        amount: amount,
        redirectUrl: `${window.location.origin}/success`
      });

      // Call VelvPay API
      const velvPayResponse = await fetch('/api/velvpay/initiate-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: `TikTok Coins - ${coins} coins`,
          description: `${coins} TikTok coins for ${username}`,
          amount: amount,
          redirectUrl: `${window.location.origin}/success`
        })
      });

      const velvPayData = await velvPayResponse.json();

      if (velvPayData.status === 'success' && velvPayData.data?.paymentLink) {
        // Redirect to VelvPay payment page
        window.open(velvPayData.data.paymentLink, '_blank');
        
        toast({
          title: "Payment Initiated",
          description: "Redirecting to VelvPay payment gateway...",
          variant: "default"
        });
        
        // Close the modal
        setIsFormOpen(false);
      } else {
        throw new Error(velvPayData.message || 'Failed to initiate payment');
      }
      
    } catch (error: any) {
      console.error('Payment error:', error);
      toast({
        title: "Payment Failed",
        description: error.message || "Failed to process payment",
        variant: "destructive"
      });
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleGiveawaySubmit = () => {
    if (!giveawayUsername.startsWith('@') || giveawayUsername.length <= 1) {
      toast({
        title: "Invalid Username",
        description: "Enter your TikTok username starting with @",
        variant: "destructive",
      });
      return;
    }

    // First, direct user to join Telegram channel
    toast({
      title: "Join Our Telegram First!",
      description: "You must join our Telegram channel to enter the giveaway and see daily winners announced there.",
    });

    // Open Telegram channel in new tab
    window.open('https://t.me/+SNQjGy1EOvM5YTFk', '_blank');

    // Wait a moment then ask for confirmation
    setTimeout(() => {
      const hasJoined = confirm("Have you joined our Telegram channel? Click OK if you have joined, or Cancel to try again.");
      
      if (hasJoined) {
        // Proceed with giveaway entry
        giveawayMutation.mutate({ username: giveawayUsername });
      } else {
        toast({
          title: "Join Required",
          description: "Please join our Telegram channel first to enter the giveaway and see winners announced daily!",
          variant: "destructive",
        });
      }
    }, 1500);
  };

  const validateCoinAmount = (amount: string) => {
    const coins = parseInt(amount);
    if (isNaN(coins) || amount === "") {
      setValidationMessage("");
      return;
    }
    
    if (coins < 100) {
      setValidationMessage("Minimum is 100 coins");
    } else if (coins > 50000) {
      setValidationMessage("Maximum is 50,000 coins");
    } else {
      setValidationMessage("");
    }
  };

  const handleCoinAmountChange = (value: string) => {
    setCoinAmount(value);
    validateCoinAmount(value);
  };

  const quickSelect = (coins: number) => {
    setCoinAmount(coins.toString());
    setValidationMessage("");
  };

  // Telegram support button drag handlers
  const handleTelegramMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    e.preventDefault();
  };

  const handleTelegramMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    
    const newX = Math.max(10, Math.min(window.innerWidth - 70, e.clientX - 30));
    const newY = Math.max(10, Math.min(window.innerHeight - 70, e.clientY - 30));
    
    setTelegramPos({ x: newX, y: newY });
  };

  const handleTelegramMouseUp = () => {
    setIsDragging(false);
  };

  const handleTelegramClick = () => {
    if (!isDragging) {
      window.open('https://t.me/+SNQjGy1EOvM5YTFk', '_blank');
    }
  };

  const handleTelegramTouchMove = (e: TouchEvent) => {
    if (!isDragging) return;
    
    const touch = e.touches[0];
    const newX = Math.max(10, Math.min(window.innerWidth - 70, touch.clientX - 30));
    const newY = Math.max(10, Math.min(window.innerHeight - 70, touch.clientY - 30));
    
    setTelegramPos({ x: newX, y: newY });
  };

  const handleTelegramTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    e.preventDefault();
  };

  // Add drag event listeners
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleTelegramMouseMove);
      document.addEventListener('mouseup', handleTelegramMouseUp);
      document.addEventListener('touchmove', handleTelegramTouchMove);
      document.addEventListener('touchend', handleTelegramMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleTelegramMouseMove);
      document.removeEventListener('mouseup', handleTelegramMouseUp);
      document.removeEventListener('touchmove', handleTelegramTouchMove);
      document.removeEventListener('touchend', handleTelegramMouseUp);
    };
  }, [isDragging]);

  // Telegram visibility animation cycle
  useEffect(() => {
    const cycle = () => {
      // Show for 5 seconds
      setTelegramVisible(true);
      
      setTimeout(() => {
        // Hide for 7.5 seconds
        setTelegramVisible(false);
        
        setTimeout(() => {
          cycle(); // Restart the cycle
        }, 7500);
      }, 5000);
    };

    cycle(); // Start the cycle

    // Cleanup function to prevent memory leaks
    return () => {
      setTelegramVisible(true);
    };
  }, []);

  return (
    <div className="app-container">
      <div className="hero-simple">
        <img 
          src={coinImage} 
          alt="TikTok Coins" 
          className="coin-image"
        />
        
        <h1 className="hero-title">
          Get <span className="tiktok-gradient">TikTok Coins</span> Instantly
        </h1>
        
        <p className="hero-subtitle font-medium">
          Buy coins easily in Nigerian Naira.<br/>
          Cheap and Affordable.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <button 
          onClick={() => setIsFormOpen(true)}
          className="btn-simple flex items-center justify-center"
        >
          <img 
            src={cartIcon} 
            alt="Cart" 
            className="w-10 h-10"
            style={{ filter: 'brightness(0) invert(1)', marginRight: '4px' }}
          />
          <span className="font-black tracking-wide text-xl">GET COINS NOW</span>
        </button>
          
          <button 
            onClick={() => window.location.href = '/velvpay'}
            className="btn-simple flex items-center justify-center bg-blue-600 hover:bg-blue-700"
          >
            <CreditCard className="w-10 h-10 mr-2" />
            <span className="font-black tracking-wide text-xl">VELVPAY PAYMENT</span>
          </button>
        </div>
        
        <div className="giveaway-simple">
          <Gift className="w-8 h-8 mx-auto mb-4" />
          <h3>Free Coins Daily!</h3>
          <p>Enter your TikTok username for a chance to win 100 free coins every day!</p>
          
          <form onSubmit={handleGiveawaySubmit} className="space-y-4">
            <input
              type="text"
              placeholder="@your_tiktok_username"
              value={giveawayUsername}
              onChange={(e) => setGiveawayUsername(e.target.value)}
              className="input-simple"
              required
            />
            <button 
              type="submit" 
              disabled={giveawayMutation.isPending}
              className="btn-giveaway"
            >
              {giveawayMutation.isPending ? (
                <div className="spinner" />
              ) : (
                "Enter Giveaway"
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Purchase Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent aria-describedby="purchase-dialog-description">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-center mb-4 flex items-center justify-center gap-1">
              <img 
                src={coinImage} 
                alt="Coins" 
                style={{ 
                  width: '40px', 
                  height: '40px',
                  filter: 'brightness(0) invert(1)'
                }}
              />
              Purchase Coins
            </DialogTitle>
            <p id="purchase-dialog-description" className="text-sm text-gray-600 text-center">Cheap and Affordable</p>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2 flex items-center gap-1">
                <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                  <path d="M19.589 6.686a4.793 4.793 0 0 1-3.77-4.245V2h-3.445v13.672a2.896 2.896 0 0 1-5.201 1.743l-.002-.001.002.001a2.895 2.895 0 0 1 3.183-4.51v-3.5a6.329 6.329 0 0 0-1.32-.17C5.6 9.047 2.5 11.97 2.5 15.523 2.5 19.297 5.574 22.3 9.26 22.3c3.6 0 6.526-2.85 6.526-6.5V8.617a8.305 8.305 0 0 0 4.83 1.718v-3.49s-.538.042-1.027-.16Z"/>
                </svg>
                TikTok Username
              </label>
              <input
                type="text"
                placeholder="@your_username"
                value={username}
                onChange={(e) => {
                  const value = e.target.value;
                  if (!value.startsWith('@')) {
                    setUsername('@' + value);
                  } else {
                    setUsername(value);
                  }
                }}
                onFocus={(e) => {
                  // Prevent auto-selection of "@" symbol
                  setTimeout(() => {
                    if (e.target.value === '@') {
                      e.target.setSelectionRange(1, 1);
                    }
                  }, 0);
                }}
                className="modal-input"
              />
              
              {/* Profile Verification Display */}
              {isVerifying && (
                <div className="mt-2 flex items-center gap-2 text-sm text-gray-300">
                  <div className="spinner w-4 h-4" />
                  <span>Verifying username...</span>
                </div>
              )}
              
              {verifiedProfile && verifiedProfile.exists && (
                <div className="mt-3 p-3 bg-green-900/20 border border-green-500/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <img 
                      src={verifiedProfile.avatarUrl} 
                      alt="Profile" 
                      className="w-12 h-12 rounded-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = `https://ui-avatars.com/api/?name=${verifiedProfile.username}&background=000&color=fff`;
                      }}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-white">{verifiedProfile.displayName}</h4>
                        {verifiedProfile.isVerified && (
                          <svg className="w-4 h-4 fill-blue-400" viewBox="0 0 24 24">
                            <path d="M23 12l-2.44-2.78.34-3.68-3.61-.82-1.89-3.18L12 3 8.6 1.54 6.71 4.72l-3.61.81.34 3.68L1 12l2.44 2.78-.34 3.68 3.61.82 1.89 3.18L12 21l3.4 1.46 1.89-3.18 3.61-.81-.34-3.68L23 12zm-10 5l-4-4 1.41-1.41L13 14.17l6.59-6.59L21 9l-8 8z"/>
                          </svg>
                        )}
                      </div>
                      <p className="text-sm text-gray-300">{verifiedProfile.username}</p>

                    </div>
                    <div className="text-green-400">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-xs text-green-300 mt-2">✓ Account verified - coins will be delivered to this profile</p>
                </div>
              )}
              
              {verifiedProfile && !verifiedProfile.exists && (
                <div className="mt-3 p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
                  <div className="flex items-center gap-2 text-red-400">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <span className="text-sm">Username not found on TikTok</span>
                  </div>
                </div>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2 flex items-center gap-1">
                <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                  <ellipse cx="12" cy="5" rx="9" ry="2"/>
                  <ellipse cx="12" cy="8" rx="9" ry="2"/>
                  <ellipse cx="12" cy="11" rx="9" ry="2"/>
                  <ellipse cx="12" cy="14" rx="9" ry="2"/>
                  <path d="M3 5v9c0 1.1 4 2 9 2s9-.9 9-2V5"/>
                  <path d="M3 8v6c0 1.1 4 2 9 2s9-.9 9-2V8"/>
                  <path d="M3 11v3c0 1.1 4 2 9 2s9-.9 9-2v-3"/>
                </svg>
                Coin Amount
              </label>
              <input
                type="number"
                placeholder="Enter amount"
                value={coinAmount}
                onChange={(e) => handleCoinAmountChange(e.target.value)}
                min="100"
                max="50000"
                className="modal-input"
              />
            </div>

            {/* Quick Select */}
            <div className="package-simple">
              {[500, 1000, 5000, 10000].map((amount) => (
                <button
                  key={amount}
                  onClick={() => quickSelect(amount)}
                  className={`package-btn ${coinAmount === amount.toString() ? 'selected' : ''}`}
                >
                  {amount.toLocaleString()}
                </button>
              ))}
            </div>

            {/* Price Display */}
            {coinAmount && parseInt(coinAmount) >= 100 && (
              <div className="price-display">
                <div className="price-amount">
                  ₦{calculatePrice(parseInt(coinAmount) || 0).toLocaleString()}
                </div>
                <p className="price-rate">₦17 per coin</p>
              </div>
            )}
            
            {/* Validation Message */}
            {validationMessage && (
              <div className="validation-message">
                {validationMessage}
              </div>
            )}
            
            <button 
              onClick={handleFormSubmit}
              disabled={createOrderMutation.isPending || !username || !coinAmount || isProcessingPayment}
              className="btn-pay"
            >
              {createOrderMutation.isPending || isProcessingPayment ? (
                <div className="flex items-center justify-center">
                  <div className="spinner mr-2" />
                  Processing...
                </div>
              ) : (
                'PAY NOW'
              )}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Processing Overlay */}
      {isProcessingPayment && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[999999] flex items-center justify-center">
          <div className="bg-white/10 backdrop-blur-md p-8 rounded-lg text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-400 mx-auto mb-4"></div>
            <h3 className="text-white text-xl font-bold mb-2">Processing Payment...</h3>
            <p className="text-gray-300">Please wait while we confirm your payment</p>
          </div>
        </div>
      )}

      {/* Payment integration will be added by developer */}

      {/* Floating Telegram Support Button */}
      <div 
        ref={telegramRef}
        className={`telegram-support-btn ${telegramVisible ? 'telegram-visible' : 'telegram-hidden'}`}
        style={{
          left: `${telegramPos.x}px`,
          top: `${telegramPos.y}px`,
          cursor: isDragging ? 'grabbing' : 'grab'
        }}
        onMouseDown={handleTelegramMouseDown}
        onTouchStart={handleTelegramTouchStart}
        onClick={handleTelegramClick}
        title="Contact Support - Drag to move"
      >
        <MessageCircle size={24} />
      </div>
    </div>
  );
}