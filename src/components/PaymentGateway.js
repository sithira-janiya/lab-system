import { useMemo, useState } from "react";

const PAYMENT_METHODS = [
  { value: "card", label: "Card" },
  { value: "upi", label: "UPI" },
  { value: "wallet", label: "Digital Wallet" },
  { value: "cash", label: "Pay at Lab" },
];

const lkrFormatter = new Intl.NumberFormat("en-LK", {
  style: "currency",
  currency: "LKR",
  maximumFractionDigits: 0,
});

export default function PaymentGateway({ paymentDetails, onBack, onComplete }) {
  const [selectedMethod, setSelectedMethod] = useState("card");
  const [processing, setProcessing] = useState(false);

  const totalAmount = useMemo(
    () => paymentDetails?.amount || 0,
    [paymentDetails],
  );

  const handleComplete = async () => {
    if (!paymentDetails?.bookingId) {
      return;
    }

    setProcessing(true);
    try {
      await onComplete(selectedMethod);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="payment-page">
      <div className="payment-card">
        <div className="payment-header">
          <div>
            <p className="section-kicker">Secure checkout</p>
            <h2>Payment Gateway</h2>
            <p className="auth-subtitle">
              Complete the booking payment in LKR using your preferred method.
            </p>
          </div>
          <button type="button" className="ghost-btn" onClick={onBack}>
            Back to Booking
          </button>
        </div>

        <div className="payment-summary">
          <div>
            <span>Patient</span>
            <strong>{paymentDetails?.patientName || "-"}</strong>
          </div>
          <div>
            <span>Test</span>
            <strong>{paymentDetails?.testName || "-"}</strong>
          </div>
          <div>
            <span>Amount</span>
            <strong>{lkrFormatter.format(totalAmount)}</strong>
          </div>
        </div>

        <div className="payment-method-grid">
          {PAYMENT_METHODS.map((method) => (
            <button
              key={method.value}
              type="button"
              className={`payment-method ${selectedMethod === method.value ? "selected" : ""}`}
              onClick={() => setSelectedMethod(method.value)}
            >
              {method.label}
            </button>
          ))}
        </div>

        <div className="payment-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleComplete}
            disabled={processing || !paymentDetails?.bookingId}
          >
            {processing
              ? "Processing Payment..."
              : `Pay ${lkrFormatter.format(totalAmount)}`}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
