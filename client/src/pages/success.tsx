import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { CheckCircle, Coins } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface SuccessPageProps {
  orderDetails?: {
    tiktokUsername: string;
    coinAmount: number;
    totalPrice: number;
    transactionRef: string;
  };
}

export default function SuccessPage({ orderDetails: propOrderDetails }: SuccessPageProps) {
  const [, setLocation] = useLocation();
  const [countdown, setCountdown] = useState(10);
  const [orderDetails, setOrderDetails] = useState<{
    tiktokUsername: string;
    coinAmount: number;
    totalPrice: number;
    transactionRef: string;
  } | null>(propOrderDetails || null);

  // Load order details from sessionStorage on mount
  useEffect(() => {
    if (!orderDetails) {
      try {
        const storedDetails = sessionStorage.getItem('orderDetails');
        if (storedDetails) {
          setOrderDetails(JSON.parse(storedDetails));
          // Clear from storage after retrieving
          sessionStorage.removeItem('orderDetails');
        }
      } catch (error) {
        console.error('Failed to load order details:', error);
      }
    }
  }, [orderDetails]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setLocation('/');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [setLocation]);

  if (!orderDetails) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-white/10 backdrop-blur-md border-white/20">
          <CardContent className="p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">Payment Successful!</h1>
            <p className="text-gray-300 mb-6">Your TikTok coins will be delivered shortly.</p>
            <Button 
              onClick={() => setLocation('/')} 
              className="w-full bg-gradient-to-r from-pink-500 to-orange-500 hover:from-pink-600 hover:to-orange-600"
            >
              Continue Shopping
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-white/10 backdrop-blur-md border-white/20">
        <CardContent className="p-8 text-center">
          <div className="relative mb-6">
            <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-4" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Coins className="w-8 h-8 text-yellow-400 animate-bounce" />
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-white mb-2">Payment Complete!</h1>
          <p className="text-green-400 text-lg font-semibold mb-6">
            🎉 Coins Successfully Purchased!
          </p>
          
          <div className="bg-black/30 rounded-lg p-4 mb-6 text-left">
            <h3 className="text-white font-semibold mb-3">Order Summary:</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-300">TikTok Username:</span>
                <span className="text-white font-medium">{orderDetails.tiktokUsername}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-300">Coins Purchased:</span>
                <span className="text-yellow-400 font-bold">{orderDetails.coinAmount.toLocaleString()} coins</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-300">Total Paid:</span>
                <span className="text-green-400 font-bold">₦{(orderDetails.totalPrice / 100).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-300">Transaction ID:</span>
                <span className="text-blue-400 text-xs">{orderDetails.transactionRef}</span>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-r from-pink-500/20 to-orange-500/20 rounded-lg p-4 mb-6">
            <p className="text-white text-sm">
              💎 Your TikTok coins will be delivered to <strong>{orderDetails.tiktokUsername}</strong> within 5-10 minutes!
            </p>
          </div>
          
          <Button 
            onClick={() => setLocation('/')} 
            className="w-full bg-gradient-to-r from-pink-500 to-orange-500 hover:from-pink-600 hover:to-orange-600 mb-4"
          >
            Buy More Coins
          </Button>
          
          <p className="text-gray-400 text-xs">
            Redirecting to home in {countdown} seconds...
          </p>
        </CardContent>
      </Card>
    </div>
  );
}