'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

type PaymentContextType = {
  formToken: string | null;
  setFormToken: (token: string | null) => void;
  amount: number;
  setAmount: (amount: number) => void;
  email: string;
  setEmail: (email: string) => void;
};

const PaymentContext = createContext<PaymentContextType | undefined>(undefined);

export function PaymentProvider({ children }: { children: ReactNode }) {
  const [formToken, setFormToken] = useState<string | null>(null);
  const [amount, setAmount] = useState<number>(0);
  const [email, setEmail] = useState<string>('');

  return (
    <PaymentContext.Provider
      value={{ formToken, setFormToken, amount, setAmount, email, setEmail }}
    >
      {children}
    </PaymentContext.Provider>
  );
}

export function usePayment() {
  const context = useContext(PaymentContext);
  if (!context) {
    throw new Error('❌ usePayment must be used within a PaymentProvider');
  }
  return context;
}
