declare global {
  interface Window {
    TransactPay: {
      setup: (config: {
        key: string;
        email: string;
        amount: number;
        currency: string;
        tx_ref: string;
        callback_url?: string;
        onSuccess?: (response: any) => void;
        onError?: (error: any) => void;
        onClose?: () => void;
      }) => void;
    };
  }
}

export {};