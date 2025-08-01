# VelvPay Integration Documentation

## Overview

This project integrates VelvPay payment gateway for secure payment processing. The integration includes both direct payment links and virtual account creation capabilities.

## Features

### 🔐 Secure Authentication
- AES encryption-based token generation
- Automatic header management for all API requests
- Unique reference ID generation for each transaction

### 💳 Payment Methods
1. **Direct Payment Links**: Create payment links for customers
2. **Virtual Accounts**: Generate virtual bank accounts for payment collection

### 🔔 Webhook Support
- Real-time payment status updates
- Secure webhook signature verification (placeholder)
- Database integration ready

## API Endpoints

### Backend Routes

#### 1. Initiate Payment
```
POST /api/velvpay/initiate-payment
```

**Request Body:**
```json
{
  "title": "Premium Subscription",
  "description": "Monthly premium subscription",
  "amount": 5000,
  "redirectUrl": "https://yourdomain.com/success"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Payment initiated successfully",
  "data": {
    "paymentLink": "https://velvpay.com/pay/...",
    "transactionId": "TXN_123456789",
    "status": "pending"
  }
}
```

#### 2. Create Virtual Account
```
POST /api/velvpay/create-virtual-account
```

**Request Body:**
```json
{
  "amount": 10000,
  "email": "customer@example.com"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Virtual account created successfully",
  "data": {
    "accountNumber": "1234567890",
    "bankName": "Test Bank",
    "expiryTime": "2024-01-15T10:30:00Z",
    "amount": 10000,
    "status": "active"
  }
}
```

#### 3. Webhook Handler
```
POST /api/velvpay/webhook
```

**Webhook Payload:**
```json
{
  "status": "success",
  "data": {
    "amount": 5000,
    "status": "confirmed",
    "accountNumber": "1234567890",
    "transactionId": "TXN_123456789",
    "email": "customer@example.com",
    "referenceId": "REF_123456789"
  }
}
```

#### 4. Health Check
```
GET /api/velvpay/health
```

## Frontend Integration

### Accessing VelvPay Dashboard
1. Navigate to `/admin` (Admin Dashboard)
2. Click the "VelvPay Integration" button
3. Or directly visit `/velvpay`

### Features
- **Tabbed Interface**: Switch between Direct Payment and Virtual Account
- **Form Validation**: Real-time input validation
- **Error Handling**: User-friendly error messages
- **Success Feedback**: Clear success indicators
- **Copy to Clipboard**: Easy account number copying

## Configuration

### Environment Variables
The following keys are configured in `server/lib/velvpay.ts`:

```typescript
const VELVPAY_CONFIG = {
  BASE_URL: "https://api.velvpay.com/api/v1/service",
  SECRET_KEY: "SK_LIVE_19a8c74757254dab3aa9117749ac1a721f782527030f3d76d8f38f6c663268c2",
  PUBLIC_KEY: "PK_LIVE_4ff2a2be0c647baf1ac5739fb4d07730e164607e49ac128713ed4efc5ad552b0",
  ENCRYPTION_KEY: "9469f471ce241620aac0fea59c8f58c487041a3dd0ce8d49",
  FIXED_IV: "00000000000000000000000000000000"
};
```

### Security Features
- AES-256-CBC encryption
- Fixed IV for consistency
- PKCS7 padding
- Unique reference IDs for each request

## File Structure

```
server/
├── lib/
│   └── velvpay.ts          # VelvPay client and utilities
├── routes/
│   └── velvpay.ts          # API routes
└── routes.ts               # Main routes integration

client/src/
├── components/
│   └── VelvPayPayment.tsx  # React component
└── pages/
    └── velvpay.tsx         # VelvPay page
```

## Usage Examples

### 1. Creating a Payment Link
```typescript
const response = await fetch('/api/velvpay/initiate-payment', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: 'Premium Subscription',
    description: 'Monthly premium access',
    amount: 5000,
    redirectUrl: 'https://yourdomain.com/success'
  })
});
```

### 2. Creating a Virtual Account
```typescript
const response = await fetch('/api/velvpay/create-virtual-account', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    amount: 10000,
    email: 'customer@example.com'
  })
});
```

## Error Handling

### Common Error Responses
```json
{
  "status": "error",
  "message": "Validation failed",
  "errors": [
    {
      "field": "amount",
      "message": "Amount must be positive"
    }
  ]
}
```

### Network Errors
- Automatic retry logic
- User-friendly error messages
- Console logging for debugging

## Webhook Integration

### Setting Up Webhooks
1. Configure webhook URL in VelvPay dashboard
2. URL: `https://yourdomain.com/api/velvpay/webhook`
3. Ensure webhook signature verification (if provided by VelvPay)

### Webhook Processing
```typescript
// In server/routes/velvpay.ts
switch (webhookData.status) {
  case "success":
    // Update database with successful payment
    break;
  case "pending":
    // Update database with pending payment
    break;
  case "failed":
    // Update database with failed payment
    break;
}
```

## Testing

### Health Check
```bash
curl https://yourdomain.com/api/velvpay/health
```

### Test Payment
1. Navigate to `/velvpay`
2. Fill in payment details
3. Submit form
4. Check console logs for API requests/responses

## Security Considerations

1. **API Keys**: Store securely, never expose in client-side code
2. **Webhook Verification**: Implement signature verification when available
3. **HTTPS**: Always use HTTPS in production
4. **Input Validation**: All inputs are validated server-side
5. **Error Logging**: Sensitive data is not logged

## Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure proper CORS configuration
2. **Network Timeouts**: Check VelvPay API status
3. **Encryption Errors**: Verify encryption key format
4. **Webhook Failures**: Check webhook URL accessibility

### Debug Mode
Enable detailed logging by checking console output:
- API request/response logs
- Error details
- Webhook processing logs

## Future Enhancements

1. **Database Integration**: Store payment records
2. **Payment Analytics**: Track payment metrics
3. **Multi-currency Support**: Add currency selection
4. **Payment History**: View past transactions
5. **Refund Support**: Handle payment refunds

## Support

For VelvPay API support, refer to their official documentation.
For integration issues, check the console logs and server logs for detailed error information. 