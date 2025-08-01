import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { Loader2, CreditCard, Banknote, CheckCircle, XCircle } from 'lucide-react';

interface PaymentFormData {
  title: string;
  description: string;
  amount: number;
  redirectUrl: string;
}

interface VirtualAccountFormData {
  amount: number;
  email: string;
}

interface PaymentResponse {
  paymentLink: string;
  transactionId: string;
  status: string;
}

interface VirtualAccountResponse {
  accountNumber: string;
  bankName: string;
  expiryTime: string;
  amount: number;
  status: string;
}

const VelvPayPayment: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'payment' | 'virtual-account'>('payment');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [paymentResponse, setPaymentResponse] = useState<PaymentResponse | null>(null);
  const [virtualAccountResponse, setVirtualAccountResponse] = useState<VirtualAccountResponse | null>(null);

  const [paymentForm, setPaymentForm] = useState<PaymentFormData>({
    title: '',
    description: '',
    amount: 0,
    redirectUrl: window.location.origin + '/success'
  });

  const [virtualAccountForm, setVirtualAccountForm] = useState<VirtualAccountFormData>({
    amount: 0,
    email: ''
  });

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    setPaymentResponse(null);

    try {
      const response = await fetch('/api/velvpay/initiate-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentForm),
      });

      const data = await response.json();

      if (data.status === 'success') {
        setSuccess('Payment initiated successfully!');
        setPaymentResponse(data.data);
        
        // Redirect to payment link
        if (data.data.paymentLink) {
          window.open(data.data.paymentLink, '_blank');
        }
      } else {
        setError(data.message || 'Failed to initiate payment');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleVirtualAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    setVirtualAccountResponse(null);

    try {
      const response = await fetch('/api/velvpay/create-virtual-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(virtualAccountForm),
      });

      const data = await response.json();

      if (data.status === 'success') {
        setSuccess('Virtual account created successfully!');
        setVirtualAccountResponse(data.data);
      } else {
        setError(data.message || 'Failed to create virtual account');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setSuccess('Copied to clipboard!');
    setTimeout(() => setSuccess(null), 2000);
  };

  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="text-center">
        <h1 className="hero-title">
          <span className="tiktok-gradient">VelvPay</span> Payment Integration
        </h1>
        <p className="hero-subtitle">
          Secure payment processing with VelvPay
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-800 rounded-lg p-1">
        <button
          onClick={() => setActiveTab('payment')}
          className={`flex-1 py-3 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'payment'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-300 hover:text-white'
          }`}
        >
          <CreditCard className="w-4 h-4 mr-2 inline" />
          Direct Payment
        </button>
        <button
          onClick={() => setActiveTab('virtual-account')}
          className={`flex-1 py-3 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'virtual-account'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-300 hover:text-white'
          }`}
        >
          <Banknote className="w-4 h-4 mr-2 inline" />
          Virtual Account
        </button>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <Alert className="border-red-500 bg-red-900/20">
          <XCircle className="h-4 w-4 text-red-400" />
          <AlertDescription className="text-red-400">
            {error}
          </AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-500 bg-green-900/20">
          <CheckCircle className="h-4 w-4 text-green-400" />
          <AlertDescription className="text-green-400">
            {success}
          </AlertDescription>
        </Alert>
      )}

      {/* Payment Form */}
      {activeTab === 'payment' && (
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-white mb-2 flex items-center justify-center">
              <CreditCard className="w-6 h-6 mr-2" />
              Initiate Payment
            </h2>
            <p className="text-gray-400">
              Create a payment link for customers to pay directly
            </p>
          </div>
          
          <form onSubmit={handlePaymentSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-white">Payment Title</Label>
                <Input
                  id="title"
                  type="text"
                  placeholder="e.g., Premium Subscription"
                  value={paymentForm.title}
                  onChange={(e) => setPaymentForm({ ...paymentForm, title: e.target.value })}
                  required
                  className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount" className="text-white">Amount (₦)</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="1000"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })}
                  required
                  min="1"
                  className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description" className="text-white">Description</Label>
              <Input
                id="description"
                type="text"
                placeholder="Payment description"
                value={paymentForm.description}
                onChange={(e) => setPaymentForm({ ...paymentForm, description: e.target.value })}
                required
                className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="redirectUrl" className="text-white">Redirect URL</Label>
              <Input
                id="redirectUrl"
                type="url"
                placeholder="https://yourdomain.com/success"
                value={paymentForm.redirectUrl}
                onChange={(e) => setPaymentForm({ ...paymentForm, redirectUrl: e.target.value })}
                required
                className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full btn-pay">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  Initiate Payment
                </>
              )}
            </Button>
          </form>

          {/* Payment Response */}
          {paymentResponse && (
            <div className="mt-6 p-4 bg-gray-700 rounded-lg border border-gray-600">
              <h3 className="font-semibold text-white mb-2">
                Payment Details
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Transaction ID:</span>
                  <span className="font-mono text-white">
                    {paymentResponse.transactionId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Status:</span>
                  <span className="text-green-400">
                    {paymentResponse.status}
                  </span>
                </div>
                {paymentResponse.paymentLink && (
                  <div className="pt-2">
                    <Button
                      onClick={() => window.open(paymentResponse.paymentLink, '_blank')}
                      variant="outline"
                      size="sm"
                      className="w-full bg-gray-600 border-gray-500 text-white hover:bg-gray-500"
                    >
                      Open Payment Link
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Virtual Account Form */}
      {activeTab === 'virtual-account' && (
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-white mb-2 flex items-center justify-center">
              <Banknote className="w-6 h-6 mr-2" />
              Create Virtual Account
            </h2>
            <p className="text-gray-400">
              Generate a virtual bank account for payment collection
            </p>
          </div>
          
          <form onSubmit={handleVirtualAccountSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="va-amount" className="text-white">Amount (₦)</Label>
                <Input
                  id="va-amount"
                  type="number"
                  placeholder="1000"
                  value={virtualAccountForm.amount}
                  onChange={(e) => setVirtualAccountForm({ ...virtualAccountForm, amount: Number(e.target.value) })}
                  required
                  min="1"
                  className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="customer@example.com"
                  value={virtualAccountForm.email}
                  onChange={(e) => setVirtualAccountForm({ ...virtualAccountForm, email: e.target.value })}
                  required
                  className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full btn-pay">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  <Banknote className="w-4 h-4 mr-2" />
                  Create Virtual Account
                </>
              )}
            </Button>
          </form>

          {/* Virtual Account Response */}
          {virtualAccountResponse && (
            <div className="mt-6 p-4 bg-gray-700 rounded-lg border border-gray-600">
              <h3 className="font-semibold text-white mb-2">
                Virtual Account Details
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Account Number:</span>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-white">
                      {virtualAccountResponse.accountNumber}
                    </span>
                    <Button
                      onClick={() => copyToClipboard(virtualAccountResponse.accountNumber)}
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 bg-gray-600 text-white hover:bg-gray-500"
                    >
                      Copy
                    </Button>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Bank:</span>
                  <span className="text-white">
                    {virtualAccountResponse.bankName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Amount:</span>
                  <span className="text-white">
                    ₦{virtualAccountResponse.amount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Expires:</span>
                  <span className="text-white">
                    {new Date(virtualAccountResponse.expiryTime).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Status:</span>
                  <span className="text-green-400">
                    {virtualAccountResponse.status}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default VelvPayPayment; 